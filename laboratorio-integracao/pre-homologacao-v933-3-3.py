"""V933.3.3: cross-check a pinned daily run against the audited queue.
No publication, no commercial approval, no mutation of any financial source.
"""
import argparse
import hashlib
import json
from collections import Counter
from decimal import Decimal, InvalidOperation
from pathlib import Path

FLAGS = dict(homologado=False, publicar=False, aplicar=False)
RUN = 48952947120
REF = "2026-12-10"
QUEUE_REF = "2026-12-09"
PERIODS = ("dia", "mes", "ano", "12m")
EXPECTED = {"candidato.json": "50cf529405c20fe82a49f8a16edde1fb00868d16559797589779bf75936285e6",
            "reconciliacao-cadastral-v932-9-2.json": "33ec5b55a8462637d754c2db08ec36fc67c55c21d8013f2892b2b7dd50af2551"}

def need(ok, message):
    if not ok:
        raise ValueError(message)

def load(path):
    raw = path.read_bytes()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()

def index(rows, key):
    result = {str(x[key]): x for x in rows}
    need(len(result) == len(rows) == 210, "Inventario invalido: " + key)
    return result

def experimental(rows):
    need(all(all(x.get(k) is False for k in FLAGS) for x in rows), "Autorizacao indevida")

def identity(obj):
    if not obj:
        return None
    return (obj.get("cnpj_financeiro"), obj.get("id_subclasse") or "")

def positive(x):
    try:
        d = Decimal(str(x))
        return d.is_finite() and d > 0
    except InvalidOperation:
        return False

def assess(q, c, r, v):
    reasons = []
    key = tuple(q["identidade"]) if q["identidade"] else None
    proposal = r.get("identidade_proposta")
    if not key or key != identity(proposal) or key != identity(c.get("candidato")):
        reasons.append("identidade_nao_reconciliada")
    if q["cnpj"] != c["cnpj_caixa"] or q["cnpj"] != r["cnpj"]:
        reasons.append("cnpj_comercial_divergente")
    if (r["status"] not in ("candidato_reconciliacao_ids","candidato_reconciliacao_alias")
        or r.get("evidencia_revalidada") is not True or r.get("ancoras_exatas_distintas",0)<2
        or r.get("ancoras_divergentes") != 0 or v.get("identidade_proposta") != proposal
        or v.get("grupo_ancoras") != r.get("ancoras_exatas_distintas")):
        reasons.append("evidencia_cadastral_ou_ancoras_pendentes")
    reproduced = v.get("estado") == "reproduzido_experimental" and not v.get("motivos")
    if not reproduced:
        reasons.append("reproducao_financeira_pendente")
    cot = c.get("cota_data_comum")
    actual = v.get("cota_recalculada")
    if not positive(cot) or not positive(actual) or Decimal(str(cot)) != Decimal(str(actual)):
        reasons.append("cota_nao_reproduzida")
    fin = c.get("financeiro") or {}
    if fin.get("status") != "cotas_localizadas_experimental" or fin.get("datas_conflitantes") != []:
        reasons.append("serie_nao_conferida")
    rr = c.get("rentabilidades") or {}
    if set(rr) != set(PERIODS) or v.get("rentabilidades") != rr:
        reasons.append("rentabilidades_nao_reproduzidas")
    available = []
    for p in PERIODS:
        x = rr.get(p) or {}
        if x.get("status") == "calculado_preliminar" and x.get("fim") == REF:
            available.append(p)
    if not {"dia","mes"}.issubset(available) or not set(q["periodos_disponiveis"]).issubset(available):
        reasons.append("periodo_ausente_ou_regressao")
    daily = rr.get("dia") or {}
    try:
        d = Decimal(str(daily.get("retorno_pct")))
        if not d.is_finite() or abs(d) >= 10:
            reasons.append("variacao_diaria_atipica")
    except InvalidOperation:
        reasons.append("variacao_diaria_indisponivel")
    if daily.get("base") != QUEUE_REF:
        reasons.append("intervalo_novo_nao_conferido")
    technical = not reasons
    regular = q["prioridade"] == "P3_revisao_regular"
    residual = list(q["pendencias"])
    residual += ["documentos_e_eventos_ate_10_12_nao_reauditados",
                 "calendario_DI_nova_janela_nao_reconciliado",
                 "regressao_interface_rollback_e_aprovacao_final"]
    return {"siico":q["siico"],"nome":q["nome"],"cnpj":q["cnpj"],
            "prioridade_fila_09_12":q["prioridade"],"data_fila_anterior":QUEUE_REF,
            "data_candidata":REF if positive(cot) else None,
            "reproduzido_experimental":reproduced,"status_tecnico":"pre_validado" if technical else "revisar",
            "triagem":"P3_candidato_pre_validado" if technical and regular else "revisao_residual",
            "identidade_proposta_apenas_evidencia":proposal,"ancoras_exatas":r.get("ancoras_exatas_distintas"),
            "periodos_reproduzidos":available if reproduced and v.get("rentabilidades")==rr else [],
            "periodos_indisponiveis":[p for p in PERIODS if p not in available],
            "motivos_tecnicos":reasons,"pendencias_preservadas":residual,
            "quantidade_documentos_fila_anterior":len(q["documentos"]),**FLAGS}

