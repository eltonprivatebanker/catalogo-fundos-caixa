"""V932.4: classifica mudanças cadastrais sem reatribuir nenhum vínculo."""
import argparse, json
from collections import Counter
from pathlib import Path

def load(p): return json.loads(p.read_text(encoding="utf-8-sig"))
def project(rows, keys):
    return [dict(zip(keys, x)) for x in sorted({tuple(str(r.get(k) or "") for k in keys) for r in rows})]
def check(prior, audit, changes, candidate):
    old={r["codigo_siico"]:r for r in prior["registros"]}
    raw={r["codigo_siico"]:r for r in audit["registros"]}
    fin={r["codigo_siico"]:r for r in candidate["registros"]}
    if old.keys()!=raw.keys() or old.keys()!=fin.keys():
        raise ValueError("Inventario incompatível")
    if not prior["sha256_asset"]==audit["sha256_asset"]==candidate["sha256_asset"]:
        raise ValueError("Base comercial incompatível")
    diffs={r["siico"]:r for r in changes["registros"]}
    if len(diffs)!=changes["divergencias"] or not diffs.keys()<=old.keys():
        raise ValueError("Relatorio de divergências incompatível")
    records=[]
    for sid,p in old.items():
        d=diffs.get(sid); o=p.get("candidato"); a=raw[sid]; f=fin[sid]
        if d and d["anterior"]!=o: raise ValueError("Vínculo anterior inconsistente: "+sid)
        if f.get("candidato")!=o: raise ValueError("Motor financeiro mudou vínculo: "+sid)
        n=d.get("atual") if d else o
        anchors=f.get("asset",{}).get("ancoras",[])
        exact=sum(x["status"]=="exata" for x in anchors)
        divergent=sum(x["status"]=="divergente" for x in anchors)
        cls=[]; parents=[]; subs=[]; target=None; evidence=False; proposed=None
        if o:
            cls=project([x for x in a["classes_cvm"] if x["CNPJ_Classe"]==o["cnpj_financeiro"]],
                ("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao","Tipo_Classe"))
            active=[x for x in cls if x["Situacao"]=="Em Funcionamento Normal"]
            if len(active)==1:
                cl=active[0]
                parents=project([x for x in a["fundos_cvm"] if x["ID_Registro_Fundo"]==cl["ID_Registro_Fundo"]],
                    ("ID_Registro_Fundo","CNPJ_Fundo","Denominacao_Social","Situacao","Tipo_Fundo"))
                subs=project([x for x in a["subclasses_cvm"] if x["ID_Registro_Classe"]==cl["ID_Registro_Classe"]],
                    ("ID_Registro_Classe","ID_Subclasse","Denominacao_Social","Situacao"))
                target=cl
                if o.get("id_subclasse"):
                    matching=[x for x in subs if x["ID_Subclasse"]==o["id_subclasse"]]
                    target=matching[0] if len(matching)==1 else None
                proposed={**o,"id_registro_fundo":cl["ID_Registro_Fundo"],"id_registro_classe":cl["ID_Registro_Classe"]}
                evidence=bool(target and cl["ID_Registro_Fundo"] and cl["ID_Registro_Classe"] and
                    all(x["Situacao"]=="Cancelado" for x in cls if x!=cl) and len(parents)==1 and
                    parents[0]["Situacao"]=="Em Funcionamento Normal" and parents[0]["Tipo_Fundo"]==o["tipo_fundo"] and
                    cl["Tipo_Classe"]==o["tipo_classe"] and target["Situacao"]=="Em Funcionamento Normal" and
                    target["Denominacao_Social"]==p["evidencias"].get("nome_cvm") and
                    bool(o.get("id_subclasse"))==bool(subs) and a["cnpj_caixa"]==p["cnpj_caixa"] and a["nome_caixa"]==p["nome_caixa"] and
                    (n is None or proposed==n))
        if not o: status="novo_candidato_revisar" if n else "sem_vinculo_anterior"
        elif not evidence: status="evidencia_cadastral_insuficiente"
        elif n is None: status="vinculo_candidato_perdido_revisar"
        elif not d: status="identidade_sem_alteracao"
        elif o["id_registro_classe"]==n["id_registro_classe"] and o["id_registro_fundo"]!=n["id_registro_fundo"]:
            status="id_fundo_alterado"
        elif o["id_registro_classe"]!=n["id_registro_classe"]:
            status="id_classe_alterado"
        else: status="outra_alteracao_revisar"
        records.append({"siico":sid,"nome":p["nome_caixa"],"cnpj":p["cnpj_caixa"],"categoria":status,
          "evidencia_cadastral_consistente":evidence,"anterior":o,"candidato_atual":n,"proposta_apenas_revisao":proposed,
          "status_auditoria":d.get("status_atual") if d else None,"ancoras_exatas":exact,"ancoras_divergentes":divergent,
          "cota_disponivel":f["cota_data_comum"] is not None,"ultima_cota":(f["financeiro"].get("ultima_cota") or {}).get("data"),
          "homologado":False,"publicar":False})
    counts=Counter(r["categoria"] for r in records)
    return {"versao":"932.4","homologado":False,"publicar":False,"total":len(records),"categorias":dict(counts),
      "evidencia_cadastral_consistente":sum(r["evidencia_cadastral_consistente"] for r in records),
      "com_cota":sum(r["cota_disponivel"] for r in records),
      "com_cota_e_ancora_divergente":sum(r["cota_disponivel"] and r["ancoras_divergentes"]>0 for r in records),
      "com_cota_sem_ancora_exata":sum(r["cota_disponivel"] and r["ancoras_exatas"]==0 for r in records),
      "data_referencia":candidate["data_referencia"],
      "registros_financeiros_identicos":sum(old[k]==fin[k] for k in old),
      "registros":records}

