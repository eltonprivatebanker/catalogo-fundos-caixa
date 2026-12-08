"""Auditoria CAIXA x CVM na mesma data. Somente leitura das fontes."""
import csv
import io
import json
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path
import requests
from robo_cvm_laboratorio import norm, valid_cnpj, read_zip, URL

CAIXA = "https://raw.githubusercontent.com/eltonprivatebanker/catalogo-fundos-caixa/Testes-da-vers%C3%A3o-01/dados_atuais.csv"
OUT = Path("laboratorio_cvm")
TOL = Decimal("0.0001") # 0,01% relativo; triagem, não homologação

def br_decimal(s):
    try:
        n = Decimal(str(s).strip().replace(".","").replace(",","."))
        return n if n.is_finite() and n > 0 else None
    except (InvalidOperation, ValueError):
        return None

def ref(s):
    try:
        d,m,y = map(int,s.split("/"))
        return date(y,m,d)
    except (ValueError, AttributeError):
        return None

def compare(q, hits):
    # Não seleciona a série cuja cota é mais próxima: identidade ambígua permanece bloqueada.
    pairs={(r[1],r[3]) for r in hits}
    if not pairs: return "sem_cota_cvm_na_data",None,None
    if len(pairs)!=1: return "serie_cvm_ambigua",None,None
    sub,v=next(iter(pairs))
    diff=(v/q-1)*100
    return ("cota_concordante" if abs(v/q-1)<=TOL else "cota_divergente"),v,diff

def main():
    with requests.Session() as s:
        print("Baixando base CAIXA de testes...",flush=True)
        ca=list(csv.DictReader(io.StringIO(Path("caixa_snapshot.csv").read_text(encoding="utf-8-sig"))))
        if not ca or not {"CNPJ","Fundo","Cota (R$)","Data Rentabilidade Ref"} <= set(ca[0]):
            raise ValueError("Estrutura CAIXA inesperada")
        with (OUT/"cvm_candidatos.csv").open(encoding="utf-8-sig",newline="") as f:
            cv=list(csv.DictReader(f,delimiter=";"))
        cc=Counter(norm(x["CNPJ"]) for x in ca)
        vc=defaultdict(list)
        for x in cv: vc[norm(x["cnpj"])].append(x)
        ids={norm(x["CNPJ"]) for x in ca if valid_cnpj(x["CNPJ"])}
        dates={ref(x["Data Rentabilidade Ref"]) for x in ca if br_decimal(x["Cota (R$)"])}
        dates.discard(None)
        data=defaultdict(list);errors={}
        for month in sorted({d.strftime("%Y%m") for d in dates}):
            url=URL.format(month)
            try:
                print("Consultando CVM",month,flush=True)
                resp=s.get(url,timeout=(15,120));resp.raise_for_status()
                rows,_=read_zip(resp.content,ids,max(dates),url)
                for row in rows:
                    if row[2] in dates:data[(row[0],row[2])].append(row)
            except Exception as e: errors[month]=str(e)
    results=[]
    for x in ca:
        cid=norm(x["CNPJ"]);dt=ref(x["Data Rentabilidade Ref"]);q=br_decimal(x["Cota (R$)"])
        matched=vc.get(cid,[])
        v=diff=None
        if not valid_cnpj(cid): status="cnpj_invalido"
        elif cc[cid]>1: status="cnpj_compartilhado_caixa"
        elif not matched: status="fora_coleta_cvm"
        elif len(matched)!=1 or matched[0]["status"]!="candidato": status="candidato_cvm_pendente"
        elif q is None or dt is None: status="sem_cota_caixa_para_comparar"
        elif dt.strftime("%Y%m") in errors: status="falha_download"
        else: status,v,diff=compare(q,data.get((cid,dt),[]))
        results.append({"fundo_caixa":x["Fundo"],"cnpj":cid,"data_comparacao":dt.isoformat() if dt and q else "",
            "cota_caixa":str(q) if q else "", "cota_cvm_mesma_data":str(v) if v is not None else "",
            "diferenca_pct":str(diff) if diff is not None else "", "situacao":status,
            "data_cvm_recente":matched[0]["data_cota"] if len(matched)==1 else "",
            "nome_catalogo_cvm":matched[0]["nome_catalogo"] if len(matched)==1 else ""})
    OUT.mkdir(exist_ok=True)
    with (OUT/"auditoria_mesma_data.csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(results[0]),delimiter=";");w.writeheader();w.writerows(results)
    report={"registros":len(results),"situacoes":dict(Counter(r["situacao"] for r in results)),
        "falhas":errors,"tolerancia_pct":"0.01","homologado":False}
    (OUT/"diagnostico_mesma_data.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
