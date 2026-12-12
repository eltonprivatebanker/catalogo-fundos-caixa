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

def main():
    p=argparse.ArgumentParser()
    p.add_argument("directory",type=Path)
    a=p.parse_args(); root=a.directory
    prior, audit, changes, candidate = (load(root/n) for n in ("anterior.json","auditoria.json","divergencias-cadastrais.json","candidato.json"))
    result=check(prior, audit, changes, candidate)
    (root/"diagnostico-v932-4.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="registros"},ensure_ascii=False))
    test_revisao_v932_9()
    write_revisao_v932_9(root, revisao_v932_9(result, audit, changes))
if __name__=="__main__": main()
