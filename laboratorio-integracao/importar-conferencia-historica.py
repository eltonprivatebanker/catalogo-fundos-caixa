"""Importa o snapshot legado de 08/12 sem recalcular valores ou inventar evidencias."""
import json, runpy, re
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
M=runpy.run_path(str(ROOT/"laboratorio-integracao/gerar-conferencia-cvm.py"))
src=ROOT/"conferencia-cvm-20261208.json"
raw=src.read_bytes()
expected="5caf4a29042b0ef9ae8ef022feb3e5da4143e82ee0ac389d8e5b528a22f42413"
M["require"](M["sha"](raw)==expected,"Fonte historica divergente")
j=json.loads(raw)
M["require"](j["homologado"] is False and j["referencia"]=="2026-12-08" and j["anterior"]=="2026-12-07" and j["total"]==210 and j["cotas"]==204,"Snapshot legado incompativel")
indexed=M["indexed"](j["rows"],"siico")
rows=[]
for code,r in indexed.items():
    M["require"](re.fullmatch(r"\d{14}",r["cnpj"]) and (r["cnpj_cvm"] is None or re.fullmatch(r"\d{14}",r["cnpj_cvm"])) and len(r["retornos"])==len(r["anteriores"])==4 and isinstance(r["ressalva"],bool),"Registro historico invalido")
    quota=M["decimal"](r["nova"],True); prior=M["decimal"](r["anterior"],True)
    returns={p:M["decimal"](v) for p,v in zip(M["PERIODS"],r["retornos"])}
    prev_returns={p:M["decimal"](v) for p,v in zip(M["PERIODS"],r["anteriores"])}
    M["require"](quota is not None or all(v is None for v in returns.values()),"Retorno sem cota historica")
    triage="sem_cota_historica" if quota is None else "ressalva_historica" if r["ressalva"] else "vinculo_candidato_historico"
    rows.append({"siico":code,"nome":r["nome"],"cnpj":r["cnpj"],"cnpj_cvm":r["cnpj_cvm"],
        "data":j["referencia"] if quota is not None else None,"cota":quota,"retornos":returns,
        "data_anterior":j["anterior"] if prior is not None else None,"cota_anterior":prior,"retornos_anteriores":prev_returns,
        "triagem":triage,"reconciliacao":"nao_avaliada_na_fonte_historica",
        "motivos":["ressalva_historica_ou_ancora_ausente"] if r["ressalva"] and quota else [],
        "prioridade_fila":"nao_avaliada_na_fonte_historica","pendencias_fila":[],"ancoras_divergentes":None})
from collections import Counter
snap={"versao":1,"modo":"conferencia_historica","homologado":False,"publicar":False,"aplicar":False,
    "run_id":48574467796,"tentativa":1,"referencia":j["referencia"],"referencia_anterior":j["anterior"],
    "gerado_em":j["gerado_em"],"total":j["total"],"cotas":j["cotas"],"rows":rows,
    "sha256_snapshot_legado":expected,"estados":dict(Counter(r["triagem"] for r in rows))}
M["require"](sum(r["cota"] is not None for r in rows)==204 and sum(r["triagem"]=="ressalva_historica" for r in rows)==25,"Cobertura historica divergente")
M["publish"](ROOT/"conferencia-cvm-dados",snap)
