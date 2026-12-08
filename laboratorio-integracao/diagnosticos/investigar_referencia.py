"""Investiga a data e a consistencia da cota CAIXA, sem alterar vinculos."""
import csv,json,hashlib,sys
from collections import Counter,defaultdict
from datetime import date,datetime,timedelta
from decimal import Decimal
from pathlib import Path
import requests
ROOT=Path("laboratorio-integracao")
sys.path.insert(0,str(ROOT/"motor"))
from robo_cvm_laboratorio import read_zip,URL,BR,dec,norm,returns,months_for,prior_month,anniversary
from auditar_cvm_mesma_data import ref,br_decimal
FIELDS={"dia":"Variacao Dia (%)","mes":"Acum. Mes (%)","ano":"Acum. Ano (%)","12m":"Acum. 12M (%)"}
TARGETS={"revisar_possivel_defasagem","revisar_divergencia_sem_correspondencia","revisar_tolerancia_ou_identidade"}
def load(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def csvrows(p,sep=","):
    with p.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f,delimiter=sep))
def numeric(s):return dec(str(s or "").strip().replace(".","").replace(",","."))
def tolerance(s):
    raw=str(s).strip()
    return Decimal(10)**(-len(raw.split(",")[-1]) if "," in raw else 0)
def compare(q,base,raw):
    x=numeric(raw)
    if x is None or not base:return None
    calc=(q/base[3]-1)*100
    diff=calc-x
    return {"base":str(base[2]),"calculado":str(calc),"caixa":str(x),"diferenca_pp":str(diff),"compativel":abs(diff)<=tolerance(raw)}
def anchor(rows,d,limit):
    a=[r for r in rows if r[2]<=d]
    if not a:return None
    r=max(a,key=lambda r:r[2])
    return r if (d-r[2]).days<=limit else None
def evidence(c,t,series):
    dt=date.fromisoformat(t["data_comparacao"]);q=dec(t["cota_caixa"]);start=ref(c["Data Inicio"])
    result={"fundo":c["Fundo"],"cnpj":t["cnpj"],"grupo":t["grupo_triagem"],"data_caixa":str(dt),"cota_caixa":str(q),"homologado":False,"publicar":False}
    if not series or {(r[1],r[6]) for r in series}!={("","CNPJ_FUNDO_CLASSE")}:
        return {**result,"resultado":"serie_ausente_ou_ambigua"}
    daymap=defaultdict(set)
    for r in series:daymap[r[2]].add((r[3],r[4]))
    if any(len(v)>1 for v in daymap.values()):return {**result,"resultado":"conflito_serie"}
    clean=sorted({r[2]:r for r in series}.values(),key=lambda r:r[2])
    same=next((r for r in clean if r[2]==dt),None)
    prev=anchor(clean,dt-timedelta(days=1),3)
    daily=compare(q,prev,c[FIELDS["dia"]])
    checks={"dia":daily}
    for k,d in [("mes",prior_month(dt)),("ano",date(dt.year-1,12,31)),("12m",anniversary(dt))]:
        a=anchor(clean,d,7)
        checks[k]=compare(q,a,c[FIELDS[k]]) if not start or start<=d else None
    # The reported quote can be a preliminary quota rather than an earlier published quota.
    # A matching return from the previous published quote is evidence, not proof.
    result.update({"cota_cvm_mesma_data":str(same[3]) if same else "","cota_cvm_anterior":str(prev[3]) if prev else "","data_cvm_anterior":str(prev[2]) if prev else "","comparacoes":checks,"cota_cvm_mais_proxima":t.get("data_cvm_mais_proxima",""),"diferenca_mesma_data_pct":str((same[3]/q-1)*100) if same else ""})
    available=[v for k,v in checks.items() if k!="dia" and v is not None]
    matched=sum(v["compativel"] for v in available)
    result["periodos_acumulados_disponiveis"]=len(available);result["periodos_acumulados_compativeis"]=matched
    result["resultado"]="cota_exata_controle" if same and same[3]==q else "indicio_cota_preliminar" if daily and daily["compativel"] and available and matched==len(available) else "diario_compativel_acumulados_parciais" if daily and daily["compativel"] else "inconclusivo"
    return result
def main():
    base=Path("dados_atuais.csv");tri=ROOT/"triagem_com_cdi.csv";diag=load(ROOT/"diagnostico_execucao.json")
    if diag["estado"]!="ok" or diag["homologado"] is not False or diag["publicar"] is not False or sha(base)!=diag["sha256_caixa"] or sha(tri)!=diag["sha256_triagem"]:raise ValueError("Base ou triagem nao verificada")
    b,t=csvrows(base),csvrows(tri,";")
    if len(b)!=len(t) or any((x["Fundo"],norm(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(b,t)):raise ValueError("Chaves divergentes")
    targets=[(x,y) for x,y in zip(b,t) if y["grupo_triagem"] in TARGETS or y["grupo_triagem"]=="prioridade_exata"]
    ids={y["cnpj"] for _,y in targets}; dates={date.fromisoformat(y["data_comparacao"]) for _,y in targets}
    months=set()
    for dt in dates:
        for a in [dt,dt-timedelta(days=7),prior_month(dt),date(dt.year-1,12,31),anniversary(dt)]:
            months.update([a.strftime("%Y%m"),prior_month(a).strftime("%Y%m")])
    data=defaultdict(list); sources={}
    with requests.Session() as s:
        for m in sorted(months):
            url=URL.format(m);print("CVM",m,flush=True)
            res=s.get(url,timeout=(20,120));res.raise_for_status()
            rr,_=read_zip(res.content,ids,max(dates),url);sources[m]=hashlib.sha256(res.content).hexdigest()
            for r in rr:data[r[0]].append(r)
    output=[evidence(x,y,data[y["cnpj"]]) for x,y in targets]
    control=[r for r in output if r["grupo"]=="prioridade_exata"]
    pending=[r for r in output if r["grupo"] in TARGETS]
    controls={k:{"comparaveis":sum(r.get("comparacoes",{}).get(k) is not None for r in control),"compativeis":sum(bool((r.get("comparacoes",{}).get(k) or {}).get("compativel")) for r in control)} for k in FIELDS}
    report={"versao":1,"gerado_em":datetime.now(BR).isoformat(),"run_financeiro":diag["run_id"],"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"fontes_sha256":sources,"total":len(pending),"controles":len(control),"controles_cota_exata":sum(r["resultado"]=="cota_exata_controle" for r in control),"controles_periodos":controls,"situacoes":dict(Counter(r["resultado"] for r in pending)),"metodologia":"Compara a cota CAIXA com a CVM na data informada e calcula a variacao da cota CAIXA sobre a cota CVM anterior; compara acumulados com bases CVM. Tolerancia de uma unidade da ultima casa decimal informada (permite truncamento ou arredondamento). Indicios nao comprovam metodologia ou data e nao autorizam publicacao.","homologado":False,"publicar":False,"registros":pending}
    dest=ROOT/"investigacao_referencia.json";tmp=dest.with_suffix(".tmp");tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(dest)
    print(json.dumps({k:v for k,v in report.items() if k!="registros"},ensure_ascii=False))
if __name__=="__main__":main()
