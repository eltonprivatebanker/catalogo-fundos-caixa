"""V932.3: atualização financeira experimental com vínculos fixados no snapshot anterior.
Recalcula cotas e CDI sem reconstruir o mapa cadastral. Não publica.
Mantém o esquema V931.4; a auditoria cadastral corrente é independente.
"""
import argparse, hashlib, json
from collections import Counter, defaultdict
from datetime import datetime, date, timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo
from urllib.error import HTTPError
from coletor_cvm_v926 import ROOT, URL, download_month, digits, code, num
from historico_cvm_v926_1 import BCB, month_keys, load_cdi, returns
from diagnostico_cotas_cvm_v931_3 import extend, inspect

PERIODS=("dia","mes","ano","12m")
def exact_points(r, series, today):
    c=r["candidato"]
    if not c or c["tipo_fundo"] not in ("FI","FIF"):
        return []
    sub=c["id_subclasse"] or ""
    pts=[]
    for d,vals in sorted(series.items()):
        if d>today:
            continue
        match=[q for s,q in vals if s==sub]
        if len(match)==1 and match[0] is not None and match[0]>0:
            pts.append({"data":d,"cota":str(match[0])})
    return pts

def asset_evidence(m, points, r):
    # Não utiliza cota histórica Asset para calcular a rentabilidade CVM.
    q=num(m.get("vr_cota_atual"))
    d=str(m.get("dt_cota_atual") or "")[:10]
    by_date={p["data"]:num(p["cota"]) for p in points}
    same=by_date.get(d)
    anchors=[]
    for k in ("atual","dia_anterior","mes_anterior","ano_anterior","12m_anterior"):
        day=str(m.get("dt_cota_"+k) or "")[:10]
        v=num(m.get("vr_cota_"+k))
        if not day or v is None or v<=0:
            continue
        x=by_date.get(day)
        anchors.append({"data":day,"asset":str(v),"cvm":str(x) if x is not None else None,
                        "status":"sem_cvm_mesma_data" if x is None else "exata" if x==v else "divergente"})
    return {"data":d or None,"cota":str(q) if q is not None and q>0 else None,
            "cvm_mesma_data":str(same) if same is not None else None,
            "diferenca_pct":str((same/q-1)*100) if same is not None and q is not None and q>0 else None,
            "ancoras":anchors,
            "retornos_asset":{p:str(num(m.get(k))) if num(m.get(k)) is not None else None for p,k in
            zip(PERIODS,("pc_rentabilidade_dia_anterior","pc_rentabilidade_mes_anterior","pc_rentabilidade_ano_anterior","pc_rentabilidade_12m_anterior"))}}

def common_date(prepared,rates):
    # Última data com maior cobertura de cotas, restrita ao calendário CDI observado.
    counts=Counter()
    for r,fin,pts in prepared:
        if fin["status"]=="cotas_localizadas_experimental":
            counts.update(p["data"] for p in pts if date.fromisoformat(p["data"]) in rates)
    if not counts:
        raise ValueError("Nenhuma data comum CVM/BCB")
    # Não escolher um dia antigo só por maior cobertura: usar a última data
    # que alcança pelo menos 90% do máximo observado.
    top=max(counts.values())
    return max(d for d,n in counts.items() if n*10>=top*9)

def calculate(r,fin,pts,rates,asof):
    empty={p:{"status":"nao_calculado","fim":asof,"base":None,"retorno_pct":None,"cdi_pct":None,"percentual_cdi":None} for p in PERIODS}
    if fin["status"]!="cotas_localizadas_experimental":
        return empty
    if not any(p["data"]==asof for p in pts):
        return {p:{**v,"status":"sem_cota_data_comum"} for p,v in empty.items()}
    return returns(pts,rates,date.fromisoformat(asof))

def select_date(prepared, rates, previous):
    """Escolhe a data mais recente que preserva a cobertura individual anterior."""
    floor=previous["data_referencia"]
    prior={r["codigo_siico"]:r for r in previous["registros"]}
    dates={p["data"] for r,fin,pts in prepared
           if fin["status"]=="cotas_localizadas_experimental"
           for p in pts if p["data"]>=floor and date.fromisoformat(p["data"]) in rates}
    for asof in sorted(dates,reverse=True):
        ok=True
        for r,fin,pts in prepared:
            old=prior[r["codigo_siico"]]
            if old["cota_data_comum"] is not None:
                if fin["status"]!="cotas_localizadas_experimental" or not any(p["data"]==asof for p in pts):
                    ok=False
                    break
            if any(old["rentabilidades"][p]["status"]=="calculado_preliminar" for p in PERIODS):
                new=calculate(r,fin,pts,rates,asof)
                if any(old["rentabilidades"][p]["status"]=="calculado_preliminar" and new[p]["status"]!="calculado_preliminar" for p in PERIODS):
                    ok=False
                    break
        if ok:
            return asof
    raise ValueError("Nenhuma data CVM/BCB sem regressão de cobertura ou períodos")

