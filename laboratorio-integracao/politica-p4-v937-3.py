"""V937.3: six previously reviewed P4 funds; exact historical observations only."""
import hashlib,json
from datetime import date
from decimal import Decimal
from pathlib import Path
PATH=Path(__file__).resolve().with_name("autorizacao-p4-v937-3.json")
DIGEST="42f74ad52db59ce5ef40942a814ebe188b378386ff2a2a921e7f0d54992141f7"
def need(ok,msg):
    if not ok:raise ValueError(msg)
need(hashlib.sha256(PATH.read_bytes()).hexdigest()==DIGEST,"Politica P4 alterada")
POLICY=json.loads(PATH.read_bytes())
ROWS=POLICY["registros"]
need(set(ROWS)=={"5902","5563","5567","5397","6160","6530"} and sum(len(r["eventos"]) for r in ROWS.values())==9,"Escopo P4 divergente")
need(all(POLICY[k] is False for k in ("homologado","publicar","aplicar")),"Flags P4 divergentes")
def stable(c):
    return {k:c.get(k) for k in ("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")}
def identity(row,rule):
    if not row or row.get("estado")!="avanco_simulado":return False
    f=row["registro_fonte"]
    return (f.get("cnpj_caixa")==rule["cnpj"] and f.get("nome_caixa")==rule["nome"]
            and stable(f.get("candidato") or {})==rule["identidade"]
            and stable(row.get("identidade_proposta") or {})==rule["identidade"]
            and all(row.get(k) is False and f.get(k) is False for k in ("homologado","publicar","aplicar")))
def effective_old(old,new,run,attempt,source_hash):
    s=old["siico"]
    if s not in ROWS:return old,None
    r=ROWS[s]
    if not new or new.get("siico")!=s or not identity(old,r) or not identity(new,r):return None,None
    if (old.get("data_referencia_financeira") or "")<POLICY["referencia_minima"]:return None,None
    return old,{"politica":"937.3","sha256":DIGEST,"siico":s}
def events_for(s,start,end):
    return [e for e in ROWS[s]["eventos"] if start<=e["base"] and e["fim"]<=end]
def historical_check(old,new,quotes):
    r=ROWS[old["siico"]]
    if not identity(old,r) or not identity(new,r):return "identidade_p4_divergente",[]
    if not quotes:return "serie_p4_ausente",[]
    ds=sorted(quotes); start,end=ds[0].isoformat(),ds[-1].isoformat()
    allowed={(date.fromisoformat(e["base"]),date.fromisoformat(e["fim"])):e for e in r["eventos"]}
    # Every pinned endpoint and Asset anchor in the observed window must match exactly.
    for e in r["eventos"]:
        for k,v in (("base","cota_base"),("fim","cota_fim")):
            d=date.fromisoformat(e[k])
            if ds[0]<=d<=ds[-1] and quotes.get(d)!=Decimal(e[v]):return "evento_p4_cota_divergente",[]
    for d,v in r["ancoras"].items():
        if start<=d<=end and quotes.get(date.fromisoformat(d))!=Decimal(v):return "ancora_p4_divergente",[]
    # New source anchors may not silently substitute the historical values.
    for a in new["registro_fonte"]["asset"]["ancoras"]:
        if a["data"] in r["ancoras"] and Decimal(a["asset"])!=Decimal(r["ancoras"][a["data"]]):return "ancora_p4_origem_divergente",[]
    confirmed=[]
    for a,b in zip(ds,ds[1:]):
        if abs((quotes[b]/quotes[a]-1)*100)>=10:
            e=allowed.get((a,b))
            if e is None:return "salto_historico_revisar",[]
            if quotes[a]!=Decimal(e["cota_base"]) or quotes[b]!=Decimal(e["cota_fim"]):return "evento_p4_cota_divergente",[]
            confirmed.append(e)
    if confirmed!=events_for(old["siico"],start,end):return "evento_p4_ausente",[]
    return None,confirmed
