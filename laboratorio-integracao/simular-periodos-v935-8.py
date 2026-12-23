"""V935.8: composição isolada por período. Não gera payload legado nem ponteiro."""
import argparse
from collections import Counter, defaultdict
from copy import deepcopy
from datetime import date
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import runpy
from zipfile import ZipFile

HERE=Path(__file__).resolve().parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
PERIODS=("dia","mes","ano","12m")
EVIDENCE_ZIP="847fd295ddd1eb2e661c5cc7b646ce7f4f7c682659aa1d756f0c3f7c8e94f6de"
EVIDENCE_JSON="f9693d4ff3cd3a76d6c2d5a1af357a723906d7694eb2e63d4901ed8347fbb4dc"
TOL=Decimal("0.0000001")
def need(ok,msg):
    if not ok: raise ValueError(msg)
def digest(raw):return hashlib.sha256(raw).hexdigest()
def read(p):return json.loads(p.read_bytes())
def locked(r):need(all(r.get(k) is False for k in FLAGS),"Flags experimentais divergentes")
def idx(rows,k):
    d={str(r[k]):r for r in rows}
    need(len(d)==len(rows),"Duplicidade "+k);return d
def dec(v):
    d=Decimal(str(v));need(d.is_finite(),"Decimal inválido");return d
def norm(v):
    d=dec(v)
    if d==0:return "0"
    s=format(d,"f")
    return s.rstrip("0").rstrip(".") if "." in s else s
def dt(s):
    d=date.fromisoformat(s);need(d.isoformat()==s,"Data inválida");return d