# V932.9.1 — diagnóstico auxiliar de migração cadastral, sem efeito na decisão.
# O relatório V932.4 e o bloqueio V932.5 continuam sendo a autoridade.
def revisao_v932_9(result, audit, changes):
    source = {r["codigo_siico"]: r for r in audit["registros"]}
    diffs = {r["siico"]: r for r in changes["registros"]}
    rows = result["registros"]
    if len(source) != len(rows) or set(source) != {r["siico"] for r in rows}:
        raise ValueError("Inventário de revisão incompatível")
    def key(c):
        return (c.get("cnpj_financeiro"), c.get("id_subclasse") or "")
    keys = Counter(key(r["proposta_apenas_revisao"]) for r in rows
                   if r["proposta_apenas_revisao"])
    items = []
    for r in rows:
        sid = r["siico"]
        old = r["anterior"] or {}
        new = r["candidato_atual"] or {}
        proposal = r["proposta_apenas_revisao"] or {}
        diff = diffs.get(sid, {})
        c = source[sid]
        fields = ("cnpj_financeiro", "id_subclasse", "tipo_fundo", "tipo_classe")
        stable = bool(old and proposal and old.get("cnpj_financeiro")
                      and proposal.get("id_registro_fundo") and proposal.get("id_registro_classe")
                      and all(old.get(k) == proposal.get(k) for k in fields))
        duplicate = bool(proposal and keys[key(proposal)] > 1)
        anchors_ok = bool(r["cota_disponivel"] and r["ancoras_exatas"] >= 2
                          and r["ancoras_divergentes"] == 0)
        active_classes = [x for x in c["classes_cvm"]
                          if x.get("CNPJ_Classe") == old.get("cnpj_financeiro")
                          and x.get("Situacao") == "Em Funcionamento Normal"]
        # O diagnóstico original já verifica a hierarquia, nomes, CNPJ e situação.
        # A triagem abaixo não equivale a comprovação de continuidade da série.
        if not old:
            queue = "sem_vinculo_anterior"
        elif not r["evidencia_cadastral_consistente"] or not stable or duplicate:
            queue = "revisao_identidade_prioritaria"
        elif not new:
            queue = "revisao_vinculo_perdido"
        elif r["categoria"] not in ("id_fundo_alterado", "id_classe_alterado",
                                    "identidade_sem_alteracao"):
            queue = "revisao_identidade_prioritaria"
        elif not anchors_ok:
            queue = "revisao_financeira_prioritaria"
        elif r["categoria"] == "identidade_sem_alteracao":
            queue = "identidade_estavel_revisar_publicacao"
        else:
            queue = "possivel_migracao_ids_revisar"
        items.append({
            "siico": sid, "nome": r["nome"], "cnpj": r["cnpj"],
            "categoria_v932_4": r["categoria"], "fila": queue,
            "status_mapeador": diff.get("status_atual") or r["status_auditoria"],
            "id_fundo_anterior": old.get("id_registro_fundo"),
            "id_fundo_atual": new.get("id_registro_fundo"),
            "id_fundo_proposto": proposal.get("id_registro_fundo"),
            "id_classe_anterior": old.get("id_registro_classe"),
            "id_classe_atual": new.get("id_registro_classe"),
            "id_classe_proposto": proposal.get("id_registro_classe"),
            "subclasse_anterior": old.get("id_subclasse"),
            "subclasse_atual": new.get("id_subclasse"),
            "cnpj_financeiro_anterior": old.get("cnpj_financeiro"),
            "cnpj_financeiro_atual": new.get("cnpj_financeiro"),
            "evidencia_cadastral_consistente": r["evidencia_cadastral_consistente"],
            "campos_financeiros_proposta_estaveis": stable,
            "identidade_proposta_duplicada": duplicate,
            "registros_classe_ativa": len(active_classes),
            "status_alias_alterado": diff.get("status_atual") == "alias_evidencia_alterada",
            "cota_disponivel": r["cota_disponivel"],
            "ultima_cota": r["ultima_cota"],
            "ancoras_exatas": r["ancoras_exatas"],
            "ancoras_divergentes": r["ancoras_divergentes"],
            "ancoras_triagem_ok": anchors_ok,
            "homologado": False, "publicar": False, "aplicar": False
        })
    return {"versao": "932.9.1", "modo": "diagnostico_somente",
            "homologado": False, "publicar": False, "aplicar": False,
            "data_referencia": result["data_referencia"],
            "sha256_asset": audit["sha256_asset"],
            "sha256_cadastro_cvm": audit["sha256_cadastro_cvm"],
            "total": len(items),
            "categorias_v932_4": dict(Counter(x["categoria_v932_4"] for x in items)),
            "filas": dict(Counter(x["fila"] for x in items)),
            "motivos_vinculos_perdidos": dict(Counter(
                x["status_mapeador"] or "nao_informado" for x in items
                if x["categoria_v932_4"] == "vinculo_candidato_perdido_revisar")),
            "com_cota_e_ancora_pendente": sum(x["cota_disponivel"] and
                (x["ancoras_divergentes"] > 0 or x["ancoras_exatas"] == 0) for x in items),
            "registros": items}