def test():
    d=date.fromisoformat
    rates={d(x):Decimal("0.05") for x in ("2026-11-30","2026-12-01","2026-12-02")}
    row={"candidato":{"id_subclasse":"A","tipo_fundo":"FI"}}
    s={"2026-11-30":{("A",Decimal(100)),("B",Decimal(7))},"2026-12-01":{("A",Decimal(101))},"2026-12-02":{("A",Decimal(102))}}
    pts=exact_points(row,s,"2026-12-02")
    fin=inspect(row,s,"2026-12-02")
    assert len(pts)==3
    assert common_date([(row,fin,pts)],rates)=="2026-12-02"
    x=calculate(row,fin,pts,rates,"2026-12-02")
    assert Decimal(x["mes"]["retorno_pct"])==2 and Decimal(x["mes"]["cdi_pct"])==Decimal("0.100025")
    assert calculate(row,fin,pts,rates,"2026-12-03")["mes"]["status"]=="sem_cota_data_comum"
    assert calculate(row,fin,[pts[0],pts[2]],rates,"2026-12-02")["mes"]["status"]=="lacuna_cotas"
    assert x["12m"]["retorno_pct"] is None
    row["codigo_siico"]="1"
    prior={"data_referencia":"2026-12-01","registros":[{"codigo_siico":"1","cota_data_comum":"101","rentabilidades":{p:{"status":"nao_calculado"} for p in PERIODS}}]}
    assert select_date([(row,fin,pts)],rates,prior)=="2026-12-02"
    row2={**row,"codigo_siico":"2"}
    prior["registros"].append({**prior["registros"][0],"codigo_siico":"2"})
    assert select_date([(row,fin,pts),(row2,fin,pts[:2])],rates,prior)=="2026-12-01"
    try:
        select_date([(row,fin,pts),(row2,fin,pts[:1])],rates,prior)
    except ValueError:
        pass
    else:
        raise AssertionError("Regressão de cobertura não bloqueada")
    def missing(month, ids):
        raise HTTPError(URL.format(month), 404, "Not Found", None, None)
    assert collect_month("202701", set(), d("2027-01-01"), missing) is None
    try:
        collect_month("202612", set(), d("2027-01-01"), missing)
    except HTTPError:
        pass
    else:
        raise AssertionError("Arquivo histórico ausente não bloqueado")
    def unavailable(month, ids):
        raise HTTPError(URL.format(month), 503, "Unavailable", None, None)
    try:
        collect_month("202701", set(), d("2027-01-01"), unavailable)
    except HTTPError:
        pass
    else:
        raise AssertionError("Falha de rede não bloqueada")
    assert collect_month("202612", set(), d("2027-01-01"), lambda m,i: {"ok": {}}) == {"ok": {}}
    print("Autotestes V932.3 OK")

