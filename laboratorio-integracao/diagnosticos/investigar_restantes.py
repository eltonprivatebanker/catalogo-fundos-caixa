"""Auditoria complementar de pendencias, sem aplicar vinculos nem publicar cotas."""
import sys,json,hashlib,csv
from pathlib import Path
from collections import Counter,defaultdict
from datetime import date,datetime,timedelta
import requests
ROOT=Path("laboratorio-integracao")
sys.path.insert(0,str(ROOT/"motor"))
from revisar_cadastro import SOURCE,unpack,registry,suggest
from robo_cvm_laboratorio import norm,read_zip,URL,BR,returns,months_for,prior_month,anniversary,dec
from investigar_referencia import evidence,compare,anchor,FIELDS
from auditar_cvm_mesma_data import ref
def load(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p,sep=","):
    with p.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f,delimiter=sep))
def main():
    base=Path("dados_atuais.csv");tri=ROOT/"triagem_com_cdi.csv";d=load(ROOT/"diagnostico_execucao.json")
    cad=load(ROOT/"auditoria_cadastral.json");sim=load(ROOT/"simulacao_vinculos.json");hist=load(ROOT/"investigacao_referencia.json")
    if d["estado"]!="ok":raise ValueError("Triagem indisponivel")
    for obj in [d,cad,sim,hist]:
        if obj["sha256_caixa"]!=sha(base) or obj["sha256_triagem"]!=sha(tri) or obj["homologado"] is not False or obj["publicar"] is not False:raise ValueError("Evidencias incompatíveis")
    b,t=read(base),read(tri,";")
    if len(b)!=len(t) or any((x["Fundo"],norm(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(b,t)):raise ValueError("Chaves divergentes")
    recovered={r["fundo"] for r in sim["registros"] if r["resultado"]=="recuperado_preliminar"}
    evidence_names={r["fundo"] for r in hist["registros"] if r["resultado"]=="indicio_cota_preliminar"}
    targets=[(x,y) for x,y in zip(b,t) if y["grupo_triagem"]!="prioridade_exata" and x["Fundo"] not in recovered|evidence_names]
    today=datetime.now(BR).date()
    with requests.Session() as s:
        res=s.get(SOURCE,timeout=(20,120));res.raise_for_status();tables=unpack(res.content);entries=registry(tables);catalog_hash=hashlib.sha256(res.content).hexdigest()
        prepared=[(x,y,suggest(x,entries)) for x,y in targets]
        ids={e["cnpj_classe"] for _,_,es in prepared for e in es}
        months=set(months_for(today))
        for _,y,_ in prepared:
            if y["data_comparacao"]:
                dt=date.fromisoformat(y["data_comparacao"])
                for a in [dt,dt-timedelta(days=15),prior_month(dt),date(dt.year-1,12,31),anniversary(dt)]:
                    months.update([a.strftime("%Y%m"),prior_month(a).strftime("%Y%m")])
        data=defaultdict(list);sources={}
        for m in sorted(months):
            url=URL.format(m);print("CVM",m,flush=True)
            rr=s.get(url,timeout=(20,120));rr.raise_for_status();rs,_=read_zip(rr.content,ids,today,url);sources[m]=hashlib.sha256(rr.content).hexdigest()
            for r in rs:data[(r[0],r[1],r[6])].append(r)
    output=[]
    for x,y,es in prepared:
        q=dec(y["cota_caixa"]);dt=date.fromisoformat(y["data_comparacao"]) if y["data_comparacao"] else None
        for e in es:
            series=data[(e["cnpj_classe"],e["id_subclasse"],"CNPJ_FUNDO_CLASSE")]
            e["serie"]=returns(series) if series else {"status":"sem_serie"}
            e["comparacao_historica"]={}
            if q is not None and dt and series and not e["id_subclasse"]:
                ev=evidence(x,y,[r for r in series if r[2]<=dt])
                e["comparacao_historica"]=ev
                # Diagnostic only: search earlier anchors; never select a date as true.
                e["datas_diario_compativel"]=[]
                for r in series:
                    if dt-timedelta(days=15)<=r[2]<dt:
                        c=compare(q,r,x[FIELDS["dia"]])
                        if c and c["compativel"]:e["datas_diario_compativel"].append(str(r[2]))
        strong=[e for e in es if e["comparacao_historica"].get("resultado") in ("cota_exata_controle","indicio_cota_preliminar") and e["situacao"]=="Em Funcionamento Normal"]
        es.sort(key=lambda e:(e in strong,e["cnpj_atual_igual"],e["similaridade"]),reverse=True)
        same=[e for e in es if e["cnpj_atual_igual"] and e["tipo"]=="classe" and e["situacao"]=="Em Funcionamento Normal" and e["serie"].get("status")=="candidato"]
        if q is not None:
            state="evidencia_historica_unica_revisar" if len(strong)==1 else "evidencia_historica_multipla" if strong else "inconclusivo_com_cota"
        else:
            state="serie_cnpj_atual_sem_ancora" if len(same)==1 else "sugestao_sem_ancora" if es else "sem_cadastro"
        output.append({"fundo":x["Fundo"],"cnpj_original":x["CNPJ"],"grupo":y["grupo_triagem"],"data_caixa":y["data_comparacao"],"cota_caixa":y["cota_caixa"],"resultado":state,"candidatos":es,"homologado":False,"publicar":False,"aplicar":False})
    bench=Counter(x["Benchmark Oficial"] or "Não informado" for x in b)
    report={"versao":1,"gerado_em":datetime.now(BR).isoformat(),"run_financeiro":d["run_id"],"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"sha256_cadastro":catalog_hash,"fontes_sha256":sources,"total":len(output),"situacoes":dict(Counter(r["resultado"] for r in output)),"benchmark_inventario":dict(bench),"homologado":False,"publicar":False,"aplicar":False,"registros":output}
    path=ROOT/"pendencias_complementares.json";tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(path)
    print(json.dumps({k:v for k,v in report.items() if k!="registros"},ensure_ascii=False))
if __name__=="__main__":main()
