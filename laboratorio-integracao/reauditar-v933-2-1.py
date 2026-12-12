"""V933.2.1: reauditoria independente de artefato V933.2, sem alterar fontes."""
import json,sys,hashlib,calendar
from pathlib import Path
from datetime import date,timedelta
from fractions import Fraction as F
from decimal import Decimal,localcontext
from collections import Counter
from functools import lru_cache
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
PERIODS=("dia","mes","ano","12m")
TOL=F("0.0000001")
ROOT=Path(__file__).parent
def require(c,msg):
    if not c:raise ValueError(msg)
def dec(v):
    with localcontext() as ctx:
        ctx.prec=42
        return str(Decimal(v.numerator)/Decimal(v.denominator))
def series(items,positive=False):
    out={}
    for d,v in items:
        d=date.fromisoformat(d);v=F(v)
        require(d not in out and (v>0 if positive else v>=0),"Valor inválido ou data duplicada")
        out[d]=v
    return out
def anchor(end,p):
    if p=="dia":return end-timedelta(days=1)
    if p=="mes":return end.replace(day=1)-timedelta(days=1)
    if p=="ano":return date(end.year-1,12,31)
    return date(end.year-1,end.month,min(end.day,calendar.monthrange(end.year-1,end.month)[1]))
def auditor(rates):
    @lru_cache(maxsize=None)
    def interval(b,e):
        days=tuple(d for d in sorted(rates) if b<d<=e)
        f=F(1)
        for d in days:f*=1+rates[d]/100
        return days,(f-1)*100
    def calc(q,end,p):
        if end is None or not q:return {"status":"sem_identidade_ou_referencia"}
        if end not in q or end not in rates:return {"status":"referencia_sem_cota_ou_cdi"}
        t=anchor(end,p)
        eligible=[d for d in rates if d<=t]
        if not eligible:return {"status":"historico_insuficiente"}
        b=max(eligible)
        if (t-b).days>7 or b>=end:return {"status":"base_calendario_indisponivel"}
        if b not in q:return {"status":"historico_insuficiente" if min(q)>b else "cota_base_exata_ausente","base":b.isoformat()}
        days,cdi=interval(b,end)
        missing=[d.isoformat() for d in days if d not in q]
        if missing:return {"status":"lacuna_na_serie","dias_sem_cota":missing}
        if cdi<=0:return {"status":"cdi_nao_positivo"}
        ret=(q[end]/q[b]-1)*100
        return {"status":"calculado_preliminar","base":b.isoformat(),"fim":end.isoformat(),"dias_cdi":len(days),"cota_base":dec(q[b]),"cota_fim":dec(q[end]),"retorno_pct":dec(ret),"cdi_pct":dec(cdi),"percentual_cdi":dec(ret/cdi*100)}
    return calc
def match(a,b):
    if a["status"]!="calculado_preliminar" or b["status"]!="calculado_preliminar":
        return "ambos_indisponiveis" if a["status"]!="calculado_preliminar" and b["status"]!="calculado_preliminar" else "disponibilidade_divergente"
    if any(a[k]!=b[k] for k in ("base","fim","dias_cdi")):return "intervalo_divergente"
    return "reproduzido" if all(abs(F(a[k])-F(b[k]))<=TOL for k in ("retorno_pct","cdi_pct","percentual_cdi")) else "divergente"
