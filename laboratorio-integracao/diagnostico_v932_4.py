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
def main():
    p=argparse.ArgumentParser()
    p.add_argument("directory",type=Path)
    a=p.parse_args(); root=a.directory
    result=check(*(load(root/n) for n in ("anterior.json","auditoria.json","divergencias-cadastrais.json","candidato.json")))
    (root/"diagnostico-v932-4.json").write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if k!="registros"},ensure_ascii=False))
if __name__=="__main__": main()
