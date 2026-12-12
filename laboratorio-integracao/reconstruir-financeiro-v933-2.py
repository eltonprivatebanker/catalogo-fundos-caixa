"""V933.2 — reconstrução independente CVM/BCB, somente laboratório."""
import json, hashlib, sys, runpy, urllib.request, urllib.parse, calendar
from pathlib import Path
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, localcontext
from collections import defaultdict, Counter
from bisect import bisect_right
root=Path(__file__).parent
cvm=runpy.run_path(str(root/"conferir-cvm-v933-1-2.py"))
download,rows,digits,value,decimal,BASE=(cvm[k] for k in ("download","rows","digits","value","decimal","BASE"))
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
PERIODS=("dia","mes","ano","12m")
TOL=Decimal("0.0000001")
def check(condition,msg):
    if not condition: raise ValueError(msg)
def iso(s): return date.fromisoformat(s)
def s(d): return d.isoformat()
from rede_financeira_resiliente import retry_source

@retry_source("BCB/SGS12/auditoria")
def official_cdi(start,end):
    url="https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados?"+urllib.parse.urlencode({"formato":"json","dataInicial":start.strftime("%d/%m/%Y"),"dataFinal":end.strftime("%d/%m/%Y")})
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Catalogo-auditoria/933.2"}),timeout=120) as r:
        check(urllib.parse.urlparse(r.geturl()).hostname=="api.bcb.gov.br","Origem BCB inválida")
        raw=r.read(5*1024*1024+1)
    check(len(raw)<=5*1024*1024,"Resposta BCB excessiva")
    rates={}
    for x in json.loads(raw):
        d=datetime.strptime(x["data"],"%d/%m/%Y").date();v=decimal(x["valor"])
        check(start<=d<=end and d not in rates and v is not None and 0<=v<1,"CDI inválido ou duplicado")
        rates[d]=v
    check(bool(rates) and max(rates)>=end-timedelta(days=3),"CDI sem cobertura final")
    return rates,{"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"observacoes":len(rates),"unidade":"% a.d."}
def months(start,end):
    d=start.replace(day=1)
    while d<=end:
        yield d.strftime("%Y%m")
        d=(d.replace(day=28)+timedelta(days=4)).replace(day=1)
def target(end,p,rate_dates):
    if p=="dia":
        i=bisect_right(rate_dates,end-timedelta(days=1))-1
        return rate_dates[i] if i>=0 else None
    if p=="mes":return end.replace(day=1)-timedelta(days=1)
    if p=="ano":return date(end.year-1,12,31)
    y=end.year-1
    return date(y,end.month,min(end.day,calendar.monthrange(y,end.month)[1]))
def compute(quotes,rate,ending,p):
    # Base anterior ou na data-alvo, nunca mais recente; sem preencher lacunas.
    dates=sorted(quotes);rd=sorted(rate)
    if ending not in quotes or ending not in rate:return {"status":"referencia_sem_cota_ou_cdi"}
    t=target(ending,p,rd)
    if t is None:return {"status":"historico_insuficiente"}
    i=bisect_right(dates,t)-1
    if i<0 or (t-dates[i]).days>7:return {"status":"historico_insuficiente","alvo_base":s(t)}
    b=dates[i]
    if p=="dia" and b!=t:return {"status":"cota_dia_anterior_ausente","alvo_base":s(t)}
    if b>=ending:return {"status":"periodo_invalido"}
    days=[d for d in rd if b<d<=ending]
    missing=[s(d) for d in days if d not in quotes]
    if not days or missing:return {"status":"lacuna_na_serie","base":s(b),"fim":s(ending),"dias_sem_cota":missing}
    with localcontext() as ctx:
        ctx.prec=40
        factor=Decimal(1)
        for d in days:factor*=1+rate[d]/100
        ret=(quotes[ending]/quotes[b]-1)*100
        cdi=(factor-1)*100
        if cdi<=0:return {"status":"cdi_nao_positivo"}
        return {"status":"calculado_preliminar","alvo_base":s(t),"base":s(b),"fim":s(ending),"cota_base":str(quotes[b]),"cota_fim":str(quotes[ending]),"retorno_pct":str(ret),"cdi_pct":str(cdi),"percentual_cdi":str(ret/cdi*100),"dias_cdi":len(days)}
def compare(new,old):
    if new["status"]!="calculado_preliminar" or old["status"]!="calculado_preliminar":return {"status":"indisponivel_em_uma_serie"}
    if any(new[k]!=old[k] for k in ("base","fim","dias_cdi")):return {"status":"intervalo_diferente"}
    delta={k:str(Decimal(new[k])-Decimal(old[k])) for k in ("retorno_pct","cdi_pct","percentual_cdi")}
    return {"status":"reproduzido" if all(abs(Decimal(v))<=TOL for v in delta.values()) else "divergente","diferencas_pp":delta}
def cadastral(r,ev):
    ident=r.get("identidade_proposta") or r["registro_fonte"].get("candidato")
    if not ident:return None,"identidade_pendente"
    if ident.get("tipo_fundo")=="FII":return None,"fii_fonte_especifica"
    c=digits(ident["cnpj_financeiro"]);sub=ident.get("id_subclasse") or ""
    if c!=digits(r["registro_fonte"]["cnpj_caixa"]):return None,"cnpj_divergente"
    classes=[y["row"] for y in ev["cadastro_atual"] if Path(y["member"]).name.lower()=="registro_classe.csv" and digits(value(y["row"],"cnpj_classe"))==c and value(y["row"],"situacao")=="Em Funcionamento Normal"]
    if len(classes)!=1:return None,"classe_ativa_nao_unica"
    if sub:
        matches=[y["row"] for y in ev["subclasses_atual"] if value(y["row"],"id_subclasse")==sub and value(y["row"],"id_registro_classe")==value(classes[0],"id_registro_classe") and value(y["row"],"situacao")=="Em Funcionamento Normal"]
        if len(matches)!=1:return None,"subclasse_ativa_nao_unica"
    elif ev["subclasses_atual"]:return None,"subclasse_nao_definida"
    return (c,sub),"vinculo_preliminar_confirmado_no_cadastro_atual"
def main():
    ev=json.loads(Path(sys.argv[1]).read_text())
    check(ev["versao"]=="933.1.2.1" and all(ev[k] is False for k in FLAGS),"Conferência inválida")
    pointer=json.loads((root/"previa-dinamica/atual.json").read_text())
    check(pointer["pasta"]==f"run-{pointer['run_id']}-{pointer['tentativa']}" and all(pointer[k] is False for k in FLAGS),"Ponteiro inválido")
    raw=(root/"previa-dinamica"/pointer["pasta"]/"previa-dinamica-v932-9-5.json").read_bytes()
    check(hashlib.sha256(raw).hexdigest()==pointer["sha256_payload"]==ev["origem"]["sha256_payload"],"Snapshot divergente")
    payload=json.loads(raw);records=payload["registros"];evidence={r["siico"]:r for r in ev["registros"]}
    check(len(records)==len(evidence)==210 and {r["siico"] for r in records}==set(evidence),"Universo divergente")
    end=max(iso(r["data_referencia_financeira"]) for r in records if r["data_referencia_financeira"])
    start=target(end,"12m",[])-timedelta(days=35)
    rate,bcmeta=official_cdi(start,end)
    identities={r["siico"]:cadastral(r,evidence[r["siico"]]) for r in records}
    keys=[k for k,status in identities.values() if k]
    check(len(set(keys))==len(keys),"Identidades financeiras duplicadas")
    wanted=set(keys); observations=defaultdict(lambda:defaultdict(list)); other=defaultdict(set); sources=[]
    cnpjs={k[0] for k in wanted}
    for m in months(start,end):
        z,meta=download(BASE+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+m+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in rows(z,member):
                    c=digits(value(row,"cnpj_fundo_classe","cnpj_fundo"))
                    if c not in cnpjs:continue
                    key=(c,value(row,"id_subclasse") or "")
                    d=iso(value(row,"dt_comptc"))
                    if not start<=d<=end:continue
                    if key in wanted:observations[key][d].append(decimal(value(row,"vl_quota")))
                    else:other[c].add(s(d))
    out=[]
    for r in records:
        src=r["registro_fonte"];siico=r["siico"];key,status=identities[siico]
        obs=observations[key] if key else {}
        conflicts=[s(d) for d,v in obs.items() if len(v)!=1 or v[0] is None or v[0]<=0]
        quotes={d:v[0] for d,v in obs.items() if len(v)==1 and v[0] is not None and v[0]>0}
        ref=iso(r["data_referencia_financeira"]) if r["data_referencia_financeira"] else None
        def calculate(d):
            return {p:compute(quotes,rate,d,p) if key and d else {"status":"sem_identidade_ou_referencia"} for p in PERIODS}
        same=calculate(ref);common=calculate(end)
        comparison={p:compare(same[p],src["rentabilidades"][p]) for p in PERIODS}
        out.append({"siico":siico,"cnpj_comercial":src["cnpj_caixa"],"nome_caixa":src["nome_caixa"],"categoria_caixa":src["categoria_caixa"],"benchmark_caixa":src["benchmark_caixa"],"identidade":list(key) if key else None,"status_cadastral":status,"referencia_previa":s(ref) if ref else None,"referencia_comum":s(end),"cota_referencia_comum":str(quotes[end]) if end in quotes else None,"datas_invalidas_ou_duplicadas":sorted(conflicts),"datas_outras_identidades_nao_utilizadas":len(other[key[0]]) if key else 0,"pendencia_asset":bool(evidence[siico]["ancoras"]),"serie_cvm":[[s(d),str(v)] for d,v in sorted(quotes.items())],"mesma_referencia":same,"referencia_comum_calculos":common,"comparacao_previa":comparison,**FLAGS})
    summary={"total":len(out),"cadastro":dict(Counter(r["status_cadastral"] for r in out)),"cota_referencia_comum":sum(r["cota_referencia_comum"] is not None for r in out),"comparacao":{p:dict(Counter(r["comparacao_previa"][p]["status"] for r in out)) for p in PERIODS},"mesma_referencia":{p:dict(Counter(r["mesma_referencia"][p]["status"] for r in out)) for p in PERIODS},"referencia_comum":{p:dict(Counter(r["referencia_comum_calculos"][p]["status"] for r in out)) for p in PERIODS}}
    result={"versao":"933.2","modo":"reconstrucao_isolada","origem":ev["origem"],"coletado_em":datetime.now(timezone.utc).isoformat(),"referencia_comum":s(end),"inicio_janela":s(start),"fontes_cvm":sources,"fontes_conferencia_cadastral":ev["fontes"],"fonte_cdi":bcmeta,"cdi_diario":[[s(d),str(v)] for d,v in sorted(rate.items())],"resumo":summary,"registros":out,"gate":{"liberar":False,"motivo":"Vínculos e diferenças históricas pendentes; não constitui homologação"},**FLAGS}
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