def main():
    raw=Path(sys.argv[1]).read_bytes();r=json.loads(raw)
    require(r["versao"]=="933.2" and all(r[k] is False for k in FLAGS) and r["gate"]["liberar"] is False,"Artefato incompatível")
    p=json.loads((ROOT/"previa-dinamica/atual.json").read_text())
    # A auditoria usa o snapshot original do artefato, mesmo se o ponteiro avançar.
    o=r["origem"];folder=f"run-{int(o['run_id'])}-{int(o['tentativa'])}"
    prevraw=(ROOT/"previa-dinamica"/folder/"previa-dinamica-v932-9-5.json").read_bytes()
    require(hashlib.sha256(prevraw).hexdigest()==o["sha256_payload"],"Snapshot original divergente")
    prev={x["siico"]:x for x in json.loads(prevraw)["registros"]}
    require(len(r["registros"])==len(prev)==210 and {x["siico"] for x in r["registros"]}==set(prev),"Universo divergente")
    rates=series(r["cdi_diario"]);require(len(rates)==r["fonte_cdi"]["observacoes"],"Contagem CDI divergente")
    calc=auditor(rates); end=date.fromisoformat(r["referencia_comum"])
    out=[];groups=Counter();diff=[]
    for x in r["registros"]:
        src=prev[x["siico"]]["registro_fonte"];q=series(x["serie_cvm"],True)
        ref=date.fromisoformat(x["referencia_previa"]) if x["referencia_previa"] else None
        require(all(x[k] is False for k in FLAGS),"Registro autorizado indevidamente")
        require((x["identidade"] is None)==(not q),"Série sem identidade ou identidade sem série")
        require(not q or x["identidade"][0]==x["cnpj_comercial"]==src["cnpj_caixa"],"CNPJ divergente")
        if x["identidade"]:
            ident=prev[x["siico"]]["identidade_proposta"] or src["candidato"]
            require(x["identidade"]==[ident["cnpj_financeiro"],ident.get("id_subclasse") or ""],"Subclasse divergente")
        modes={};checks={}
        for mode,e in (("mesma_referencia",ref),("referencia_comum_calculos",end)):
            modes[mode]={};checks[mode]={}
            for period in PERIODS:
                v=calc(q,e,period);modes[mode][period]=v
                checks[mode][period]=match(v,x[mode][period])
                if mode=="referencia_comum_calculos" and v["status"]=="calculado_preliminar":groups[(period,v["base"],v["fim"],v["dias_cdi"],v["cdi_pct"])]+=1
        for period in PERIODS:
            v=modes["mesma_referencia"][period];old=src["rentabilidades"][period]
            if match(v,old)=="divergente":
                inferred=F(src["cota_data_comum"])/(1+F(old["retorno_pct"])/100)
                diff.append({"siico":x["siico"],"nome_caixa":x["nome_caixa"],"periodo":period,"base":v["base"],"fim":v["fim"],"cota_base_cvm":v["cota_base"],"cota_base_previa_inferida":dec(inferred),"cota_final_previa":src["cota_data_comum"],"cota_final_cvm":v["cota_fim"],"retorno_previa_pct":old["retorno_pct"],"retorno_cvm_pct":v["retorno_pct"],"diferenca_retorno_pp":dec(F(v["retorno_pct"])-F(old["retorno_pct"])),"diferenca_cdi_pp":dec(F(v["cdi_pct"])-F(old["cdi_pct"])),"diferenca_percentual_cdi_pp":dec(F(v["percentual_cdi"])-F(old["percentual_cdi"])),"causa":"cota_base_divergente_compativel_com_evidencia" if F(v["cota_fim"])==F(src["cota_data_comum"]) and abs(F(v["cdi_pct"])-F(old["cdi_pct"]))<=TOL and abs(F(v["cota_base"])-inferred)>TOL else "investigar","reapresentacao_comprovada":False})
        status="pre_operacional" if src["status"]=="classe_pre_operacional" else x["status_cadastral"]
        out.append({"siico":x["siico"],"identidade":x["identidade"],"status_cadastral":status,"pendencia_asset":x["pendencia_asset"],"checks":checks,**modes,**FLAGS})
    summary={"total":len(out),"cotas":sum(len(x["serie_cvm"]) for x in r["registros"]),"taxas_cdi":len(rates),"cadastro":dict(Counter(x["status_cadastral"] for x in out)),"reauditoria":{m:dict(Counter(v for x in out for v in x["checks"][m].values())) for m in ("mesma_referencia","referencia_comum_calculos")},"divergencias_previa":len(diff),"grupos_comuns":[{"periodo":k[0],"base":k[1],"fim":k[2],"dias_cdi":k[3],"cdi_pct":k[4],"total":n} for k,n in sorted(groups.items())]}
    result={"versao":"933.2.1","sha256_artefato_json":hashlib.sha256(raw).hexdigest(),"origem":o,"resumo":summary,"divergencias":diff,"registros":out,"gate":{"liberar":False,"motivos":["Calendário SGS ainda sem conferência externa de completude","Vínculos e âncoras Asset pendentes","Eventos e documentos não homologados"]},**FLAGS}
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
