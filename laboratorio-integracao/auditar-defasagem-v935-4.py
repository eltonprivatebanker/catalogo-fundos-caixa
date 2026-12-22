"""Auditoria somente leitura das datas de cota e rentabilidade (V935.4).

Uso: python laboratorio-integracao/auditar-defasagem-v935-4.py [--repo RAIZ] [--json]
Não consulta fontes externas, não promove ponteiros e não homologa retornos.
Requer um ciclo seletivo concluído e os respectivos artefatos de conferência.
"""
import argparse
from collections import Counter
from datetime import date
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re

FLAGS = ("homologado", "publicar", "aplicar")

def require(condition, message):
    if not condition:
        raise ValueError(message)

def read(path, digest=None):
    raw = path.read_bytes()
    if digest is not None:
        require(hashlib.sha256(raw).hexdigest() == digest, f"Hash divergente: {path.name}")
    return json.loads(raw)

def locked(doc):
    require(all(doc.get(k) is False for k in FLAGS), "Flags experimentais divergentes")

def index(rows):
    out = {r["siico"]: r for r in rows}
    require(len(out) == len(rows), "SIICO duplicado")
    return out

def dt(value):
    return date.fromisoformat(value)

def audit(root):
    lab = root / "laboratorio-integracao"
    cvm = root / "conferencia-cvm-dados"
    pub = read(lab / "publicacao-v934/atual.json")
    cycle = read(lab / "previa-seletiva-v933-4/ultimo-ciclo-v933-5.json")
    pointer = read(cvm / "cotas-pontuais-atual.json")
    for doc in (pub, cycle, pointer):
        locked(doc)
    require(cycle["erro_fonte"] is None, "Ciclo com erro de fonte")
    require(cycle["sha256_payload_candidato"] == pub["sha256_payload"], "Publicação e ciclo não sincronizados")
    require(cycle["datas_financeiras"] == pub["resumo"]["datas_financeiras"], "Distribuição financeira divergente")
    run, attempt = pointer["run_id"], pointer["tentativa"]
    require((run, attempt) == (cycle["run_origem"], cycle["tentativa"]), "Cotas e ciclo não sincronizados")
    name = f"cotas-pontuais-run-{int(run)}-{int(attempt)}.json"
    require(pointer["arquivo"] == name, "Ponteiro de cotas inválido")
    quotes = read(cvm / name, pointer["sha256"])
    locked(quotes)
    require((quotes["run_id"], quotes["tentativa"], quotes["referencia"]) ==
            (run, attempt, pointer["referencia"]), "Metadados das cotas divergentes")
    require(quotes["sha256_asset"] == pub["sha256_asset"], "Base Asset divergente")
    snap_name = f"run-{int(run)}-{int(attempt)}.json"
    entries = [r for r in read(cvm / "indice.json")["snapshots"] if r["arquivo"] == snap_name]
    require(len(entries) == 1 and entries[0]["sha256"] == quotes["sha256_snapshot"], "Snapshot não vinculado")
    snap = read(cvm / snap_name, entries[0]["sha256"])
    locked(snap)
    require((snap["run_id"], snap["tentativa"], snap["referencia"]) ==
            (run, attempt, pointer["referencia"]), "Metadados do snapshot divergentes")
    require(snap["sha256_artefato"] == quotes["sha256_artefato"], "Artefato divergente")
    s, q, d = index(snap["rows"]), index(quotes["registros"]), index(cycle["registros"])
    require(s.keys() == d.keys() and len(s) == pub["resumo"]["total"] == snap["total"], "Universo divergente")
    require(q.keys() == {k for k, x in s.items() if x["cota"]} and len(q) == snap["cotas"], "Cobertura de cotas divergente")
    require(dict(Counter(x["referencia"] or "sem_cota" for x in d.values())) ==
            cycle["datas_financeiras"], "Contagem do ciclo divergente")
    # Evidência histórica auxiliar; não é uma nova homologação.
    hist = read(lab / "relatorio-auditoria-v934-8.json")
    locked(hist)
    by_hist = index(hist["registros"])
    rows = []
    missing = []
    aligned = 0
    for sid, x in d.items():
        sample = s[sid]
        if sid not in q:
            missing.append(sid)
            continue
        quote = q[sid]
        require(re.fullmatch(r"\d{14}", quote["cnpj"]) and quote["cnpj"] == sample["cnpj"] == sample["cnpj_cvm"], f"CNPJ divergente: {sid}")
        require(quote["data"] == sample["data"] and Decimal(quote["cota"]) == Decimal(sample["cota"]) > 0, f"Cota divergente: {sid}")
        if x["referencia"] == quote["data"]:
            aligned += 1
            continue
        if x["referencia"]:
            require(dt(x["referencia"]) < dt(quote["data"]), f"Rentabilidade posterior à cota: {sid}")
        old = by_hist.get(sid)
        if old:
            require(old["cnpj"] == quote["cnpj"], f"CNPJ da auditoria histórica divergente: {sid}")
        anchors = sample.get("ancoras_divergentes", 0)
        candidate = x.get("candidata")
        if anchors:
            group = "ancoras_asset_cvm_divergentes"
        elif candidate and dt(candidate) == dt(quote["data"]) and sample["triagem"] == "reproduzido_experimental":
            group = "retorno_experimental_bloqueado"
        else:
            group = "outro_bloqueio_revisar"
        rows.append({
            "siico": sid, "nome": sample["nome"], "cnpj": quote["cnpj"],
            "data_cota": quote["data"], "data_rentabilidade": x["referencia"],
            "data_candidata": candidate, "dias_corridos_defasagem": (dt(quote["data"])-dt(x["referencia"])).days if x["referencia"] else None,
            "grupo": group, "resultado_ciclo": x["resultado"], "triagem_cvm": sample["triagem"],
            "motivos_cvm": sample.get("motivos", []), "pendencias_fila": sample.get("pendencias_fila", []),
            "ancoras_divergentes": anchors, "decisao_historica_v934_8": old.get("decisao") if old else None,
            "saltos_historicos_v934_8": (old.get("auditoria_saltos") or {}).get("dates", []) if old else [],
            "documentos_historicos_v934_8": (old.get("auditoria_saltos") or {}).get("docs", []) if old else [],
            "ancoras_historicas_v934_8": old.get("ancoras_divergentes", []) if old else [],
        })
    require(aligned + len(rows) == len(q), "Contagem de defasagem divergente")
    return {"versao": "935.4", "modo": "diagnostico_somente_leitura", **dict.fromkeys(FLAGS, False),
            "run": run, "tentativa": attempt, "referencia_cvm": pointer["referencia"],
            "sha256_cotas": pointer["sha256"], "sha256_snapshot": quotes["sha256_snapshot"],
            "sha256_financeiro_publicado": pub["sha256_payload"],
            "total": len(s), "com_cota": len(q), "alinhados": aligned, "defasados": len(rows),
            "sem_cota": len(missing), "siico_sem_cota": missing,
            "grupos": dict(Counter(x["grupo"] for x in rows)), "registros": rows}

