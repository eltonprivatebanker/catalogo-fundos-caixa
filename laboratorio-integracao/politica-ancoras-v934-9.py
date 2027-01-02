"""Reconciliacao nominal de uma ancora. Sem substituir o valor Asset original."""
import copy,csv,hashlib,io,json,re,subprocess,runpy
from datetime import date
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
IDS=runpy.run_path(str(ROOT/"reconciliacao-ids-ancoras-v935-1.py"))
POLICY_SHA="4483fdc07fb8bb0dfdf62718b3f2952f348d22088d1dd97a51f29b5c00dd5c21"
def need(ok,msg):
    if not ok:raise ValueError(msg)
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def read(p):return json.loads(p.read_bytes())
p=ROOT/"autorizacao-ancoras-v934-9.json"
need(hashlib.sha256(p.read_bytes()).hexdigest()==POLICY_SHA,"Politica de ancora alterada")
POLICY=read(p);S="5490";ROWS={S:POLICY};E=POLICY["evidencia"]
need(POLICY["siico"]==S and POLICY["versao"]=="934.9" and all(POLICY[k] is False for k in ("homologado","publicar","aplicar")),"Escopo divergente")
def verify_archive():
    b=subprocess.check_output(["git","show",E["commit"]+":"+E["arquivo"]],cwd=ROOT)
    need(hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==E["blob"],"Blob SIPII divergente")
    rows=[x for x in csv.DictReader(io.StringIO(b.decode("utf-8-sig"))) if x["codfundo"]==S]
    need(len(rows)==1,"SIPII duplicado")
    a=rows[0]
    need(re.sub(r"\D","",a["CNPJ"])=="03737200000110" and a["Data Base Consulta"]==a["Data Rentabilidade Ref"]=="17/11/2026" and a["Fallback Rentabilidade"]==a["Alerta Rentabilidade Defasada"]=="Não" and a["Dias Úteis Fallback"]=="0" and Decimal(a["Cota (R$)"].replace(".","").replace(",","."))==Decimal(E["cvm"]),"SIPII divergente")
def source_ok(run,attempt,source_hash):
    o=POLICY["origem"]
    return (run,attempt)>=(o["run"],o["tentativa"]) and isinstance(source_hash,str) and re.fullmatch(r"[a-f0-9]{64}",source_hash) and ((run,attempt)!=(o["run"],o["tentativa"]) or source_hash==o["sha256_payload"])
# V937.5: the daily raw source can roll its collection window forward.
# The only permitted alternate representation is the already pinned 18/11/2025
# anchor missing from the short window; the full independent collection MUST
# reproduce its value. The original source row is retained without rewriting.
def anchor_variant(anchors):
    if anchors==POLICY["ancoras"]:return "original"
    alt=copy.deepcopy(POLICY["ancoras"])
    need(alt[-1]=={"data":"2025-11-18","asset":"5.04883684","cvm":"5.048836840000","status":"exata"},"Ancora nominal divergente")
    alt[-1]["cvm"]=None;alt[-1]["status"]="sem_cvm_mesma_data"
    return "janela_curta" if anchors==alt else None
def verify_pinned_anchors(new,quotes):
    if new["siico"]!=S:return True
    if not valid(new):return False
    return all(quotes.get(date.fromisoformat(a["data"]))==Decimal(a["cvm"]) for a in POLICY["ancoras"])
def valid(n):
    if not n or n.get("siico")!=S or n.get("reconciliacao_ancora_v934_9")!=E:return False
    z=n["registro_fonte"]
    return (n["estado"]=="avanco_simulado" and z["cnpj_caixa"]=="03737200000110" and z["nome_caixa"]==POLICY["nome"] and z["candidato"]==POLICY["identidade_anterior"] and IDS["compatible_proposal"](n["identidade_proposta"],POLICY["identidade_proposta"]) and anchor_variant(z["asset"]["ancoras"]) is not None and n["data_referencia_financeira"]==n["data_snapshot_origem"]==z["financeiro"]["ultima_cota"]["data"] and z["financeiro"]["ultima_cota"]["cota"]==z["cota_data_comum"] and n["cota_publica_reproduzida"]==POLICY["cota_publica"] and all(x.get(k) is False for k in ("homologado","publicar","aplicar") for x in (n,z)))
def candidate(old,preserved,source,run,attempt,source_hash):
    if old["siico"]!=S:return None
    try:
        if not source_ok(run,attempt,source_hash) or h(preserved)!=POLICY["sha256_preservada"]:return None
        verify_archive()
        raw=read(source/"candidato.json");rec=read(source/"reconciliacao-cadastral-v932-9-2.json")
        zz=[x for x in raw["registros"] if x["codigo_siico"]==S];rr=[x for x in rec["registros"] if x["siico"]==S]
        if len(zz)!=1 or len(rr)!=1:return None
        z=zz[0];r=rr[0];ref=raw["data_referencia"]
        if not all(x.get(k) is False for k in ("homologado","publicar","aplicar") for x in (raw,rec,r,z)):return None
        variant=anchor_variant(z["asset"]["ancoras"])
        if variant is None or (variant=="janela_curta" and old["identidade_proposta"] is None):return None
        if r["status"]!="revisao_financeira" or not r["evidencia_revalidada"] or r["ancoras_exatas_distintas"]!=(3 if variant=="janela_curta" else 4) or r["ancoras_divergentes"]!=1 or r["data_cota"]!=ref or r["identidade_anterior"]!=POLICY["identidade_anterior"] or not IDS["compatible_proposal"](r["identidade_proposta"],POLICY["identidade_proposta"]):return None
        # Entrada inicial continua vinculada aos hashes e IDs autorizados.
        # Recorrencia: so renumerar IDs se o cadastro CVM atual comprovar a identidade.
        if r["identidade_proposta"]!=POLICY["identidade_proposta"]:
            if old["identidade_proposta"] is None or not IDS["confirmed_registration"](source,rec,r,POLICY["identidade_proposta"]):return None
        n={**preserved,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"cota_publica_reproduzida":POLICY["cota_publica"],"identidade_proposta":r["identidade_proposta"],"registro_fonte":z,"reconciliacao_ancora_v934_9":E}
        if not valid(n):return None
        if old["identidade_proposta"] is None and (h(r)!=POLICY["sha256_reconciliacao"] or h(n)!=POLICY["sha256_candidata"]):return None
        return n
    except (KeyError,ValueError,TypeError,OSError,subprocess.SubprocessError):return None
def effective_old(old,new,run,attempt,source_hash):
    if old["siico"]!=S:return old,None
    if not source_ok(run,attempt,source_hash) or not valid(new):return None,None
    try:verify_archive()
    except (ValueError,OSError,subprocess.SubprocessError):return None,None
    if old["identidade_proposta"] is None:
        if h(old)!=POLICY["sha256_anterior"] or h(new)!=POLICY["sha256_candidata"]:return None,None
        effective=copy.deepcopy(old);effective["identidade_proposta"]=POLICY["identidade_anterior"]
        kind="entrada_inicial_ancora"
    else:
        if not valid(old):return None,None
        effective=old;kind="recorrente_ancora"
    return effective,{"sha256_politica":POLICY_SHA,"tipo":kind,"sha256_linha_anterior":h(old),"sha256_linha_candidata":h(new),"evidencia":E}
def anchor_allowed(old,new,anchor,quotes):
    if old["siico"]!=S or not valid(new):return False
    if anchor!={"data":"2026-11-17","asset":"5.47629376","cvm":"5.482306520000","status":"divergente"}:return False
    return quotes.get(date.fromisoformat(anchor["data"]))==Decimal(E["cvm"])