def test_revisao_v932_9():
    c = {"cnpj_financeiro": "123", "id_registro_fundo": "1",
         "id_registro_classe": "2", "id_subclasse": None,
         "tipo_fundo": "FI", "tipo_classe": "RF"}
    n = {**c, "id_registro_fundo": "3"}
    row = {"siico": "1", "nome": "Teste", "cnpj": "123",
           "anterior": c, "candidato_atual": n, "proposta_apenas_revisao": n,
           "categoria": "id_fundo_alterado", "status_auditoria": None,
           "evidencia_cadastral_consistente": True, "cota_disponivel": True,
           "ultima_cota": "2026-12-09", "ancoras_exatas": 2, "ancoras_divergentes": 0}
    audit = {"sha256_asset": "a", "sha256_cadastro_cvm": "b",
             "registros": [{"codigo_siico": "1", "classes_cvm": []}]}
    def run(r, status=None):
        return revisao_v932_9({"registros": [r], "data_referencia": "2026-12-09"},
            audit, {"registros": [{"siico": "1", "status_atual": status}]})
    report = run(row)
    assert report["filas"] == {"possivel_migracao_ids_revisar": 1}
    assert not report["publicar"] and not report["registros"][0]["homologado"]
    assert run({**row, "ancoras_divergentes": 1})["filas"] == {"revisao_financeira_prioritaria": 1}
    assert run({**row, "evidencia_cadastral_consistente": False})["filas"] == {"revisao_identidade_prioritaria": 1}
    lost = run({**row, "candidato_atual": None, "categoria": "vinculo_candidato_perdido_revisar"},
               "alias_evidencia_alterada")
    assert lost["motivos_vinculos_perdidos"] == {"alias_evidencia_alterada": 1}
    assert lost["registros"][0]["fila"] == "revisao_vinculo_perdido"
    assert run({**row, "anterior": None, "proposta_apenas_revisao": None})["filas"] == {"sem_vinculo_anterior": 1}
    print("Autotestes diagnostico V932.9.1 OK", flush=True)