def build(root, queue_path):
    queue, queue_hash = load(queue_path)
    c, ch = load(root/"candidato.json")
    r, rh = load(root/"reconciliacao-cadastral-v932-9-2.json")
    v, vh = load(root/"validacao-financeira-v932-9-3.json")
    need(ch == EXPECTED["candidato.json"] and rh == EXPECTED["reconciliacao-cadastral-v932-9-2.json"], "Artefato nao corresponde a execucao 20")
    need(v["sha256_candidato"] == ch and v["sha256_reconciliacao"] == rh, "Cadeia de hashes invalida")
    for n,h in r["sha256_entradas"].items():
        need(Path(n).name == n and load(root/n)[1] == h, "Entrada divergente: "+n)
    need(queue["versao"]=="933.3.1" and queue["origem"]["run_id"]==48929195672 and not queue["gate"]["liberar"], "Fila anterior inesperada")
    need(queue["calendario"]["status"]=="conciliado_na_janela" and queue["calendario"]["observadas"]==274, "Calendario anterior inesperado")
    need(r["versao"]=="932.9.2" and v["versao"]=="932.9.3", "Versao de evidencia inesperada")
    need(c["data_referencia"]==r["data_referencia"]==v["data_referencia"]==REF, "Data de referencia divergente")
    need(c["sha256_asset"]==r["sha256_asset"], "Base comercial divergente")
    qi,ci,ri,vi=index(queue["fila"],"siico"),index(c["registros"],"codigo_siico"),index(r["registros"],"siico"),index(v["registros"],"siico")
    need(qi.keys()==ci.keys()==ri.keys()==vi.keys(), "Universo divergente")
    for obj,rows in ((queue,qi),(c,ci),(r,ri),(v,vi)):
        experimental([obj,*rows.values()])
    need(sum(positive(x.get("cota_data_comum")) for x in ci.values())==204, "Cobertura inesperada")
    need(sum(x["estado"]=="reproduzido_experimental" for x in vi.values())==179, "Reproducao inesperada")
    need(Counter(x["prioridade"] for x in qi.values())=={"P0_sem_serie":6,"P1_excecao_financeira":56,"P2_documento_prioritario":12,"P3_revisao_regular":136}, "Fila inesperada")
    rows=[assess(qi[s],ci[s],ri[s],vi[s]) for s in qi]
    # Regressions: a tampered quote, a changed identity and a new jump must block.
    eligible=[s for s in qi if assess(qi[s],ci[s],ri[s],vi[s])["status_tecnico"]=="pre_validado"]
    need(bool(eligible),"Nenhuma pre-validacao tecnica obtida; investigar")
    s=eligible[0]
    from copy import deepcopy
    bad=deepcopy(vi[s]);bad["cota_recalculada"]="0"
    need(assess(qi[s],ci[s],ri[s],bad)["status_tecnico"]=="revisar","Teste cota falhou")
    bad=deepcopy(ri[s]);bad["identidade_proposta"]=None
    need(assess(qi[s],ci[s],bad,vi[s])["status_tecnico"]=="revisar","Teste identidade falhou")
    bad=deepcopy(ci[s]);bad["rentabilidades"]["dia"]["retorno_pct"]="10"
    need("variacao_diaria_atipica" in assess(qi[s],bad,ri[s],vi[s])["motivos_tecnicos"],"Teste salto falhou")
    experimental(rows)
    return {"versao":"933.3.3","modo":"pre_homologacao_tecnica_sem_publicacao",
            "origem":{"run_id":RUN,"data_candidata":REF,"data_fila":QUEUE_REF,"sha256_fila":queue_hash,
                      "sha256_candidato":ch,"sha256_reconciliacao":rh,"sha256_validacao":vh},
            "resumo":{"total":210,"cotas_candidatas":204,"reproduzidos_experimentais":179,
                      "cruzamento_prioridade_reproducao":{p:sum(x["prioridade_fila_09_12"]==p and x["reproduzido_experimental"] for x in rows) for p in queue["resumo"]["fila"]},
                      "estados_tecnicos":dict(Counter(x["status_tecnico"] for x in rows)),
                      "triagem":dict(Counter(x["triagem"] for x in rows)),
                      "motivos_tecnicos":dict(Counter(m for x in rows for m in x["motivos_tecnicos"])),
                      "homologados":0},
            "gate":{"liberar":False,"motivos":["Fila documental e calendario anteriores a nova referencia",
                        "Continuidade integral e vinculo comercial nao homologados",
                        "Revisao residual, regressao, rollback e aprovacao final pendentes"]},
            "fila":rows,**FLAGS}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("root",type=Path)
    p.add_argument("queue",type=Path)
    p.add_argument("output",type=Path)
    a=p.parse_args()
    report=build(a.root,a.queue)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report["resumo"],ensure_ascii=False))
