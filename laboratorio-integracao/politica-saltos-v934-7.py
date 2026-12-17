"""Autorizações individuais de saltos históricos, nunca uma tolerância geral.
Cota CVM deve coincidir exatamente com ambas as cotas Asset arquivadas.
"""
import copy, hashlib, json, re, subprocess
from datetime import date
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
POLICY_SHA="5b1986f28a09730cb0e8c29e9131e19721fdbf505c05da9f0fdbfce4dd015cca"
EXPECTED={'5251', '5390', '5392', '5394', '5396', '5398', '5841', '5978', '6425', '6478', '6591', '6600', '6601', '6602', '6950', '7909', '7932'}
ASSET_COMMIT="42795cdaefb6e254ec088eff9fb9161c29f0f0e4"
ASSET_BLOB="de8e54839d7d3626777c372166a0f10931da1a6d"
STABLE=("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def canonical_hash(row):
    return hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def same_identity(a,b):
    return isinstance(a,dict) and isinstance(b,dict) and all(k in a and k in b and a[k]==b[k] for k in STABLE)
def load_policy():
    raw=(ROOT/"autorizacao-saltos-v934-7.json").read_bytes()
    need(hashlib.sha256(raw).hexdigest()==POLICY_SHA,"Autorizacao V934.7 alterada")
    p=json.loads(raw)
    need(p["versao"]=="934.7" and all(p.get(k) is False for k in ("homologado","publicar","aplicar")),"Flags V934.7")
    need(p["origem"]["commit_asset"]==ASSET_COMMIT and p["origem"]["blob_asset"]==ASSET_BLOB,"Origem Asset")
    rows={r["siico"]:r for r in p["registros"]}
    need(set(rows)==EXPECTED and len(p["registros"])==17,"Escopo V934.7")
    # The original robot capture predates the CVM integration; verify the exact
    # Git blob every execution, not a later rewritten copy of the quoted values.
    asset_raw=subprocess.check_output(["git","show",ASSET_COMMIT+":fundos.json"],cwd=ROOT)
    git_hash=hashlib.sha1(b"blob "+str(len(asset_raw)).encode()+b"\0"+asset_raw).hexdigest()
    need(git_hash==ASSET_BLOB,"Snapshot Asset arquivado divergente")
    asset=json.loads(asset_raw,parse_float=Decimal)
    for s,r in rows.items():
        need(r["decisao"]=="autorizar_somente_salto_historico_exato" and re.fullmatch(r"\d{14}",r["cnpj"]) and r["identidade_anterior"]["cnpj_financeiro"]==r["cnpj"] and same_identity(r["identidade_anterior"],r["identidade_proposta_auditada"]),"Identidade V934.7 "+s)
        matches=[x for x in asset if str(x["co_siico"])==s and x["nu_cnpj"]==r["cnpj"]]
        need(len(matches)==1,"Registro Asset ausente/duplicado "+s)
        x=matches[0];e=r["evento"]
        need(x["no_fundo"]==r["nome"] and x["dt_cota_atual"][:10]==e["fim"]=="2026-10-26" and x["dt_cota_dia_anterior"][:10]==e["base"]=="2026-10-23","Datas/identidade Asset "+s)
        a,b=Decimal(e["cota_base"]),Decimal(e["cota_fim"])
        need(x["vr_cota_dia_anterior"]==a and x["vr_cota_atual"]==b and a>0 and b>0,"Cotas Asset "+s)
        calc=(b/a-1)*100
        need(abs(calc-Decimal(e["retorno_pct"]))<Decimal("0.0000000001") and abs(calc-x["pc_rentabilidade_dia_anterior"])<Decimal("0.0000000001") and abs(calc)>=10,"Retorno Asset "+s)
        if s in ("6425","7909"):need(len(r["documentos_revisados"])==1 and re.fullmatch(r"[a-f0-9]{64}",r["documentos_revisados"][0]["sha256_pdf"]),"Documento "+s)
    return p,rows
POLICY,ROWS=load_policy()
def effective_old(old,new,run,attempt,source_hash):
    s=old["siico"];r=ROWS.get(s)
    if not r:return old,None
    x=old["registro_fonte"]
    if x["cnpj_caixa"]!=r["cnpj"] or x["nome_caixa"]!=r["nome"] or not same_identity(x["candidato"],r["identidade_anterior"]):return None,None
    if old["identidade_proposta"] is not None:
        if old["estado"]!="avanco_simulado" or not same_identity(old["identidade_proposta"],r["identidade_anterior"]):return None,None
        return old,{"sha256_politica":POLICY_SHA,"tipo":"recorrente_salto_confirmado","evento":r["evento"]}
    # First entry is anchored to the exact original row. Newer authenticated
    # source runs are allowed only under strict recollection and identity checks.
    if new is None or canonical_hash(old)!=r["sha256_linha_anterior"] or x["candidato"]!=r["identidade_anterior"] or not same_identity(new.get("identidade_proposta"),r["identidade_proposta_auditada"]):return None,None
    if new["registro_fonte"]["cnpj_caixa"]!=r["cnpj"] or new["registro_fonte"]["nome_caixa"]!=r["nome"]:return None,None
    origin=POLICY["origem"]
    if (run,attempt)==(origin["run_cvm"],origin["tentativa_cvm"]) and (source_hash!=origin["sha256_candidato"] or canonical_hash(new)!=r["sha256_linha_candidata_auditada"]):return None,None
    o=copy.deepcopy(old);o["identidade_proposta"]=copy.deepcopy(r["identidade_anterior"])
    return o,{"sha256_politica":POLICY_SHA,"tipo":"entrada_inicial_salto_confirmado","sha256_linha_anterior":r["sha256_linha_anterior"],"evento":r["evento"]}
def event_for(old,new):
    r=ROWS.get(old["siico"])
    if not r:return None
    if old["siico"]!=new["siico"] or any(x["registro_fonte"]["cnpj_caixa"]!=r["cnpj"] or x["registro_fonte"]["nome_caixa"]!=r["nome"] or not same_identity(x["registro_fonte"]["candidato"],r["identidade_anterior"]) or not same_identity(x["identidade_proposta"],r["identidade_anterior"]) for x in (old,new)):return None
    return r["evento"]
def historical_check(old,new,quotes):
    # Only an exact, consecutive pair of independently collected CVM quotas may
    # authorize the known historical event. Unknown pairs stay blocked.
    event=event_for(old,new)
    days=sorted(quotes);accepted=[]
    if event:
        a,b=date.fromisoformat(event["base"]),date.fromisoformat(event["fim"])
        for d,k in ((a,"cota_base"),(b,"cota_fim")):
            if days[0]<=d<=days[-1] and (d not in quotes or quotes[d]!=Decimal(event[k])):return "cota_salto_confirmado_divergente",[]
    for a,b in zip(days,days[1:]):
        if abs((quotes[b]/quotes[a]-1)*100)<10:continue
        if not event or (str(a),str(b),quotes[a],quotes[b])!=(event["base"],event["fim"],Decimal(event["cota_base"]),Decimal(event["cota_fim"])):return "salto_historico_revisar",[]
        accepted.append(event.copy())
    return None,accepted
