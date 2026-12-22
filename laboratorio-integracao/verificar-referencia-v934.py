"""V935.3: auditoria de disponibilidade CVM/BCB separada da autorização financeira.
Não publica cotas, não altera a série e não libera fundos fora do lote seletivo.
"""
import argparse
import hashlib
import json
import re
import runpy
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
FLAGS = {"homologado": False, "publicar": False, "aplicar": False}

def need(ok, msg):
    if not ok:
        raise ValueError(msg)

def read(path):
    return json.loads(path.read_bytes())

def checked(path, digest):
    raw = path.read_bytes()
    need(hashlib.sha256(raw).hexdigest() == digest, "Hash divergente: " + str(path))
    return json.loads(raw)

def locked(d):
    need(all(d.get(k) is False for k in FLAGS), "Flags experimentais inválidas")

def day(d):
    return date.fromisoformat(d)

def index(rows):
    out = {r["siico"]: r for r in rows}
    need(len(out) == len(rows) and all(re.fullmatch(r"[0-9]{1,8}", k) for k in out),
         "SIICO inválido ou duplicado")
    return out

def targets_from(public, snap, point, today):
    for x in (public, snap, point):
        locked(x)
    P, S, Q = index(public["registros"]), index(snap["rows"]), index(point["registros"])
    need(len(P) == len(S) == snap["total"] and P.keys() == S.keys(), "Inventário divergente")
    need(Q.keys() == {s for s, r in S.items() if r["cota"] is not None} and
         len(Q) == snap["cotas"] and bool(Q), "Cobertura pontual divergente")
    need(point["referencia"] == snap["referencia"] and
         point["run_id"] == snap["run_id"] and point["tentativa"] == snap["tentativa"],
         "Origem pontual divergente")
    targets, missing = {}, []
    for sid, p in P.items():
        s = S[sid]
        locked(p)
        need(p["registro_fonte"]["cnpj_caixa"] == s["cnpj"], "CNPJ comercial divergente " + sid)
        item = {"siico": sid, "cnpj": s["cnpj"], "nome": s["nome"],
                "data_serie": p["data_referencia_financeira"],
                "estado_serie": p["estado"], "motivo_serie": p.get("motivo"),
                "triagem": s["triagem"], "reconciliacao": s["reconciliacao"],
                "ancoras_divergentes": s["ancoras_divergentes"],
                "pendencias": s["pendencias_fila"], "motivos_coleta": s["motivos"]}
        if sid not in Q:
            need(not item["data_serie"] or day(item["data_serie"]) <= today, "Série futura")
            missing.append({**item, "data_cota": None, "estado_cota": "sem_cota_verificada"})
            continue
        q = Q[sid]
        key = (q["cnpj"], q["subclasse"])
        need(q["cnpj"] == s["cnpj"] == s["cnpj_cvm"] and re.fullmatch(r"\d{14}", key[0]) and
             isinstance(key[1], str) and key not in targets, "Identidade pontual divergente " + sid)
        need(q["data"] == s["data"] and day(q["data"]) <= today and
             Decimal(q["cota"]) == Decimal(s["cota"]) > 0, "Cota divergente " + sid)
        sd = item["data_serie"]
        need(not sd or day(sd) <= today, "Série futura")
        targets[key] = {**item, "data_cota": q["data"]}
    return targets, missing

def load_targets(today):
    C = runpy.run_path(str(ROOT / "ciclo-seletivo-v933-5.py"))
    ptr = read(ROOT / "publicacao-v934/atual.json")
    public = C["checked_pointer"](ptr)
    folder = ROOT.parent / "conferencia-cvm-dados"
    pp = read(folder / "cotas-pontuais-atual.json")
    locked(pp)
    need(pp["arquivo"] == f"cotas-pontuais-run-{pp['run_id']}-{pp['tentativa']}.json",
         "Ponteiro pontual inválido")
    point = checked(folder / pp["arquivo"], pp["sha256"])
    for k in ("run_id", "tentativa", "referencia"):
        need(point[k] == pp[k], "Ponteiro pontual divergente")
    snap = checked(folder / f"run-{pp['run_id']}-{pp['tentativa']}.json", point["sha256_snapshot"])
    return (*targets_from(public, snap, point, today), ptr, pp)