def validate_value(v):
    if v["status"]!="calculado_preliminar":
        need(all(v.get(k) is None for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Período indisponível contém cálculo")
        return False
    need(dt(v["base"])<dt(v["fim"]) and type(v["dias_cdi"]) is int and v["dias_cdi"]>0,"Intervalo inválido")
    need(dec(v["cdi_pct"])>0,"CDI inválido")
    for k in ("retorno_pct","percentual_cdi"):dec(v[k])
    return True
def group_key(p,v):
    need(validate_value(v),"Período indisponível")
    return (p,v["base"],v["fim"],norm(v["cdi_pct"]),v["dias_cdi"])
def groups(rows):
    buckets=defaultdict(list)
    for r in rows:
        for p in PERIODS:
            v=r["periodos"][p]["valor"]
            if v["status"]=="calculado_preliminar":
                buckets[group_key(p,v)].append(r["siico"])
    return [{"periodo":p,"base":b,"fim":f,"cdi_pct":c,"dias_cdi":d,"siicos":sorted(ids),"total":len(ids)} for (p,b,f,c,d),ids in sorted(buckets.items())]
def verify_computed(v,w):
    need(w["estado"]=="reproduzido_integral" and not w["motivos"] and v["status"]=="calculado_preliminar","Prova integral ausente")
    need(not w["dias_sem_cota"] and not w["datas_extras"] and not w["cotas_conflitantes"],"Série conflitante")
    r=w["recalculado"]
    need(r["status"]=="calculado_preliminar" and all(r[k]==v[k] for k in ("base","fim","dias_cdi")),"Intervalo divergente da prova")
    need(all(abs(dec(r[k])-dec(v[k]))<=TOL for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Retorno/CDI divergente da prova")
def choose(p,v0,v1,proof,global_reasons):
    if not proof or proof["estado"]!="candidato_simulacao":
        if proof:locked(proof)
        return {"estado":"preservado" if validate_value(v0) else "indisponivel","referencia":v0["fim"] if v0["status"]=="calculado_preliminar" else None,"avaliacao":proof["estado"] if proof else "fora_escopo_v935_7","motivos":deepcopy(proof["motivos"]) if proof else [],"valor":deepcopy(v0),**FLAGS}
    locked(proof)
    need(p in ("dia","mes") and not global_reasons and not proof["motivos"] and proof["decisao"]=="sem_publicacao","Candidato fora da política isolada")
    need(not any(proof[k] for k in ("ancoras_no_intervalo","saltos_no_intervalo","saltos_arquivados_no_intervalo")),"Bloqueio por intervalo")
    need(validate_value(v0) and validate_value(v1) and dt(v1["fim"])>dt(v0["fim"]),"Sem avanço real ou falta de período")
    verify_computed(v0,proof["publicada"]);verify_computed(v1,proof["candidata"])
    return {"estado":"simulado","referencia":v1["fim"],"avaliacao":"candidato_simulacao","motivos":[],"valor":deepcopy(v1),**FLAGS}

def compose(prior,raw_rows,quotes,proof_rows,proof_context):
    original=idx(prior["registros"],"siico")
    raw=idx(raw_rows,"codigo_siico")
    obs=idx(quotes,"siico")
    proof=idx(proof_rows,"siico")
    need(original.keys()==raw.keys() and proof.keys()<=original.keys() and obs.keys()<=original.keys(),"Inventário divergente")
    output=[]
    for sid,old in original.items():
        locked(old);r=old["registro_fonte"];locked(r)
        c=raw[sid];locked(c)
        h=proof.get(sid);q=obs.get(sid)
        base=old["data_referencia_financeira"]
        oldval=r["cota_data_comum"]
        if oldval is not None:need(base and dec(oldval)>0,"Cota antiga inválida")
        else:need(base is None,"Data antiga sem cota")
        if h:
            locked(h)
            need(h["cnpj"]==r["cnpj_caixa"]==c["cnpj_caixa"]==q["cnpj"] and h["subclasse"]==q["subclasse"] and h["nome"]==r["nome_caixa"]==c["nome_caixa"],"Identidade da prova divergente")
            need(h["data_anterior"]==base and h["data_candidata"]==q["data"] and h["cotas_anteriores_e_candidatas_reproduzidas"],"Referência da prova divergente")
            need(c["financeiro"]["ultima_cota"]["data"]==q["data"] and dec(c["cota_data_comum"])==dec(q["cota"]),"Cota observada divergente")
            need(set(h["periodos"])==set(PERIODS),"Cobertura de prova divergente")
        ident=r.get("candidato") or {}
        if q:
            need(q["cnpj"]==r["cnpj_caixa"] and q["subclasse"]==(ident.get("id_subclasse") or "") and dec(q["cota"])>0,"Identidade da cota divergente")
            dt(q["data"])
        periods={}
        for p in PERIODS:
            v0=r["rentabilidades"][p]
            if v0["status"]=="calculado_preliminar":need(v0["fim"]==base,"Período de origem fora de referência")
            periods[p]=choose(p,v0,c["rentabilidades"][p],h["periodos"][p] if h else None,h["motivos_globais"] if h else [])
            if periods[p]["estado"]!="simulado":need(periods[p]["valor"]==v0,"Preservação alterada")
        sim=any(v["estado"]=="simulado" for v in periods.values())
        output.append({"siico":sid,"nome":r["nome_caixa"],"cnpj":r["cnpj_caixa"],"subclasse":ident.get("id_subclasse") or "","categoria":r["categoria_caixa"],"estado":"simulacao_parcial" if sim else "origem_preservada",
                       "cota_publicada":{"data":base,"valor":oldval},
                       "cota_cvm_observada":{"data":q["data"],"valor":q["cota"]} if q else None,
                       "periodos":periods,**FLAGS})
    per={p:dict(Counter(r["periodos"][p]["estado"] for r in output)) for p in PERIODS}
    refs={p:dict(Counter(r["periodos"][p]["referencia"] or "indisponivel" for r in output)) for p in PERIODS}
    resumen={"total":len(output),"fundos_simulados":sum(r["estado"]=="simulacao_parcial" for r in output),
              "periodos_simulados":sum(v["estado"]=="simulado" for r in output for v in r["periodos"].values()),
              "preservacao_periodos":per,"referencias_por_periodo":refs,"cotas_publicadas_alteradas":0,"promocoes":0}
    return {"versao":"935.8","modo":"simulacao_por_periodo_nao_consumir","origem":proof_context,"resumo":resumen,"grupos_comparaveis":groups(output),"registros":output,**FLAGS}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=HERE.parent)
    parser.add_argument("--artefato",type=Path,required=True)
    parser.add_argument("--saida",type=Path,required=True)
    a=parser.parse_args()
    # Nem mesmo uma chamada acidental pode escrever no checkout.
    need(not a.saida.resolve().is_relative_to(a.repo.resolve()),"Saída deve ficar fora do repositório")
    lab=a.repo/"laboratorio-integracao"
    queue=runpy.run_path(str(HERE/"monitor-defasagem-v935-6.py"))
    audit,pend,_=queue["prepare"](a.repo,a.artefato,HERE/"auditar-defasagem-v935-4.py")
    pub=read(lab/"publicacao-v934/atual.json");locked(pub)
    need(pub["pasta"]==f"run-{int(pub['run_id'])}-{int(pub['tentativa'])}","Ponteiro inválido")
    folder=lab/"previa-seletiva-v933-4"/pub["pasta"]
    manifest_raw=(folder/"manifesto-dinamico-v932-9-5.json").read_bytes()
    prior_raw=(folder/"previa-dinamica-v932-9-5.json").read_bytes()
    manifest=json.loads(manifest_raw);prior=json.loads(prior_raw);locked(manifest);locked(prior)
    need(digest(manifest_raw)==pub["sha256_manifesto"] and digest(prior_raw)==pub["sha256_payload"]==manifest["sha256"]==audit["sha256_financeiro_publicado"],"Base pública não autenticada")
    need(prior["resumo"]==pub["resumo"]==manifest["resumo"],"Resumo público divergente")
    for k in ("sha256_asset","referencia_publica","sha256_referencia_publica"):need(pub[k]==prior[k]==manifest[k],"Base comercial divergente")
    zpath=lab/"evidencia-periodos-v935-7.zip"
    need(digest(zpath.read_bytes())==EVIDENCE_ZIP,"ZIP de evidência V935.7 alterado")
    with ZipFile(zpath) as z:
        need(z.namelist()==["periodos-v935-7.json"],"Evidência inesperada")
        eraw=z.read("periodos-v935-7.json")
    need(digest(eraw)==EVIDENCE_JSON,"JSON de evidência alterado")
    e=json.loads(eraw);locked(e)
    need(e["versao"]=="935.7" and e["modo"]=="validacao_integral_por_periodo_laboratorio" and e["filtro_siart"] is None,"Prova incompatível")
    for k in ("run","tentativa","referencia_cvm","sha256_financeiro_publicado","sha256_cotas"):need(e[k]==audit[k],"Prova não corresponde ao ciclo: "+k)
    need({r["siico"] for r in e["registros"]}=={r["siico"] for r in pend} and len(e["registros"])==audit["defasados"],"Cobertura da prova incompleta")
    with ZipFile(a.artefato) as z: raw=json.loads(z.read("candidato.json"))
    locked(raw)
    q=read(a.repo/"conferencia-cvm-dados"/f"cotas-pontuais-run-{e['run']}-{e['tentativa']}.json")
    context={k:e[k] for k in ("run","tentativa","referencia_cvm","sha256_financeiro_publicado","sha256_cotas")}
    context.update({"sha256_evidencia_v935_7":EVIDENCE_JSON,"sha256_evidencia_zip":EVIDENCE_ZIP,"sha256_artefato_origem":q["sha256_artefato"]})
    out=compose(prior,raw["registros"],q["registros"],e["registros"],context)
    need(out["resumo"]["total"]==audit["total"] and out["resumo"]["fundos_simulados"]==e["resumo"]["fundos_com_candidato"]==26 and out["resumo"]["periodos_simulados"]==sum(x.get("candidato_simulacao",0) for x in e["resumo"]["periodos"].values())==49,"Simulação não reproduziu o lote")
    a.saida.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("V935.8",json.dumps(out["resumo"],ensure_ascii=False),flush=True)

if __name__=="__main__":main()