def write_revisao_v932_9(root, report):
    import csv
    path = root / "diagnostico-cadastral-v932-9-1.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)
    with path.with_suffix(".csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(report["registros"][0]), delimiter=";")
        writer.writeheader()
        writer.writerows(report["registros"])
    print("V932.9.1 " + json.dumps({k: v for k, v in report.items() if k != "registros"},
                                  ensure_ascii=False), flush=True)


# V932.9.2 — reconciliação proposta e investigação da fonte.
# Nenhuma alteração no snapshot, no mapa ativo, na política ou nos cálculos.
def reconcile_v932_9_2(prior, audit, changes, candidate, result, review):
    from decimal import Decimal
    from diagnostico_cotas_cvm_v931_3 import ALIASES, fingerprint
    from mapa_cadastral_cvm_v931_2 import evaluate, projection, active
    def index(rows, key):
        out = {r[key]: r for r in rows}
        if len(out) != len(rows):
            raise ValueError("SIICO duplicado na reconciliação")
        return out
    old = index(prior["registros"], "codigo_siico")
    source = index(audit["registros"], "codigo_siico")
    fin = index(candidate["registros"], "codigo_siico")
    diag = index(result["registros"], "siico")
    queues = index(review["registros"], "siico")
    diffs = index(changes["registros"], "siico")
    if not old.keys() == source.keys() == fin.keys() == diag.keys() == queues.keys():
        raise ValueError("Inventário incompatível na reconciliação")
    if not prior["sha256_asset"] == audit["sha256_asset"] == candidate["sha256_asset"]:
        raise ValueError("Base comercial divergente")
    items, events = [], []
    fields = ("cnpj_financeiro", "id_subclasse", "tipo_fundo", "tipo_classe")
    for sid, d in diag.items():
        p, src, f, q = old[sid], source[sid], fin[sid], queues[sid]
        before, proposed = d["anterior"], d["proposta_apenas_revisao"]
        current = d["candidato_atual"]
        if p.get("candidato") != before or f.get("candidato") != before:
            raise ValueError("Motor financeiro mudou identidade: " + sid)
        alias = False
        strict = False
        recovered = None
        if before and proposed and d["evidencia_cadastral_consistente"]:
            if (before.get("cnpj_financeiro") == src["cnpj_caixa"]
                    and all(before.get(k) == proposed.get(k) for k in fields)
                    and not q["identidade_proposta_duplicada"]):
                classes = projection(src["classes_cvm"], (
                    "ID_Registro_Fundo", "ID_Registro_Classe", "CNPJ_Classe",
                    "Denominacao_Social", "Situacao", "Tipo_Classe"))
                active_classes = [cl for cl in classes if active(cl)
                                  and cl["CNPJ_Classe"] == src["cnpj_caixa"]]
                if len(active_classes) == 1:
                    cl = active_classes[0]
                    if (current == proposed and current is not None
                            and cl["ID_Registro_Classe"] == proposed["id_registro_classe"]
                            and cl["ID_Registro_Fundo"] == proposed["id_registro_fundo"]):
                        strict = True
                        recovered = proposed
                    elif (current is None and sid in ALIASES
                          and diffs.get(sid, {}).get("status_atual") == "alias_evidencia_alterada"
                          and before["id_registro_classe"] != cl["ID_Registro_Classe"]
                          and cl["Denominacao_Social"] == p["evidencias"].get("nome_cvm")
                          and p["evidencias"].get("alias_sha256") == ALIASES[sid][0]):
                        alias = fingerprint(src, {**cl, "ID_Registro_Classe":
                                                  before["id_registro_classe"]}) == ALIASES[sid][0]
                        # Reaplicar todas as regras do mapeador, sem alterar o alias ativo.
                        if alias:
                            checked = evaluate({**src, "razao_social_caixa": cl["Denominacao_Social"]})
                            if checked.get("candidato") == proposed:
                                strict = True
                                recovered = proposed
        anchors = f.get("asset", {}).get("ancoras", [])
        exact = {x["data"] for x in anchors if x["status"] == "exata"
                 and x.get("asset") and x.get("cvm")
                 and Decimal(x["asset"]) == Decimal(x["cvm"]) > 0}
        divergent = [x for x in anchors if x["status"] == "divergente"]
        available = f.get("cota_data_comum") is not None
        if before is None:
            status = "identidade_pendente"
        elif not strict:
            status = "revisao_cadastral"
        elif not available:
            status = "fonte_especifica_fii" if before.get("tipo_fundo") == "FII" else "sem_cota"
        elif divergent or len(exact) < 2:
            status = "revisao_financeira"
        else:
            status = "candidato_reconciliacao_alias" if alias else "candidato_reconciliacao_ids"
        items.append({"siico": sid, "nome": d["nome"], "cnpj": d["cnpj"],
                      "status": status, "categoria_anterior": d["categoria"],
                      "alias_original_reproduzido": alias, "evidencia_revalidada": strict,
                      "identidade_anterior": before, "identidade_proposta": recovered,
                      "ancoras_exatas_distintas": len(exact), "ancoras_divergentes": len(divergent),
                      "data_cota": candidate["data_referencia"] if available else None,
                      "homologado": False, "publicar": False, "aplicar": False})
        for x in divergent:
            events.append({"siico": sid, "cnpj": (before or {}).get("cnpj_financeiro"),
                           "subclasse": (before or {}).get("id_subclasse"),
                           "data": x["data"], "asset": x.get("asset"), "cvm": x.get("cvm"),
                           "outras_ancoras_exatas": len(exact),
                           "cvm_datas_proximas": [], "datas_alternativas_exatas": [],
                           "investigacao": "pendente", "divergencia_preservada": True})
    # CNPJ + subclasse é a chave efetivamente usada na série diária CVM.
    # Colisões impedem a promoção, inclusive entre propostas de filas diferentes.
    keys = Counter((x["identidade_proposta"]["cnpj_financeiro"],
                    x["identidade_proposta"].get("id_subclasse") or "")
                   for x in items if x["identidade_proposta"])
    for x in items:
        c = x["identidade_proposta"]
        if c and keys[(c["cnpj_financeiro"], c.get("id_subclasse") or "")] != 1:
            x["status"] = "revisao_duplicidade"
            x["identidade_proposta"] = None
    return items, events

def inspect_nearby_v932_9_2(events, series, window=3):
    from datetime import date
    from decimal import Decimal
    for e in events:
        target = date.fromisoformat(e["data"])
        points, matches = [], []
        for day, rows in sorted(series.get(e["cnpj"], {}).items()):
            if abs((date.fromisoformat(day) - target).days) > window:
                continue
            same = [q for sub, q in rows if sub == (e["subclasse"] or "")]
            if len(same) != 1 or same[0] is None or same[0] <= 0:
                continue
            q = same[0]
            points.append({"data": day, "cota": str(q)})
            if day != e["data"] and e["asset"] and q == Decimal(e["asset"]):
                matches.append(day)
        e["cvm_datas_proximas"] = points
        e["datas_alternativas_exatas"] = matches
        same_day = next((p["cota"] for p in points if p["data"] == e["data"]), None)
        if same_day is None:
            e["investigacao"] = "sem_cota_exata_na_data"
        elif e["cvm"] is None or Decimal(same_day) != Decimal(e["cvm"]):
            e["investigacao"] = "cvm_revisada_ou_coleta_divergente"
        elif matches:
            e["investigacao"] = "coincidencia_outra_data_revisar"
        else:
            e["investigacao"] = "sem_correspondencia_exata_na_janela"
    return events

def run_reconciliation_v932_9_2(root, prior, audit, changes, candidate, result, review):
    from datetime import date, timedelta
    from collections import defaultdict
    from coletor_cvm_v926 import download_month, URL
    import hashlib
    import csv
    items, events = reconcile_v932_9_2(prior, audit, changes, candidate, result, review)
    focus = [e for e in events if e["data"] == "2026-11-17"]
    months = sorted({(date.fromisoformat(e["data"]) + timedelta(days=i)).strftime("%Y%m")
                     for e in focus for i in range(-3, 4)})
    collection = "sem_eventos"
    error = None
    if focus:
        try:
            series = defaultdict(lambda: defaultdict(set))
            ids = {e["cnpj"] for e in focus if e["cnpj"]}
            for month in months:
                for c, days in download_month(month, ids).items():
                    for day, values in days.items():
                        series[c][day].update(values)
            inspect_nearby_v932_9_2(focus, series)
            collection = "concluida"
        except Exception as exc:
            collection = "falha_coleta_auxiliar"
            error = str(exc)[:500]
            for e in focus:
                e["investigacao"] = "coleta_auxiliar_indisponivel"
    for e in events:
        if e["data"] != "2026-11-17":
            e["investigacao"] = "outra_data_revisao_independente"
    dates = Counter(r.get("asset", {}).get("data") for r in candidate["registros"]
                    if r.get("asset", {}).get("data"))
    source_status = {"referencias_asset_snapshot": dict(dates),
                     "referencia_financeira_cvm": candidate["data_referencia"],
                     "fonte_asset": "snapshot comercial auditado; não é consulta ao portal ao vivo",
                     "fonte_cvm": candidate.get("fonte_cvm"),
                     "fonte_cdi": candidate.get("fonte_cdi"),
                     "ultima_data_cdi": load(root / "diagnostico-datas-v932-4.json").get("ultima_data_cdi"),
                     "causa_defasagem_confirmada": False}
    report = {"versao": "932.9.2", "modo": "reconciliacao_experimental",
              "homologado": False, "publicar": False, "aplicar": False,
              "data_referencia": candidate["data_referencia"],
              "sha256_asset": audit["sha256_asset"],
              "sha256_cadastro_cvm": audit["sha256_cadastro_cvm"],
              "sha256_entradas": {n: hashlib.sha256((root/n).read_bytes()).hexdigest() for n in
                                  ("anterior.json", "auditoria.json", "candidato.json",
                                   "divergencias-cadastrais.json", "diagnostico-v932-4.json",
                                   "diagnostico-cadastral-v932-9-1.json")},
              "total": len(items), "filas": dict(Counter(x["status"] for x in items)),
              "aliases_originais_reproduzidos": sum(x["alias_original_reproduzido"] for x in items),
              "fontes": source_status,
              "divergencias_por_data": dict(Counter(e["data"] for e in events)),
              "investigacao_17_11": {"estado": collection, "erro": error, "total": len(focus),
                                    "janela_dias_corridos": 3, "fontes": [URL.format(m) for m in months],
                                    "resultados": dict(Counter(e["investigacao"] for e in focus)),
                                    "causa_confirmada": False},
              "registros": items, "divergencias": events}
    path = root / "reconciliacao-cadastral-v932-9-2.json"
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)
    with path.with_suffix(".csv").open("w", encoding="utf-8-sig", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=list(items[0]), delimiter=";")
        writer.writeheader()
        for item in items:
            writer.writerow({k: json.dumps(v, ensure_ascii=False) if isinstance(v, dict) else v
                             for k, v in item.items()})
    print("V932.9.2 " + json.dumps({k:v for k,v in report.items()
          if k not in ("registros", "divergencias")}, ensure_ascii=False), flush=True)