def collect_month(month, ids, today, downloader=download_month):
    try:
        return downloader(month, ids)
    except HTTPError as exc:
        if exc.code != 404 or month != today.strftime("%Y%m"):
            raise
        print("CVM: mês corrente ainda indisponível: " + month, flush=True)
        return None

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--input",type=Path)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--self-test",action="store_true")
    a=p.parse_args()
    if a.self_test:
        test()
        return
    if not a.input:
        p.error("--input obrigatório")
    raw=a.input.read_bytes()
    previous=json.loads(raw)
    if previous.get("versao")!="931.4" or any(previous.get(k) is not False for k in ("homologado","aplicar","publicar")):
        raise ValueError("Snapshot anterior incompatível")
    asset_raw=(ROOT/"fundos.json").read_bytes()
    if hashlib.sha256(asset_raw).hexdigest()!=previous["sha256_asset"]:
        raise ValueError("Asset alterado desde a auditoria")
    asset={code(m.get("co_siico00") or m.get("co_siico")):m for m in json.loads(asset_raw)}
    # Clonar apenas registros do snapshot experimental já verificado.
    # O cálculo abaixo substitui todos os campos financeiros; jamais reutiliza cotas antigas.
    rows=previous["registros"]
    if len(rows)!=previous["resumo"]["total"] or len({r["codigo_siico"] for r in rows})!=len(rows):
        raise ValueError("Inventário anterior inconsistente")
    ids={r["candidato"]["cnpj_financeiro"] for r in rows if r["candidato"] and r["candidato"]["tipo_fundo"] in ("FI","FIF")}
    today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    months=month_keys(today,14)
    rates=load_cdi(date(int(months[0][:4]),int(months[0][4:]),1),today)
    series=defaultdict(lambda:defaultdict(set))
    collected_months=[]
    for month in months:
        print("CVM",month,flush=True)
        data=collect_month(month,ids,today)
        if data is None:
            continue
        collected_months.append(month)
        for c,ds in data.items():
            for d,vs in ds.items():
                series[c][d].update(vs)
    prepared=[]
    for r in rows:
        sid=r["codigo_siico"]; m=asset[sid]
        if digits(m.get("nu_cnpj"))!=r["cnpj_caixa"]:
            raise ValueError("CNPJ Asset divergente "+sid)
        s=series.get((r["candidato"] or {}).get("cnpj_financeiro"),{})
        fin=inspect(r,s,today.isoformat())
        pts=exact_points(r,s,today.isoformat())
        prepared.append((r,fin,pts))
    # Diagnóstico de disponibilidade: mantém a data comum e as travas existentes.
    floor=previous["data_referencia"]
    prior={r["codigo_siico"]:r for r in previous["registros"]}
    days=sorted({d.isoformat() for d in rates if d.isoformat()>=floor} |
                {p["data"] for _,_,pts in prepared for p in pts if p["data"]>=floor})
    coverage=[]
    for day in days:
        missing=[]; available=0; lost=[]
        for r,fin,pts in prepared:
            sid=r["codigo_siico"]; old=prior[sid]
            present=fin["status"]=="cotas_localizadas_experimental" and any(p["data"]==day for p in pts)
            available+=int(present)
            if old["cota_data_comum"] is not None and not present: missing.append(sid)
            if day in {d.isoformat() for d in rates} and present:
                rr=calculate(r,fin,pts,rates,day)
                if any(old["rentabilidades"][p]["status"]=="calculado_preliminar" and rr[p]["status"]!="calculado_preliminar" for p in PERIODS):
                    lost.append(sid)
        coverage.append({"data":day,"cdi_disponivel":date.fromisoformat(day) in rates,
                         "cotas":available,"faltantes_da_base_anterior":missing,"perdas_de_periodo":lost})
    date_report={"data_base_anterior":floor,"ultima_data_cdi":max(rates).isoformat() if rates else None,
                 "ultima_cota_identificada":max((p["data"] for _,_,pts in prepared for p in pts),default=None),
                 "datas":coverage,"data_selecionada":None}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    date_path=a.output.parent/"diagnostico-datas-v932-4.json"
    date_path.write_text(json.dumps(date_report,ensure_ascii=False,indent=2),encoding="utf-8")
    asof=select_date(prepared,rates,previous)
    date_report["data_selecionada"]=asof
    date_path.write_text(json.dumps(date_report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"diagnostico_datas":date_report},ensure_ascii=False),flush=True)
    for r,fin,pts in prepared:
        m=asset[r["codigo_siico"]]
        r["financeiro"]=fin
        r["asset"]=asset_evidence(m,pts,r)
        r["categoria_caixa"]=m.get("no_classificacao_cvm")
        r["benchmark_caixa"]=m.get("no_benchmark")
        r["rentabilidades"]=calculate(r,fin,pts,rates,asof)
        r["cota_data_comum"]=next((p["cota"] for p in pts if p["data"]==asof),None) if fin["status"]=="cotas_localizadas_experimental" else None
    summary={"total":len(rows),"candidatos":sum(r["candidato"] is not None for r in rows),
             "cotas":sum(r["financeiro"]["ultima_cota"] is not None for r in rows),
             "data_comum":sum(r["cota_data_comum"] is not None for r in rows),
             "periodos":{p:dict(Counter(r["rentabilidades"][p]["status"] for r in rows)) for p in PERIODS},
             "financeiro":dict(Counter(r["financeiro"]["status"] for r in rows))}
    payload={"versao":"931.4","homologado":False,"aplicar":False,"publicar":False,
             "gerado_em":datetime.now(timezone.utc).isoformat(),"data_referencia":asof,
             "fonte_cdi":BCB,"fonte_cvm":URL,"meses":collected_months,"sha256_asset":previous["sha256_asset"],
             "sha256_cadastro_cvm":previous["sha256_cadastro_cvm"],"sha256_auditoria":previous["sha256_auditoria"],
             "sha256_snapshot_base":hashlib.sha256(raw).hexdigest(),"motor":"932.3-vinculos-fixos",
             "resumo":summary,"registros":rows}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=a.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    tmp.replace(a.output)
    print(json.dumps({"data_referencia":asof,**summary},ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