def markdown(report):
    out = ["# V935.4 — Auditoria de defasagem financeira",
           "", f"Conferência CVM: {report['referencia_cvm']} · run {report['run']}, tentativa {report['tentativa']}.",
           "", "Relatório exclusivamente diagnóstico. Nenhuma liberação de dados ou alteração de rentabilidade.",
           "", f"- Produtos: {report['total']}; com cota: {report['com_cota']}; sem cota: {report['sem_cota']}.",
           f"- Cota e rentabilidade na mesma data: {report['alinhados']}; defasados: {report['defasados']}.",
           "", "| Grupo | Quantidade |", "| --- | ---: |"]
    for key, n in report["grupos"].items():
        out.append(f"| {key} | {n} |")
    out += ["", "## Fundos defasados", "", "| SIART | Fundo | Cota | Rentab. | Candidata | Pendência principal |",
            "| --- | --- | --- | --- | --- | --- |"]
    for r in report["registros"]:
        out.append(f"| {r['siico']} | {r['nome'].replace('|', '/')} | {r['data_cota']} | {r['data_rentabilidade']} | {r['data_candidata']} | {r['grupo']} |")
    out += ["", "## Próximos passos", "",
            "- Retorno experimental bloqueado: auditar cada salto e seu evento/documento; só depois propor política nominal com evidência reproduzível.",
            "- Âncoras divergentes: reconciliar a cota da Asset e a série CVM por CNPJ/subclasse, data e fonte independente. Não inferir retornos a partir de uma única cota.",
            "- Manter os seis fundos sem cota separados dos fundos defasados e preservar todos os gates, ponteiros e fórmulas.",
            "", "## Rastreabilidade", "", f"- SHA-256 cotas: `{report['sha256_cotas']}`",
            f"- SHA-256 snapshot: `{report['sha256_snapshot']}`",
            f"- SHA-256 financeiro publicado: `{report['sha256_financeiro_publicado']}`",
            "", "Gerado por `python laboratorio-integracao/auditar-defasagem-v935-4.py`.",
            "A opção `--json` detalha fontes de bloqueio, âncoras, saltos e documentos da auditoria histórica."]
    return "\n".join(out)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", type=Path, default=Path(__file__).resolve().parent.parent)
    p.add_argument("--json", action="store_true")
    args = p.parse_args()
    result = audit(args.repo)
    print(json.dumps(result, ensure_ascii=False, indent=2) if args.json else markdown(result))
if __name__ == "__main__":
    main()
