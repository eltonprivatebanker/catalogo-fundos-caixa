"""Check real CVM/BCB availability before requesting another full collection."""
import json,runpy,hashlib
from pathlib import Path
from datetime import datetime,date,timedelta
from zoneinfo import ZoneInfo
from decimal import Decimal
from collections import defaultdict,Counter
ROOT=Path(__file__).resolve().parent
R=runpy.run_path(str(ROOT/"reconstruir-financeiro-v933-2.py"))
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
ptr=json.loads((ROOT/"previa-seletiva-v933-4/atual.json").read_text())
data=C["checked_pointer"](ptr)
audit=json.loads((ROOT/"auditoria-p3-v933-3-4.json").read_text())
allowed={r["siico"] for r in audit["registros"] if r["estado_financeiro"]=="evidencias_financeiras_conferidas"}
targets={ (r["registro_fonte"]["candidato"]["cnpj_financeiro"],r["registro_fonte"]["candidato"].get("id_subclasse") or ""):r["data_referencia_financeira"] for r in data["registros"] if r["siico"] in allowed}
assert len(targets)==len(allowed)==136
today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
latest=max(date.fromisoformat(d) for d in targets.values())
# Check at most the latest week and any funds with a newer candidate, not the full history.
start=max(latest+timedelta(days=1),today-timedelta(days=7))
report={"ultima_referencia":str(latest),"data_consulta":str(today),"lote":136,"datas":{},"solicitar_coleta":False}
# Independent probes: CVM still checked when BCB is down, and vice versa.
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from rede_financeira_resiliente import status
report["ultima_validacao_bem_sucedida"]=ptr["validado_em"]
report["fontes"]={}
def failure(e):
    return {"estado":"indisponivel",**status(e),"mensagem":str(e)[:250]}
def bcb():
    try:
        # Include an earlier known trading day; avoids treating an empty weekend window as an outage.
        rates,meta=R["official_cdi"](min(start,latest-timedelta(days=7)),today)
        return rates,{"estado":"consultado","ultima_data":str(max(rates)),"sha256":meta["sha256"]}
    except Exception as e:return {},failure(e)
def cvm():
    obs=defaultdict(lambda:defaultdict(list))
    cnpjs={k[0] for k in targets}
    try:
        for m in R["months"](start,today):
            z,_=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+m+".zip")
            with z:
                for member in z.namelist():
                    if not member.lower().endswith(".csv"):continue
                    for row in R["rows"](z,member):
                        c=R["digits"](R["value"](row,"cnpj_fundo_classe","cnpj_fundo"))
                        if c not in cnpjs:continue
                        key=(c,R["value"](row,"id_subclasse") or "")
                        if key not in targets:continue
                        d=date.fromisoformat(R["value"](row,"dt_comptc"))
                        if start<=d<=today:obs[d][key].append(R["decimal"](R["value"](row,"vl_quota")))
        return obs,{"estado":"consultado","ultima_data_nova":str(max(obs)) if obs else None}
    except Exception as e:return {},failure(e)
if start<=today:
    with ThreadPoolExecutor(max_workers=2) as pool:
        a=pool.submit(bcb);b=pool.submit(cvm)
        rates,bc=a.result();obs,cv=b.result()
    report["fontes"]={"BCB":bc,"CVM":cv}
    for d in sorted({d for d in rates if start<=d<=today}|set(obs)):
        n=sum(len(v)==1 and v[0] is not None and v[0]>0 for v in obs.get(d,{}).values())
        report["datas"][str(d)]={"cdi_disponivel":d in rates,"cotas_validas_lote":n}
    both=bc["estado"]==cv["estado"]=="consultado"
    report["solicitar_coleta"]=both and any(v["cdi_disponivel"] and v["cotas_validas_lote"]>0 for v in report["datas"].values())
    report["estado"]="nova_referencia_candidata" if report["solicitar_coleta"] else "sem_nova_referencia_comum" if both else "fonte_indisponivel"
else:report["estado"]="sem_janela_nova"
Path("/tmp/disponibilidade-v934.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(report,ensure_ascii=False),flush=True)