def observe(z, month, targets, start, today, rows, digits, value, decimal):
    obs, total = defaultdict(lambda: defaultdict(list)), Counter()
    found = False
    for member in z.namelist():
        if not member.lower().endswith(".csv"):
            continue
        found = True
        for row in rows(z, member):
            raw_day = value(row, "dt_comptc")
            need(raw_day is not None and ("cnpj_fundo_classe" in row or "cnpj_fundo" in row) and "vl_quota" in row,
                 "Campos do informe CVM ausentes")
            d = day(raw_day)
            need(d.strftime("%Y%m") == month, "Competência fora do arquivo")
            if not start <= d <= today:
                continue
            total[d] += 1
            key = (digits(value(row, "cnpj_fundo_classe", "cnpj_fundo")),
                   value(row, "id_subclasse") or "")
            if key in targets:
                obs[d][key].append(decimal(value(row, "vl_quota")))
    need(found, "Arquivo CVM sem CSV")
    return obs, total

def valid(values):
    return len(values) == 1 and values[0] is not None and values[0] > 0

def summarize(targets, missing, obs, total, rates, start, today, sources):
    both = all(sources[k]["estado"] == "consultado" for k in ("CVM", "BCB"))
    cvm_ok = sources["CVM"]["estado"] == "consultado"
    bcb_ok = sources["BCB"]["estado"] == "consultado"
    dates = {}
    for d in sorted({d for d in rates if start <= d <= today} | set(total)):
        vals = obs.get(d, {})
        usable = {k for k, v in vals.items() if valid(v)}
        newer = {k for k in usable if d > day(targets[k]["data_cota"])}
        dates[str(d)] = {"cdi_disponivel": (d in rates) if bcb_ok else None,
                         "registros_mercado_cvm": total[d] if cvm_ok else None,
                         "cotas_validas_lote": len(usable) if cvm_ok else None,
                         "cotas_novas": len(newer) if cvm_ok else None,
                         "cotas_ambiguas_ou_invalidas": len(vals) - len(usable) if cvm_ok else None}
    # A rotina principal exige preservar toda a cobertura anterior para a data comum.
    # Cota parcial é observável, mas não dispara coleta integral adicional.
    request = both and any(v["cdi_disponivel"] and v["cotas_validas_lote"] == len(targets)
                           and v["cotas_novas"] > 0 for v in dates.values())
    individual = []
    for key, t in targets.items():
        newer = sorted(d for d, vals in obs.items()
                       if d > day(t["data_cota"]) and valid(vals.get(key, [])))
        ambiguous = sorted(str(d) for d, vals in obs.items()
                           if d > day(t["data_cota"]) and key in vals and not valid(vals[key]))
        individual.append({**t, "ultima_cota_nova": str(newer[-1]) if newer else None,
                           "datas_ambiguas_ou_invalidas": ambiguous,
                           "estado_cota": ("consulta_indisponivel" if not cvm_ok else
                                           "nova_cota_candidata" if newer else "sem_cota_nova"),
                           "serie_defasada": t["data_serie"] is not None and t["data_serie"] < t["data_cota"]})
    individual.extend(missing)
    partial = cvm_ok and any(v["cotas_novas"] for v in dates.values())
    return {"versao": "935.3", **FLAGS, "lote": len(targets), "total": len(individual),
            "datas": dates, "registros": individual,
            "resumo": {"cotas_monitoradas": len(targets), "sem_cota_verificada": len(missing),
                       "series_defasadas": sum(r.get("serie_defasada", False) for r in individual),
                       "series_defasadas_com_ancoras_divergentes": sum(bool(r.get("serie_defasada") and r.get("ancoras_divergentes")) for r in individual),
                       "series_defasadas_sem_ancoras_divergentes": sum(bool(r.get("serie_defasada") and not r.get("ancoras_divergentes")) for r in individual),
                       "estado_serie": dict(Counter(r["estado_serie"] for r in individual))},
            "solicitar_coleta": request,
            "estado": ("fonte_indisponivel" if not both else "nova_referencia_candidata" if request
                       else "nova_referencia_parcial" if partial else "sem_nova_referencia_comum")}

