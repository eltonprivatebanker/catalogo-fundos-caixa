"""V937.2: read-only individual audit; never creates a candidate for publication."""
import argparse, copy, hashlib, json, runpy
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M,R=C["M"],C["R"]
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
P=("dia","mes","ano","12m")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def read(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def iso(s):return date.fromisoformat(s)
def index(rows,key):
    m={r[key]:r for r in rows};need(len(m)==len(rows)==210,"Inventario divergente");return m
def decimal(v):return Decimal(str(v)) if v is not None else None
def valid_quote(z):return z.get("cota_data_comum") is not None and decimal(z["cota_data_comum"])>0
def stable(a,b):return M["same_identity"](a,b)
def reproduce(z,quotes,rates,ref):
    failures=[];computed={}
    for p in P:
        expected=z["rentabilidades"][p]
        got=R["compute"](quotes,rates,iso(ref),p);computed[p]=got
        if expected["status"]!=got["status"]:failures.append(p+":status");continue
        if expected["status"]=="calculado_preliminar":
            if any(expected[k]!=got[k] for k in ("base","fim","dias_cdi")) or any(abs(decimal(expected[k])-decimal(got[k]))>Decimal("0.0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")):failures.append(p+":valor")
    return failures,computed
def main():
    a=argparse.ArgumentParser();a.add_argument("source",type=Path);a.add_argument("output",type=Path);args=a.parse_args()
    ptr=read(ROOT/"publicacao-v934/atual.json")
    need(ptr["run_id"]==53243252473 and ptr["sha256_payload"]=="03ee9e396bafa32839fe88b54611055c872e92a3800dd894ad98bc015d2e4bbd","Publicacao mudou; nao reutilizar este diagnostico")
    pub=C["checked_pointer"](ptr)
    srcp=args.source/"previa-dinamica-v932-9-5.json"
    need(sha(srcp)=="2b70ec2e782fffed8ed6bdc94bd400aa5181f023adb723162a67803e85022304","Fonte experimental divergente")
    src=read(srcp);raw=read(args.source/"candidato.json");reg=read(args.source/"registro-v932-5.json")
    need(reg["run_id"]==ptr["run_id"] and reg["tentativa"]==1 and reg["rotina"]=="cvm" and reg["resultado_tecnico"]=="success" and reg["publicou"] is False and reg["publicacao_autorizada"] is False and reg["homologado"] is False,"Origem nao autenticada")
    for d in (src,raw):M["locked"](d)
    need(src["sha256_asset"]==pub["sha256_asset"] and src["sha256_referencia_publica"]==pub["sha256_referencia_publica"],"Base comercial divergente")
    old=index(pub["registros"],"siico");candidate=index(src["registros"],"siico");base=index(raw["registros"],"codigo_siico")
    need(old.keys()==candidate.keys()==base.keys(),"Inventarios diferentes")
    report=read(ROOT/"previa-seletiva-v933-4/ultimo-ciclo-v933-5.json")
    need(report["sha256_payload_candidato"]==ptr["sha256_payload"],"Relatorio nao corresponde")
    decisions=index(report["registros"],"siico")
    queue=index(read(ROOT/"fila-homologacao-v933-3-1.json")["fila"],"siico")
    p4=read(ROOT/"previa-seletiva-v933-4/run-52666826247-1/auditoria-p4-seis.json")
    M["locked"](p4)
    p4ids={x["siart"] for x in p4["registros"]}
    need(p4ids=={"5902","5563","5567","5397","6160","6530"},"Auditoria P4 divergente")
    ref=raw["data_referencia"];need(ref=="2026-12-30","Referencia raw divergente")
    pending=[s for s,o in old.items() if o["data_referencia_financeira"]!=ref]
    need(len(pending)==40,"Pendencias diferentes do escopo")
    rows={};targets={};keys=defaultdict(list)
    for s in pending:
        o,n,z=old[s],candidate[s],base[s];x=o["registro_fonte"];q=queue[s]
        for v in (o,n,z,x):M["locked"](v)
        info={"siico":s,"nome":x["nome_caixa"],"cnpj":x["cnpj_caixa"],"data_publicada":o["data_referencia_financeira"],"data_candidata":n["data_referencia_financeira"],"bloqueio_ciclo":decisions[s]["resultado"],"pendencias_historicas":q["pendencias"],"situacao_cadastral":z["status"],"ancoras_fonte":z["asset"]["ancoras"],"p4_anterior":s in p4ids,"ultimo_informe_cvm":z["financeiro"].get("ultima_cota"),"estado":"sem_serie_auditavel"}
        rows[s]=info
        if not o["data_referencia_financeira"] or not valid_quote(z) or not stable(x["candidato"],z["candidato"]) or x["cnpj_caixa"]!=z["cnpj_caixa"] or x["nome_caixa"]!=z["nome_caixa"]:
            info["estado"]="sem_serie_ou_identidade_incompativel";continue
        # Diagnostic wrapper only, no publication record is ever emitted.
        probe={**n,"data_referencia_financeira":ref,"registro_fonte":z}
        c=z["candidato"];key=(c["cnpj_financeiro"],c.get("id_subclasse") or "")
        keys[key].append(s);targets[s]=(o,probe)
    for key,ids in keys.items():
        if len(ids)>1:
            for s in ids:rows[s]["estado"]="identidade_financeira_duplicada";targets.pop(s)
    need(bool(targets),"Nenhuma serie auditavel")
    obs,rates,evidence=C["collect"](list(targets.values()))
    for s,(o,n) in targets.items():
        info=rows[s];x=o["registro_fonte"];z=n["registro_fonte"]
        series=obs.get(s,{})
        invalid=[str(d) for d,v in series.items() if len(v)!=1 or v[0] is None or v[0]<=0]
        info["datas_invalidas"]=invalid
        if not series or invalid:
            info["estado"]="serie_ausente_ou_duplicada";continue
        quotes={d:v[0] for d,v in series.items() if d<=iso(ref)}
        if not quotes:info["estado"]="serie_ausente";continue
        prior=iso(o["data_referencia_financeira"]);end=iso(ref)
        prior_match=quotes.get(prior)==decimal(x["cota_data_comum"]);new_match=quotes.get(end)==decimal(z["cota_data_comum"])
        missing=sorted(str(d) for d in rates if min(quotes)<=d<=end and d not in quotes)
        extra=sorted(str(d) for d in quotes if d not in rates)
        info.update(cota_publicada_valor=x["cota_data_comum"],cota_publicada_recoletada=str(quotes[prior]) if prior in quotes else None,cota_candidata_valor=z["cota_data_comum"],cota_candidata_recoletada=str(quotes[end]) if end in quotes else None,cota_anterior_confere=prior_match,cota_nova_confere=new_match,lacunas=missing,datas_extras=extra)
        events=[]
        for d,e in zip(sorted(quotes),sorted(quotes)[1:]):
            change=(quotes[e]/quotes[d]-1)*100
            if abs(change)>=10:events.append({"base":str(d),"fim":str(e),"cota_base":str(quotes[d]),"cota_fim":str(quotes[e]),"retorno_pct":str(change)})
        info["saltos_recoletados"]=events
        info["ancoras_recoletadas"]=[{"data":v["data"],"status_origem":v["status"],"asset":v["asset"],"cvm":str(quotes[iso(v["data"])]) if iso(v["data"]) in quotes else None} for v in z["asset"]["ancoras"]]
        if not prior_match or not new_match or missing or extra:
            info["estado"]="cotas_ou_calendario_divergentes";continue
        f0,_=reproduce(x,{d:v for d,v in quotes.items() if d<=prior},rates,str(prior))
        f1,_=reproduce(z,quotes,rates,ref)
        info["divergencias_reproducao_anterior"]=f0;info["divergencias_reproducao_candidata"]=f1
        info["estado"]="rentabilidades_reproduzidas_pendentes_de_politica" if not f0 and not f1 else "rentabilidade_divergente"
        # Existing recurring verifier used unchanged, no authorization conferred.
        info["resultado_verificador_v933_5"]=C["verify_series"](o,n,series,rates) or "ok"
    out={"versao":"937.2","modo":"diagnostico_isolado","run_origem":ptr["run_id"],"sha256_publicacao":ptr["sha256_payload"],"sha256_candidato_raw":sha(args.source/"candidato.json"),"referencia":ref,"gerado_em":datetime.now(timezone.utc).isoformat(),"total":len(rows),"resumo":dict(Counter(v["estado"] for v in rows.values())),"evidencias":evidence,"registros":list(rows.values()),**FLAGS}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for s,info in rows.items():
        print("PENDENCIA",s,info["estado"],"ciclo",info["bloqueio_ciclo"],"cota_anterior",info.get("cota_anterior_confere"),"cota_nova",info.get("cota_nova_confere"),"saltos",len(info.get("saltos_recoletados",[])),"verificador",info.get("resultado_verificador_v933_5"),flush=True)
    print("RESUMO",json.dumps(out["resumo"],ensure_ascii=False),flush=True)
if __name__=="__main__":main()
