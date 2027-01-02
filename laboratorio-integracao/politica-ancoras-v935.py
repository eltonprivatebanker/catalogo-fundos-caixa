"""Reconciliacao nominal de uma ancora. Sem substituir o valor Asset original."""
import copy,csv,hashlib,io,json,re,subprocess,runpy
from datetime import date
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
IDS=runpy.run_path(str(ROOT/"reconciliacao-ids-ancoras-v935-1.py"))
POLICY_SHA="513282ec28cf72bf3f419b8fc81fafef9333f9faa23b42fb0fb2d540a22d4d50"
def need(ok,msg):
    if not ok:raise ValueError(msg)
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def read(p):return json.loads(p.read_bytes())
p=ROOT/"autorizacao-ancoras-v935.json"
need(hashlib.sha256(p.read_bytes()).hexdigest()==POLICY_SHA,"Politica de ancora alterada")
POLICY=read(p);S="7877";ROWS={S:POLICY};E=POLICY["evidencia"]
need(POLICY["siico"]==S and POLICY["versao"]=="935.0" and all(POLICY[k] is False for k in ("homologado","publicar","aplicar")),"Escopo divergente")
def verify_archive():
    # Transcricao nominal das quatro cotas observadas na consulta publica.
    # Sem coleta automatizada da ANBIMA. A politica imutavel vincula fonte e valores.
    need(E["cnpj"]=="51408738000123" and E["codigo_anbima"]=="C0000713783" and E["url"]=="https://data.anbima.com.br/fundos/C0000713783/dados-periodicos" and E["cotas_anbima"]=={"2026-11-16":"1.296628","2026-11-17":"1.295924","2026-12-08":"1.303721","2026-12-14":"1.308746"} and E["homologado"] is False,"Evidencia ANBIMA alterada")
def source_ok(run,attempt,source_hash):
    o=POLICY["origem"]
    return (run,attempt)>=(o["run"],o["tentativa"]) and isinstance(source_hash,str) and re.fullmatch(r"[a-f0-9]{64}",source_hash) and ((run,attempt)!=(o["run"],o["tentativa"]) or source_hash==o["sha256_payload"])
# V937.6: recover the exact pinned 18/11/2025 anchor from full collection.
def anchor_variant(anchors):
    if anchors==POLICY["ancoras"]:return "original"
    alt=copy.deepcopy(POLICY["ancoras"])
    need(alt[-1]=={"data":"2025-11-18","asset":"1.204809","cvm":"1.204809000000","status":"exata"},"Ancora nominal divergente")
    alt[-1]["cvm"]=None;alt[-1]["status"]="sem_cvm_mesma_data"
    return "janela_curta" if anchors==alt else None
def verify_pinned_anchors(new,quotes):
    if new["siico"]!=S:return True
    return valid(new) and all(quotes.get(date.fromisoformat(a["data"]))==Decimal(a["cvm"]) for a in POLICY["ancoras"])
def valid(n):
    if not n or n.get("siico")!=S or n.get("reconciliacao_ancora_v935")!=E:return False
    z=n["registro_fonte"]
    return (n["estado"]=="avanco_simulado" and z["cnpj_caixa"]=="51408738000123" and z["status"]=="candidato_alias_explicito" and z["evidencias"]["alias_sha256"]==POLICY["alias_sha256"] and z["nome_caixa"]==POLICY["nome"] and z["candidato"]==POLICY["identidade_anterior"] and IDS["compatible_proposal"](n["identidade_proposta"],POLICY["identidade_proposta"]) and anchor_variant(z["asset"]["ancoras"]) is not None and n["data_referencia_financeira"]==n["data_snapshot_origem"]==z["financeiro"]["ultima_cota"]["data"] and z["financeiro"]["ultima_cota"]["cota"]==z["cota_data_comum"] and n["cota_publica_reproduzida"]==POLICY["cota_publica"] and all(x.get(k) is False for k in ("homologado","publicar","aplicar") for x in (n,z)))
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
        if not r["alias_original_reproduzido"] or r["status"]!="revisao_financeira" or not r["evidencia_revalidada"] or r["ancoras_exatas_distintas"]!=(3 if variant=="janela_curta" else 4) or r["ancoras_divergentes"]!=1 or r["data_cota"]!=ref or r["identidade_anterior"]!=POLICY["identidade_anterior"] or not IDS["compatible_proposal"](r["identidade_proposta"],POLICY["identidade_proposta"]):return None
        # Entrada inicial continua vinculada aos hashes e IDs autorizados.
        # Recorrencia: so renumerar IDs se o cadastro CVM atual comprovar a identidade.
        if r["identidade_proposta"]!=POLICY["identidade_proposta"]:
            if old["identidade_proposta"] is None or not IDS["confirmed_registration"](source,rec,r,POLICY["identidade_proposta"]):return None
        n={**preserved,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"cota_publica_reproduzida":POLICY["cota_publica"],"identidade_proposta":r["identidade_proposta"],"registro_fonte":z,"reconciliacao_ancora_v935":E}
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
    if anchor!={"data":"2026-11-17","asset":"1.296548","cvm":"1.295924000000","status":"divergente"}:return False
    return all(quotes.get(date.fromisoformat(d))==Decimal(v) for d,v in E["cotas_anbima"].items())