def self_test():
    d0, d1 = day("2026-12-17"), day("2026-12-18")
    k1, k2 = ("1", ""), ("2", "")
    targets = {k: {"siico": str(i), "data_cota": str(d0), "data_serie": "2026-12-08",
                   "estado_serie": "referencia_publica_preservada"} for i,k in enumerate((k1,k2))}
    s = {"CVM": {"estado": "consultado"}, "BCB": {"estado": "consultado"}}
    rate = {d1: Decimal("0.05")}
    def report(vals, sources=s):
        return summarize(targets, [], {d1: vals}, Counter({d1: 8}), rate, d1, d1, sources)
    a = report({k1: [Decimal(1)]})
    need(a["estado"] == "nova_referencia_parcial" and not a["solicitar_coleta"] and
         a["datas"][str(d1)]["registros_mercado_cvm"] == 8, "Cobertura parcial")
    b = report({k1: [Decimal(1)], k2: [Decimal(2)]})
    need(b["solicitar_coleta"] and b["resumo"]["series_defasadas"] == 2, "Cobertura integral")
    c = report({k1: [Decimal(1), Decimal(1)], k2: [Decimal(0)]})
    need(not c["solicitar_coleta"] and c["datas"][str(d1)]["cotas_ambiguas_ou_invalidas"] == 2, "Duplicata")
    e = report({}, {"CVM": {"estado": "indisponivel"}, "BCB": s["BCB"]})
    need(e["estado"] == "fonte_indisponivel" and e["datas"][str(d1)]["cotas_validas_lote"] is None,
         "Falha não equivale a ausência")
    print("Autotestes V935.3: cobertura parcial/integral, duplicatas e falha de fonte OK")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    self_test()
    if args.self_test:
        return
    today = datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    targets, missing, ptr, pp = load_targets(today)
    latest = max(day(t["data_cota"]) for t in targets.values())
    start = max(min(day(t["data_cota"]) for t in targets.values()) + timedelta(days=1),
                today - timedelta(days=7))
    start = min(start, today)
    R = runpy.run_path(str(ROOT / "reconstruir-financeiro-v933-2.py"))
    from rede_financeira_resiliente import status
    def fail(e):
        return {"estado": "indisponivel", **status(e), "mensagem": str(e)[:250]}
    def bcb():
        try:
            # O dia corrente ainda não é uma competência financeira encerrada.\n            rates, meta = R["official_cdi"](min(start, latest-timedelta(days=7)), today-timedelta(days=1))
            return rates, {"estado": "consultado", "ultima_data": str(max(rates)), **meta}
        except Exception as e:
            return {}, fail(e)
    def cvm():
        obs, total, files = {}, Counter(), []
        try:
            for month in R["months"](start, today):
                # Consulta independente com chave de cache única; não altera o coletor principal.
                url = R["BASE"] + "DOC/INF_DIARIO/DADOS/inf_diario_fi_" + month + ".zip"
                z, meta = R["download"](url + "?radar_verificacao=" + str(int(datetime.now().timestamp())))
                with z:
                    o, t = observe(z, month, targets, start, today,
                                   *(R[k] for k in ("rows", "digits", "value", "decimal")))
                obs.update(o)
                total.update(t)
                files.append(meta)
            return obs, total, {"estado": "consultado", "arquivos": files,
                                "ultima_data_mercado": str(max(total)) if total else None,
                                "ultima_data_lote": str(max(obs)) if obs else None}
        except Exception as e:
            return {}, Counter(), fail(e)
    with ThreadPoolExecutor(max_workers=2) as pool:
        a, b = pool.submit(bcb), pool.submit(cvm)
        rates, bc = a.result()
        obs, total, cv = b.result()
    report = summarize(targets, missing, obs, total, rates, start, today, {"BCB": bc, "CVM": cv})
    report.update({"data_consulta": str(today), "inicio_janela": str(start),
                   "ultima_referencia": str(latest), "ultima_validacao_bem_sucedida": ptr["validado_em"],
                   "run_cotas_pontuais": pp["run_id"], "run_series": ptr["run_id"],
                   "fontes": {"BCB": bc, "CVM": cv}})
    Path("/tmp/disponibilidade-v934.json").write_text(json.dumps(report, ensure_ascii=False, indent=2)+"\n")
    print(json.dumps({k: v for k, v in report.items() if k != "registros"}, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    main()
