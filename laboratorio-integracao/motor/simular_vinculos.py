"""Simulacao independente de vinculos: jamais altera a base nem homologa."""
import csv, json, hashlib
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path
import requests
from robo_cvm_laboratorio import norm, valid_cnpj, read_zip, URL, dec, returns, months_for, BR
from calcular_cdi_laboratorio import serie, calcular, PERIODOS
from auditar_cvm_mesma_data import br_decimal, ref

ROOT=Path("laboratorio-integracao")
def load(path): return json.loads(path.read_text(encoding="utf-8-sig"))
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def rows(path,sep=","):
    with path.open(encoding="utf-8-sig",newline="") as f: return list(csv.DictReader(f,delimiter=sep))

def main():
    base=Path("dados_atuais.csv"); tri=ROOT/"triagem_com_cdi.csv"; proposals=ROOT/"propostas_vinculos.json"
    d=load(ROOT/"diagnostico_execucao.json"); p=load(proposals)
    for obj in (d,p):
        if obj.get("homologado") is not False or obj.get("publicar") is not False: raise ValueError("Estado inseguro")
        if obj["sha256_caixa"]!=digest(base) or obj["sha256_triagem"]!=digest(tri): raise ValueError("Fonte alterada")
    if d["estado"]!="ok" or p.get("aplicar") is not False: raise ValueError("Diagnostico nao verificado")
    ca=rows(base); tr=rows(tri,";")
    if len(ca)!=len(tr) or any((x["Fundo"],norm(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(ca,tr)): raise ValueError("Chaves divergentes")
    byname={x["Fundo"]:x for x in ca}
    if len(byname)!=len(ca): raise ValueError("Nomes duplicados")
    prop={r["fundo"]:r for r in p["registros"]}
    if len(prop)!=len(p["registros"]):raise ValueError("Propostas duplicadas")
    expected={r["fundo_caixa"] for r in tr if r["grupo_triagem"] in ("cnpj_compartilhado_caixa","cnpj_invalido")}
    if set(prop)!=expected:raise ValueError("Universo de propostas divergente")
    for name,r in prop.items():
        x=byname[name]
        if norm(x["CNPJ"])!=r["cnpj_original"] or any(r.get(k) is not False for k in ("homologado","publicar","aplicar")) or r.get("decisao")!="pendente":raise ValueError("Proposta invalida")
        if r["cnpj_proposto"] and (not valid_cnpj(r["cnpj_proposto"]) or r["id_subclasse"] or br_decimal(x["Cota (R$)"])!=dec(r["cota_caixa"]) or dec(r["cota_caixa"])!=dec(r["cota_cvm"]) or ref(x["Data Rentabilidade Ref"])!=date.fromisoformat(r["data_comparacao"])):raise ValueError("Evidencia invalida")
    effective=Counter((prop.get(x["Fundo"],{}).get("cnpj_proposto") or norm(x["CNPJ"])) for x in ca)
    selected=[r for r in prop.values() if r["cnpj_proposto"] and not r["colisoes_simuladas"] and effective[r["cnpj_proposto"]]==1]
    if len(selected)!=p["sem_colisao_simulada"]:raise ValueError("Colisoes inconsistentes")
    today=datetime.now(BR).date()
    ids={r["cnpj_proposto"] for r in selected}
    months=set(months_for(today))|{r["data_comparacao"][:7].replace("-","") for r in selected}
    data=defaultdict(list)
    with requests.Session() as s:
        for m in sorted(months):
            url=URL.format(m); print("CVM",m,flush=True)
            res=s.get(url,timeout=(15,120));res.raise_for_status()
            rr,_=read_zip(res.content,ids,today,url)
            for item in rr:data[item[0]].append(item)
        output=[]
        for r in selected:
            cid=r["cnpj_proposto"]; dt=date.fromisoformat(r["data_comparacao"]); q=dec(r["cota_caixa"])
            record={**r,"resultado":"pendente","cota_revalidada":"","serie":{},"periodos":{}}
            rr=data[cid]
            if not rr:record["resultado"]="sem_serie"
            elif {(x[1],x[6]) for x in rr}!={("","CNPJ_FUNDO_CLASSE")}:record["resultado"]="serie_ambigua"
            else:
                hits={x[3] for x in rr if x[2]==dt}
                if hits!={q}:record["resultado"]="cota_historica_divergente"
                else:
                    record["cota_revalidada"]=str(q); ret=returns(rr)
                    if ret["status"]!="candidato":record["resultado"]=ret["status"]
                    elif ret["data_cota"]<=r["data_comparacao"]:record["resultado"]="sem_avanco"
                    elif ret["data_cota"][:7] not in {today.strftime("%Y-%m"),(today.replace(day=1)-__import__("datetime").timedelta(days=1)).strftime("%Y-%m")}:record["resultado"]="historico_antigo"
                    else:record["serie"]=ret;record["resultado"]="serie_recuperada"
            output.append(record)
        ready=[r for r in output if r["resultado"]=="serie_recuperada"]
        anchors=[date.fromisoformat(r["serie"]["base_"+k]) for r in ready for k in PERIODOS if r["serie"]["base_"+k]]
        if anchors:
            start=min(anchors); end=max(date.fromisoformat(r["serie"]["data_cota"]) for r in ready)
            cdi=serie(s,12,start,end); selic=serie(s,11,start,end)
            if set(cdi)!=set(selic):raise ValueError("Calendarios BCB divergentes")
            for r in ready:
                for k in PERIODOS:
                    v=r["serie"]; ac,ratio,n,st=calcular(v["base_"+k],v["data_cota"],v["ret_"+k],cdi,set(selic))
                    r["periodos"][k]={"base":v["base_"+k],"retorno":v["ret_"+k],"cdi":ac,"pct_cdi":ratio,"dias":n,"estado":st}
                if any(v["estado"] not in ("calculado_preliminar","sem_historico_fundo") for v in r["periodos"].values()):r["resultado"]="cdi_pendente"
                elif not any(v["estado"]=="calculado_preliminar" for v in r["periodos"].values()):r["resultado"]="sem_historico"
                else:r["resultado"]="recuperado_preliminar"
        for r in output:
            if r["resultado"]=="serie_recuperada":r["resultado"]="sem_historico"
    count=Counter(r["resultado"] for r in output)
    report={"versao":1,"gerado_em":datetime.now(BR).isoformat(),"run_financeiro":d["run_id"],"sha256_caixa":digest(base),"sha256_triagem":digest(tri),"sha256_propostas":digest(proposals),"total":len(output),"situacoes":dict(count),"recuperados":count["recuperado_preliminar"],"calculos_cdi":sum(v["estado"]=="calculado_preliminar" for r in output if r["resultado"]=="recuperado_preliminar" for v in r["periodos"].values()),"homologado":False,"publicar":False,"aplicar":False,"registros":output}
    dest=ROOT/"simulacao_vinculos.json"; tmp=dest.with_suffix(".tmp");tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(dest)
    print(json.dumps({k:v for k,v in report.items() if k!="registros"},ensure_ascii=False))
if __name__=="__main__":main()
