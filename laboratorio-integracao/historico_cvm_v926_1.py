"""V926.1: histórico e retornos experimentais; não publica dados."""
import argparse, csv, json, urllib.parse, urllib.request
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo
from coletor_cvm_v926 import ROOT, LAB, candidates, download_month, evaluate, digits, num, code

BCB = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados"
D100 = Decimal(100)

def month_keys(today, count=14):
    n = today.year * 12 + today.month - 1
    return [f"{v//12:04d}{v%12+1:02d}" for v in range(n-count+1,n+1)]

def year_before(d):
    try:
        return d.replace(year=d.year-1)
    except ValueError:
        return d.replace(year=d.year-1, day=28)

from rede_financeira_resiliente import retry_source

@retry_source("BCB/SGS12")
def load_cdi(start, end):
    params = urllib.parse.urlencode({"formato":"json","dataInicial":start.strftime("%d/%m/%Y"),"dataFinal":end.strftime("%d/%m/%Y")})
    with urllib.request.urlopen(BCB+"?"+params, timeout=90) as response:
        raw = json.load(response)
    rates = {}
    for r in raw:
        d = datetime.strptime(r["data"],"%d/%m/%Y").date()
        v = num(r["valor"])
        if not start <= d <= end or v is None or v < 0 or v >= 100 or d in rates:
            raise ValueError("CDI inválido ou duplicado")
        rates[d] = v
    if not rates:
        raise ValueError("SGS 12 sem dados")
    return rates

def returns(points, rates, end=None):
    series = {date.fromisoformat(p["data"]):num(p["cota"]) for p in points}
    end = end or max(series)
    if end not in series:
        return {}
    calendar = sorted(rates)
    targets = {"dia":end-timedelta(days=1),"mes":end.replace(day=1)-timedelta(days=1),
               "ano":date(end.year-1,12,31),"12m":year_before(end)}
    out = {}
    for k,target in targets.items():
        previous = [d for d in calendar if d <= target and d < end]
        base = previous[-1] if previous else None
        item = {"fim":end.isoformat(),"alvo_base":target.isoformat(),"base":base.isoformat() if base else None,
                "retorno_pct":None,"cdi_pct":None,"percentual_cdi":None,"status":"historico_insuficiente"}
        out[k] = item
        if base is None or (target-base).days>7 or base not in series:
            continue
        if end not in rates:
            item["status"]="cdi_sem_data_final"
            continue
        expected = [d for d in calendar if base < d <= end]
        if not expected or any(d not in series for d in expected):
            item["status"]="lacuna_cotas"
            continue
        # O calendário observado do SGS é uma verificação preliminar, não homologação.
        if any(d not in rates for d in series if base < d <= end):
            item["status"]="calendario_divergente"
            continue
        r = (series[end]/series[base]-1)*D100
        factor = Decimal(1)
        for d in expected:
            factor *= 1+rates[d]/D100
        cdi = (factor-1)*D100
        item.update({"retorno_pct":str(r),"cdi_pct":str(cdi),"percentual_cdi":str(r/cdi*D100) if cdi else None,
                     "dias_cdi":len(expected),"status":"calculado_preliminar"})
    return out

def triage_uncovered(ids):
    asset=json.loads((ROOT/"fundos.json").read_text(encoding="utf-8-sig"))
    counts=Counter(digits(m.get("nu_cnpj")) for m in asset)
    return [{"codigo":code(m.get("co_siico00") or m.get("co_siico")),"nome":m.get("no_fundo"),
             "cnpj":digits(m.get("nu_cnpj")),"status":"cnpj_compartilhado" if counts[digits(m.get("nu_cnpj"))]>1 else "identidade_pendente"}
            for m in asset if m.get("ic_flag_exibir_portfolio") not in (False,0) and digits(m.get("nu_cnpj")) not in ids]

def test():
    d=lambda s:date.fromisoformat(s)
    pts=[{"data":"2026-11-30","cota":"100"},{"data":"2026-12-01","cota":"101"},{"data":"2026-12-02","cota":"102"}]
    rates={d(p["data"]):Decimal("0.05") for p in pts}
    r=returns(pts,rates)
    assert Decimal(r["mes"]["retorno_pct"])==2
    assert Decimal(r["mes"]["cdi_pct"])==Decimal("0.100025")
    assert r["12m"]["retorno_pct"] is None
    assert returns([pts[0],pts[2]],rates)["mes"]["status"]=="lacuna_cotas"
    assert len(month_keys(d("2026-12-08")))==14 and month_keys(d("2026-12-08"))[0]=="202511"
    assert year_before(d("2024-02-29"))==d("2023-02-28")
    print("Autotestes de período, CDI composto e lacunas concluídos")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        test();return
    ids=candidates()
    today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    months=sorted(set(month_keys(today))|{a["ancora_data"][:7].replace("-","") for a in ids.values()})
    start=date(int(months[0][:4]),int(months[0][4:]),1)
    rates=load_cdi(start,today)
    all_series=defaultdict(lambda:defaultdict(set))
    for month in months:
        print("Coletando",month,flush=True)
        for c,dates in download_month(month,ids).items():
            for d,values in dates.items():
                all_series[c][d].update(values)
    tri={r["cnpj"]:r for r in csv.DictReader((LAB/"triagem_com_cdi.csv").open(encoding="utf-8-sig"),delimiter=";") if r["grupo_triagem"]=="prioridade_exata"}
    records=[]
    for c,a in sorted(ids.items()):
        r={"cnpj":c,**a,**evaluate(c,a,all_series[c],today.isoformat())}
        if r["status"]=="coletado_experimental":
            r["rentabilidades"]=returns(r["historico"],rates)
            t=tri[c]
            old=date.fromisoformat(t["data_cota_cvm"])
            recalc=returns(r["historico"],rates,old)
            r["comparacao_triagem"]={}
            for k,field in [("dia","ret_dia"),("mes","ret_mes"),("ano","ret_ano"),("12m","ret_12m")]:
                x=recalc.get(k,{})
                v=num(x.get("retorno_pct")); orig=num(t.get(field))
                r["comparacao_triagem"][k]={"data":old.isoformat(),"calculado":str(v) if v is not None else None,
                    "triagem":str(orig) if orig is not None else None,"diferenca_pp":str(v-orig) if v is not None and orig is not None else None}
        records.append(r)
    pending=triage_uncovered(ids)
    summary={"identidades":dict(Counter(r["status"] for r in records)),
             "periodos":{k:dict(Counter(r.get("rentabilidades",{}).get(k,{}).get("status","nao_coletado") for r in records)) for k in ("dia","mes","ano","12m")},
             "pendentes":len(pending),"pontos":sum(len(r.get("historico",[])) for r in records),
             "datas_ultimas":dict(Counter(r["ultima_cota"]["data"] for r in records if "ultima_cota" in r)),
             "cdi_inicio":min(rates).isoformat(),"cdi_fim":max(rates).isoformat(),"dias_cdi":len(rates)}
    payload={"versao":"926.1","homologado":False,"publicar":False,"gerado_em":datetime.now(timezone.utc).isoformat(),
             "meses":months,"fonte_cdi":BCB,"resumo":summary,"registros":records,"pendentes":pending}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    temp=args.output.with_suffix(".tmp")
    temp.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    temp.replace(args.output)
    print(json.dumps(summary,ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