def test_reconciliation_v932_9_2():
    from decimal import Decimal
    e = {"cnpj": "1", "subclasse": "A", "data": "2026-11-17",
         "asset": "1", "cvm": "2", "divergencia_preservada": True}
    data = {"1": {"2026-11-16": {("A", Decimal("1")), ("B", Decimal("9"))},
                  "2026-11-17": {("A", Decimal("2"))},
                  "2026-11-18": {("B", Decimal("1"))}}}
    out = inspect_nearby_v932_9_2([dict(e)], data)[0]
    assert out["datas_alternativas_exatas"] == ["2026-11-16"]
    assert out["investigacao"] == "coincidencia_outra_data_revisar" and out["divergencia_preservada"]
    assert inspect_nearby_v932_9_2([dict(e)], {})[0]["investigacao"] == "sem_cota_exata_na_data"
    data["1"]["2026-11-17"] = {("A", Decimal("3"))}
    assert inspect_nearby_v932_9_2([dict(e)], data)[0]["investigacao"] == "cvm_revisada_ou_coleta_divergente"
    print("Autotestes investigacao V932.9.2 OK", flush=True)


def validate_financial_v932_9_3(root):
    """Recolhe séries CVM/BCB com as identidades propostas; não publica."""
    import csv, hashlib
    from datetime import date, datetime
    from decimal import Decimal
    from collections import defaultdict
    from zoneinfo import ZoneInfo
    from motor_financeiro_cvm_v932_3 import exact_points, calculate, PERIODS
    from diagnostico_cotas_cvm_v931_3 import inspect
    from coletor_cvm_v926 import download_month
    from historico_cvm_v926_1 import load_cdi
    prior, candidate, reconciliation = (load(root/n) for n in
        ("anterior.json", "candidato.json", "reconciliacao-cadastral-v932-9-2.json"))
    for n, digest in reconciliation["sha256_entradas"].items():
        if hashlib.sha256((root/n).read_bytes()).hexdigest() != digest:
            raise ValueError("Entrada alterada: " + n)
    if any(reconciliation.get(k) is not False for k in ("homologado","publicar","aplicar")):
        raise ValueError("Reconciliação não experimental")
    before = {r["codigo_siico"]:r for r in prior["registros"]}
    current = {r["codigo_siico"]:r for r in candidate["registros"]}
    rec = {r["siico"]:r for r in reconciliation["registros"]}
    if not before.keys() == current.keys() == rec.keys() or len(rec)!=reconciliation["total"]:
        raise ValueError("Inventário financeiro incompatível")
    if reconciliation["data_referencia"] != candidate["data_referencia"]:
        raise ValueError("Data de reconciliação incompatível")
    asof = candidate["data_referencia"]
    allowed = {"candidato_reconciliacao_ids","candidato_reconciliacao_alias"}
    proposed = [r for r in rec.values() if r["status"] in allowed]
    ids = {r["identidade_proposta"]["cnpj_financeiro"] for r in proposed}
    months = candidate["meses"]
    today = datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    rates = load_cdi(date(int(months[0][:4]),int(months[0][4:]),1),today)
    series = defaultdict(lambda: defaultdict(set))
    for month in months:
        for c, ds in download_month(month,ids).items():
            for d, vs in ds.items():
                series[c][d].update(vs)
    rows = []
    for sid, r in rec.items():
        old, fixed = before[sid], current[sid]
        q = {"siico":sid,"nome":r["nome"],"fila_cadastral":r["status"],
             "grupo_ancoras":r["ancoras_exatas_distintas"],"data_referencia":asof,
             "identidade_proposta":r["identidade_proposta"],
             "estado":"fora_da_fila_prioritaria","motivos":[],"cota_recalculada":None,
             "rentabilidades":None,"homologado":False,"publicar":False,"aplicar":False}
        if r["status"] in allowed:
            c = r["identidade_proposta"]
            previous = old["candidato"]
            if (not c or not previous or previous!=fixed["candidato"]
                or previous!=r["identidade_anterior"] or not r["evidencia_revalidada"]
                or any(c.get(k)!=previous.get(k) for k in
                    ("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe"))
                or c["cnpj_financeiro"]!=old["cnpj_caixa"]
                or r["ancoras_exatas_distintas"]<2 or r["ancoras_divergentes"]):
                raise ValueError("Proposta incompatível: "+sid)
            row = {**fixed,"candidato":c}
            s = series.get(c["cnpj_financeiro"],{})
            f = inspect(row,s,today.isoformat())
            pts = exact_points(row,s,today.isoformat())
            points = {p["data"]:Decimal(p["cota"]) for p in pts}
            errors = q["motivos"]
            if f["status"]!="cotas_localizadas_experimental":
                errors.append("serie_nao_validada")
            v = points.get(asof)
            q["cota_recalculada"] = str(v) if v is not None else None
            if v is None or fixed["cota_data_comum"] is None or v!=Decimal(fixed["cota_data_comum"]):
                errors.append("cota_candidata_nao_reproduzida")
            prev = points.get(prior["data_referencia"])
            if old["cota_data_comum"] is not None and (prev is None or prev!=Decimal(old["cota_data_comum"])):
                errors.append("cota_anterior_nao_reproduzida")
            exact = set()
            for anchor in fixed["asset"]["ancoras"]:
                if anchor["status"]=="exata":
                    d=anchor["data"]
                    if points.get(d)!=Decimal(anchor["asset"]):
                        errors.append("ancora_nao_reproduzida:"+d)
                    else:
                        exact.add(d)
            if len(exact)!=r["ancoras_exatas_distintas"]:
                errors.append("quantidade_ancoras_divergente")
            if asof<prior["data_referencia"] or date.fromisoformat(asof) not in rates:
                errors.append("data_ou_cdi_invalido")
            rr = calculate(row,f,pts,rates,asof)
            q["rentabilidades"]=rr
            for p in PERIODS:
                x,y=rr[p],fixed["rentabilidades"][p]
                if x!=y:
                    errors.append("periodo_nao_reproduzido:"+p)
                if old["rentabilidades"][p]["status"]=="calculado_preliminar" and x["status"]!="calculado_preliminar":
                    errors.append("regressao_periodo:"+p)
            if any(rr[p]["status"]!="calculado_preliminar" for p in ("dia","mes")):
                errors.append("dia_mes_indisponiveis")
            q["estado"]="revisao_financeira" if errors else "reproduzido_experimental"
        rows.append(q)
    # Distância percentual da Asset às cotas CVM próximas; não altera âncora.
    from statistics import median
    proximity=[]
    for e in reconciliation["divergencias"]:
        if e["data"]!="2026-11-17" or not e["asset"]: continue
        value=Decimal(e["asset"])
        if value<=0: continue
        distances=sorted((abs(Decimal(p["cota"])/value-1)*100,p["data"])
                         for p in e["cvm_datas_proximas"])
        if not distances: continue
        best=distances[0][0]
        proximity.append({"siico":e["siico"],"datas_mais_proximas":[d for v,d in distances if v==best],
            "distancia_pct":str(best),"divergencia_preservada":True})
    report={"versao":"932.9.3","homologado":False,"publicar":False,"aplicar":False,
            "data_referencia":asof,"total":len(rows),"candidatos":len(proposed),
            "sha256_reconciliacao":hashlib.sha256((root/"reconciliacao-cadastral-v932-9-2.json").read_bytes()).hexdigest(),
            "sha256_candidato":hashlib.sha256((root/"candidato.json").read_bytes()).hexdigest(),
            "estados":dict(Counter(x["estado"] for x in rows)),
            "motivos":dict(Counter(m for x in rows for m in x["motivos"])),
            "grupos_reproduzidos":dict(Counter(x["grupo_ancoras"] for x in rows if x["estado"]=="reproduzido_experimental")),
            "investigacao_17_11":{"causa_confirmada":False,"registros":proximity},
            "registros":rows}
    path=root/"validacao-financeira-v932-9-3.json"
    path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    with path.with_suffix(".csv").open("w",encoding="utf-8-sig",newline="") as out:
        w=csv.DictWriter(out,fieldnames=list(rows[0]),delimiter=";");w.writeheader()
        for x in rows:w.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for k,v in x.items()})
    print("V932.9.3 "+json.dumps({k:v for k,v in report.items() if k not in ("registros","investigacao_17_11")},ensure_ascii=False),flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("directory",type=Path)
    a=p.parse_args(); root=a.directory
    prior, audit, changes, candidate = (load(root/n) for n in ("anterior.json","auditoria.json","divergencias-cadastrais.json","candidato.json"))
    result=check(prior, audit, changes, candidate)
    (root/"diagnostico-v932-4.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="registros"},ensure_ascii=False))
    test_revisao_v932_9()
    review = revisao_v932_9(result, audit, changes)
    write_revisao_v932_9(root, review)
    test_reconciliation_v932_9_2()
    run_reconciliation_v932_9_2(root, prior, audit, changes, candidate, result, review)
    validate_financial_v932_9_3(root)
    from simulacao_seletiva_v932_9_4 import run as simulate_selective
    simulate_selective(root)
    from integracao_dinamica_v932_9_5 import run as prepare_dynamic_preview
    prepare_dynamic_preview(root)
    import subprocess
    subprocess.run(['node', str(Path(__file__).resolve().parent / 'teste-carregador-dinamico-v932-9-5.mjs'), str(root)], check=True)
if __name__=="__main__": main()
