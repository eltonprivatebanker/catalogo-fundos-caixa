"""Exact, one-time historical CVM corrections, never a general tolerance."""
import copy,hashlib,json
from pathlib import Path
from datetime import date
from decimal import Decimal,ROUND_HALF_UP
DIGEST="8863d7d4c5add589e0d586bdcf1a8e3c90464852ed9cd15b32d1346de3d122c8"
def need(ok,msg):
    if not ok:raise ValueError(msg)
raw=Path(__file__).resolve().with_name("autorizacao-revisao-v937-6.json").read_bytes()
need(hashlib.sha256(raw).hexdigest()==DIGEST,"Politica de revisao alterada")
POLICY=json.loads(raw);ROWS=POLICY["registros"]
need(set(ROWS)=={"7877","8503"} and all(POLICY[k] is False for k in ("homologado","publicar","aplicar")),"Escopo revisao divergente")
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def stable(c):return {k:c.get(k) for k in ("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")}
def identity(row,r):
    if not row or row.get("estado")!="avanco_simulado":return False
    f=row["registro_fonte"]
    return (f["cnpj_caixa"]==r["cnpj"] and f["nome_caixa"]==r["nome"] and stable(f["candidato"])==stable(row["identidade_proposta"] or {})==r["identidade"] and all(x.get(k) is False for x in (row,f) for k in ("homologado","publicar","aplicar")))
for s,r in ROWS.items():
    need(r["cota_original"]!=r["cota_revisada"]==r["cotas_recoletadas"][r["referencia_anterior"]],"Cota revisada divergente")
    need(all(Decimal(r["cotas_recoletadas"][d]).quantize(Decimal(".000001"),rounding=ROUND_HALF_UP)==Decimal(v) for d,v in r["anbima"]["cotas"].items()),"Corroboracao ANBIMA divergente")
def effective_old(old,new,run,attempt,source_hash):
    s=old["siico"];r=ROWS.get(s)
    if not r:return old,None
    ref=old["data_referencia_financeira"]
    # Older historical chains and later normal cycles retain ordinary checks.
    if ref!=r["referencia_anterior"]:return old,None
    if not identity(old,r) or not identity(new,r) or new.get("siico")!=s or h(old)!=r["sha256_linha_original"] or new.get("data_referencia_financeira","")<"2026-12-30":return None,None
    if old["registro_fonte"]["cota_data_comum"]!=r["cota_original"]:return None,None
    o=copy.deepcopy(old);f=o["registro_fonte"]
    f["cota_data_comum"]=r["cota_revisada"]
    f["rentabilidades"]=copy.deepcopy(r["periodos_revisados"])
    # Effective data are only a comparison baseline, never a published old row.
    return o,{"politica":"937.6","sha256_politica":DIGEST,"siico":s,"sha256_linha_original":h(old),"sha256_base_revisada":h(o),"data_revisada":ref,"cota_original":r["cota_original"],"cota_revisada":r["cota_revisada"]}
def verify_evidence(old,new,quotes):
    r=ROWS.get(old["siico"])
    if not r or old["data_referencia_financeira"]!=r["referencia_anterior"]:return True
    if old["registro_fonte"]["cota_data_comum"]!=r["cota_revisada"]:return False
    return all(quotes.get(date.fromisoformat(d))==Decimal(v) for d,v in r["cotas_recoletadas"].items())
