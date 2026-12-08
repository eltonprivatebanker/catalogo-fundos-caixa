"""Investiga divergências de datas CAIXA x CVM. Não publica nem aprova dados."""
import csv, json
from collections import defaultdict, Counter
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
import requests
from robo_cvm_laboratorio import read_zip, URL, norm, dec

OUT = Path("laboratorio_cvm")
TOL = Decimal("0.0001")  # 0,01% relativo
WINDOW = 15  # dias corridos antes/depois; busca diagnóstica

def investigate(item, rows, failed=False):
    q = dec(item["cota_caixa"])
    dt = date.fromisoformat(item["data_comparacao"])
    if q is None or q <= 0:
        raise ValueError("Cota CAIXA inválida")
    grouped = defaultdict(set)
    for r in rows:
        if abs((r[2]-dt).days) <= WINDOW:
            grouped[(r[1],r[6])].add((r[2],r[3]))
    result = dict(item)
    result.update({"investigacao":"","datas_exatas":"","datas_tolerancia":"",
                   "data_mais_proxima":"","cota_mais_proxima":"","dif_min_pct":"",
                   "dias_deslocamento":"","observacao":""})
    if failed:
        result["investigacao"]="coleta_incompleta"
        return result
    if len(grouped)!=1:
        result["investigacao"]="serie_ambigua" if grouped else "sem_serie"
        return result
    serie = next(iter(grouped.values()))
    if len({d for d,v in serie})!=len(serie):
        result["investigacao"]="conflito_na_serie"
        return result
    ranked = sorted(((abs(v/q-1),d,v) for d,v in serie),key=lambda x:(x[0],abs((x[1]-dt).days),x[1]))
    exact=[d for e,d,v in ranked if e==0]
    near=[d for e,d,v in ranked if e<=TOL]
    e,d,v=ranked[0]
    result.update({"datas_exatas":" | ".join(map(str,sorted(exact))),
                   "datas_tolerancia":" | ".join(map(str,sorted(near))),
                   "data_mais_proxima":str(d),"cota_mais_proxima":str(v),
                   "dif_min_pct":str((v/q-1)*100),"dias_deslocamento":str((d-dt).days)})
    if dt in exact:
        result["investigacao"]="revisao_mesma_data"
    elif len(exact)==1:
        result["investigacao"]="cota_exata_outra_data"
    elif len(exact)>1:
        result["investigacao"]="cota_exata_varias_datas"
    elif near:
        result["investigacao"]="cota_aproximada"
    else:
        result["investigacao"]="sem_correspondencia_na_janela"
    result["observacao"]="Coincidência de cota é indício, não comprovação de identidade ou data."
    return result

def months_between(start,end):
    p=start.replace(day=1)
    while p<=end:
        yield p.strftime("%Y%m")
        p=(p+timedelta(days=32)).replace(day=1)

def self_test():
    dt=date(2026,11,26)
    item={"cota_caixa":"100","data_comparacao":str(dt)}
    def r(d,q,sub=""):return ("17322725000107",sub,d,Decimal(q),None,"teste","CNPJ_FUNDO_CLASSE")
    assert investigate(item,[r(dt,"102"),r(dt-timedelta(days=3),"100")])["investigacao"]=="cota_exata_outra_data"
    assert investigate(item,[r(dt,"100"),r(dt,"101")])["investigacao"]=="conflito_na_serie"
    assert investigate(item,[r(dt,"100"),r(dt,"101","B")])["investigacao"]=="serie_ambigua"
    assert investigate(item,[r(dt,"99")])["investigacao"]=="sem_correspondencia_na_janela"
    assert investigate(item,[r(dt,"100")],True)["investigacao"]=="coleta_incompleta"
    print("Testes sintéticos da investigação aprovados.")

def main():
    self_test()
    with (OUT/"auditoria_mesma_data.csv").open(encoding="utf-8-sig",newline="") as f:
        audit=list(csv.DictReader(f,delimiter=";"))
    items=[r for r in audit if r["situacao"]=="cota_divergente"]
    if not items:
        with (OUT/"investigacao_divergencias.csv").open("w",encoding="utf-8-sig",newline="") as f:
            csv.DictWriter(f,fieldnames=["fundo_caixa","cnpj","data_comparacao","investigacao"],delimiter=";").writeheader()
        (OUT/"diagnostico_divergencias.json").write_text(json.dumps({"registros":0,"situacoes":{},"falhas":{},"homologado":False}),encoding="utf-8")
        print("Nenhuma divergência a investigar.")
        return
    end=min(max(date.fromisoformat(r["data_comparacao"])+timedelta(days=WINDOW) for r in items),date.today())
    start=min(date.fromisoformat(r["data_comparacao"])-timedelta(days=WINDOW) for r in items)
    ids={norm(r["cnpj"]) for r in items}
    series=defaultdict(list); errors={}
    with requests.Session() as s:
        for m in months_between(start,end):
            url=URL.format(m)
            try:
                print("Consultando CVM",m,flush=True)
                with s.get(url,timeout=(15,120)) as res:
                    res.raise_for_status()
                    rows,_=read_zip(res.content,ids,end,url)
                for r in rows:
                    if r[2]>=start:series[r[0]].append(r)
            except Exception as e:errors[m]=str(e)
    result=[]
    for r in items:
        dt=date.fromisoformat(r["data_comparacao"])
        needed=set(months_between(dt-timedelta(days=WINDOW),min(dt+timedelta(days=WINDOW),end)))
        result.append(investigate(r,series[norm(r["cnpj"])],bool(needed & errors.keys())))
    with (OUT/"investigacao_divergencias.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(result[0]),delimiter=";");w.writeheader();w.writerows(result)
    report={"registros":len(result),"situacoes":dict(Counter(r["investigacao"] for r in result)),
            "janela_inicio":str(start),"janela_fim":str(end),"falhas":errors,"homologado":False}
    (OUT/"diagnostico_divergencias.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=="__main__":main()
