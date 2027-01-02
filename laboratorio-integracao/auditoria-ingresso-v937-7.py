"""Diagnostico de ingresso: jamais grava ponteiro, base ou dados publicos."""
import json, runpy, subprocess, hashlib
from pathlib import Path
from decimal import Decimal
from datetime import date
from collections import Counter
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
R=C["R"]; iso=date.fromisoformat
ASSET="3fe27e4347161b1c489333b540b1596834f27405"
raw=subprocess.check_output(["git","show",ASSET+":fundos.json"])
asset=json.loads(raw,parse_float=Decimal)
ids={"5053":"03737227000102","7938":"60138811000185"}
targets=[]
for s,c in ids.items():
    targets.append(({"registro_fonte":{"rentabilidades":{}}},{"siico":s,"data_referencia_financeira":"2026-12-30","registro_fonte":{"candidato":{"cnpj_financeiro":c,"id_subclasse":None},"rentabilidades":{}}}))
# BCB returned HTTP 403 in the first run. Do not substitute CDI or force access.
# Continue only the independent CVM audit; no CDI-dependent values are produced.
from collections import defaultdict
obs=defaultdict(lambda:defaultdict(list))
sources=[]
start=iso("2025-11-04"); end=iso("2026-12-30")
for month in R["months"](start,end):
    z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip"); sources.append(meta)
    with z:
        for member in z.namelist():
            if not member.lower().endswith(".csv"):continue
            for row in R["rows"](z,member):
                cn=R["digits"](R["value"](row,"cnpj_fundo_classe","cnpj_fundo"))
                sid=next((s for s,c in ids.items() if cn==c),None)
                if sid is None or R["value"](row,"id_subclasse"):continue
                dt=iso(R["value"](row,"dt_comptc"))
                if start<=dt<=end:
                    obs[sid][dt].append(R["decimal"](R["value"](row,"vl_quota")))
    print("CVM",month,flush=True)
evidence={"fontes_cvm":sources,"inicio":str(start),"fim":str(end),"fonte_cdi":{"status":"indisponivel_HTTP_403_run_53307490228"}}

out=[]
for s,c in ids.items():
    matches=[r for r in asset if str(r.get("co_siico"))==s and str(r.get("nu_cnpj"))==c]
    assert len(matches)==1 and sum(str(r.get("nu_cnpj"))==c for r in asset)==1
    a=matches[0]
    q=obs[s]; invalid=[str(d) for d,v in q.items() if len(v)!=1 or v[0] is None or v[0]<=0]
    if invalid: raise ValueError("Cotas conflitantes "+s+str(invalid))
    q={d:v[0] for d,v in q.items()}
    end=iso("2026-12-30")
    anchors=[]
    for k in ("atual","dia_anterior","mes_anterior","ano_anterior","12m_anterior"):
        d=iso(a["dt_cota_"+k][:10]); expected=Decimal(str(a["vr_cota_"+k])); actual=q.get(d)
        anchors.append({"data":str(d),"asset":str(expected),"cvm":str(actual),"exata":expected==actual})
    gaps=None
    extras=None
    ordered=sorted(q); jumps=[{"base":str(d),"fim":str(e),"retorno":str((q[e]/q[d]-1)*100)} for d,e in zip(ordered,ordered[1:]) if abs(q[e]/q[d]-1)>Decimal("0.10")]
    computed={p:{"status":"nao_calculado_sem_validacao_cdi"} for p in ("dia","mes","ano","12m")}
    rec={"siico":s,"cnpj":c,"nome_comercial":a["no_fundo"],"razao_social":a["no_razao_social"],"ultima_cota":str(q[end]),"data":str(end),"ancoras":anchors,"lacunas":gaps,"extras":extras,"saltos_maiores_10_pct":jumps,"dias":len(q),"rentabilidades_previa":computed,"homologado":False,"aplicar":False,"publicar":False}
    out.append(rec)
    print(json.dumps(rec,ensure_ascii=False),flush=True)
Path("entrada-v937-7.json").write_text(json.dumps({"asset_commit":ASSET,"asset_sha256":hashlib.sha256(raw).hexdigest(),"evidencias":evidence,"registros":out,"homologado":False,"aplicar":False,"publicar":False},ensure_ascii=False,indent=2),encoding="utf-8")
