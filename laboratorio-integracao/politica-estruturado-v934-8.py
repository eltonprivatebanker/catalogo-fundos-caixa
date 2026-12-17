"""Escopo nominal autorizado. Entrada inicial restrita à linha e ao artefato auditados."""
import copy, hashlib, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parent
POLICY_SHA="1a37fe902b6ecfff50e894008d1abc77eb8f2a25ee6b233e853d7b5028728dd9"
EXPECTED={"6608"}
STABLE=("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")
def need(x,msg):
    if not x:raise ValueError(msg)
def canonical_hash(row):
    return hashlib.sha256(json.dumps(row,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def same_identity(a,b):
    return isinstance(a,dict) and isinstance(b,dict) and all(k in a and k in b and a[k]==b[k] for k in STABLE)
def load_policy():
    raw=(ROOT/"autorizacao-estruturado-v934-8.json").read_bytes()
    need(hashlib.sha256(raw).hexdigest()==POLICY_SHA,"Autorizacao P2 alterada")
    p=json.loads(raw)
    need(p["versao"]=="934.8" and all(p.get(k) is False for k in ("homologado","publicar","aplicar")),"Flags P2 alteradas")
    rows={r["siico"]:r for r in p["registros"]}
    need(set(rows)==EXPECTED and len(rows)==len(p["registros"])==1,"Escopo P2 divergente")
    for s,r in rows.items():
        need(re.fullmatch(r"\d{14}",r["cnpj"]) and r["identidade_anterior"]["cnpj_financeiro"]==r["cnpj"] and same_identity(r["identidade_anterior"],r["identidade_proposta_auditada"]),"Identidade autorizada invalida "+s)
        need(r["serie_independente"]=="ok" and r["decisao"]=="autorizar_validacao_financeira_recorrente" and len(r["documentos"])==2 and r["cadastro_comercial"]=="Fechado para captacao; carencia preservada","Evidencias P2 ausentes "+s)
        need(all(re.fullmatch(r"[a-f0-9]{64}",d["sha256_pdf"]) and d["parecer"] for d in r["documentos"]),"Parecer documental ausente "+s)
    return p,rows
POLICY,ROWS=load_policy()
def effective_old(old,new,run,attempt,source_hash):
    """Only a first P2 entry may reconstruct the null proposed ID, in memory.
    The exact old and candidate rows and authenticated source were reviewed.
    Subsequent dates use the original recurrent reconciliation, without this exception.
    Returns (effective row, proof) or (None,None); caller must preserve actual old row.
    """
    s=old["siico"]; r=ROWS.get(s)
    if not r:return old,None
    x=old["registro_fonte"]
    if x["cnpj_caixa"]!=r["cnpj"] or x["nome_caixa"]!=r["nome"] or not same_identity(x["candidato"],r["identidade_anterior"]):return None,None
    if old["identidade_proposta"] is not None:
        if old["estado"]!="avanco_simulado" or not same_identity(old["identidade_proposta"],r["identidade_anterior"]):return None,None
        return old,{"sha256_politica":POLICY_SHA,"tipo":"recorrente_estruturado"}
    o=POLICY["origem"]
    if new is None or new["registro_fonte"]["cnpj_caixa"]!=r["cnpj"] or new["registro_fonte"]["nome_caixa"]!=r["nome"]:return None,None
    if (run,attempt)<(o["run_cvm"],o["tentativa"]) or ((run,attempt)==(o["run_cvm"],o["tentativa"]) and source_hash!=o["sha256_payload_candidato"]) or not isinstance(source_hash,str) or not re.fullmatch(r"[a-f0-9]{64}",source_hash):return None,None
    # Later authenticated source is accepted only if the complete candidate row is byte-equivalent canonically to the reviewed row.
    if (new is None or canonical_hash(old)!=r["sha256_linha_anterior"] or canonical_hash(new)!=r["sha256_linha_candidata"] or
        x["candidato"]!=r["identidade_anterior"] or new["identidade_proposta"]!=r["identidade_proposta_auditada"]):return None,None
    effective=copy.deepcopy(old)
    effective["identidade_proposta"]=copy.deepcopy(r["identidade_anterior"])
    return effective,{"sha256_politica":POLICY_SHA,"tipo":"entrada_inicial_estruturado","sha256_linha_anterior":r["sha256_linha_anterior"],"sha256_linha_candidata":r["sha256_linha_candidata"]}

