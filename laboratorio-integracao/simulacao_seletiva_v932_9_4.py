"""V932.9.4: composição seletiva isolada, nunca consumida pela interface."""
import argparse, csv, hashlib, json
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path

NAMES=("anterior.json","candidato.json","reconciliacao-cadastral-v932-9-2.json","validacao-financeira-v932-9-3.json")
PERIODS=("dia","mes","ano","12m")
FLAGS=("homologado","publicar","aplicar")
ALLOWED={"candidato_reconciliacao_ids","candidato_reconciliacao_alias"}
STABLE=("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")

def require(ok,msg):
    if not ok: raise ValueError(msg)

def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def read(path): return json.loads(path.read_text(encoding="utf-8-sig"))
def index(rows,key):
    result={r[key]:r for r in rows}
    require(len(result)==len(rows),"SIICO duplicado")
    return result

def experimental(x):
    require(all(x.get(k) is False for k in FLAGS),"Entrada não experimental")

def inputs(root):
    a,b,c,d=(read(root/n) for n in NAMES)
    for x in (a,b,c,d): experimental(x)
    require(d["sha256_reconciliacao"]==digest(root/NAMES[2]) and
            d["sha256_candidato"]==digest(root/NAMES[1]),"Hashes da validação incompatíveis")
    require(b["sha256_snapshot_base"]==digest(root/NAMES[0]),"Snapshot de origem incompatível")
    for n,h in c["sha256_entradas"].items():
        require(n in ("anterior.json","candidato.json","auditoria.json","divergencias-cadastrais.json","diagnostico-v932-4.json","diagnostico-cadastral-v932-9-1.json") and digest(root/n)==h,"Hash de reconciliação incompatível: "+n)
    require(set(c["sha256_entradas"])=={"anterior.json","candidato.json","auditoria.json","divergencias-cadastrais.json","diagnostico-v932-4.json","diagnostico-cadastral-v932-9-1.json"},"Entradas incompletas")
    require(a["sha256_asset"]==b["sha256_asset"]==c["sha256_asset"],"Base comercial divergente")
    require(a["data_referencia"]<=b["data_referencia"]==c["data_referencia"]==d["data_referencia"],"Datas incompatíveis")
    old,new=index(a["registros"],"codigo_siico"),index(b["registros"],"codigo_siico")
    rec,val=index(c["registros"],"siico"),index(d["registros"],"siico")
    require(old.keys()==new.keys()==rec.keys()==val.keys() and len(old)==c["total"]==d["total"]==a["resumo"]["total"]==b["resumo"]["total"],"Inventário incompatível")
    require(d["estados"]==dict(Counter(x["estado"] for x in val.values())),"Resumo da validação incompatível")
    return a,b,old,new,rec,val

def eligible(old,new,r,v):
    if v["estado"]!="reproduzido_experimental": return False
    for x in (old,new,r,v): experimental(x)
    s=r["identidade_proposta"]
    require(r["status"] in ALLOWED and r["evidencia_revalidada"] is True and
            r["ancoras_exatas_distintas"]>=2 and r["ancoras_divergentes"]==0 and
            not v["motivos"] and s and s==v["identidade_proposta"],"Validação cadastral incompleta")
    require(old["candidato"]==new["candidato"]==r["identidade_anterior"] and old["candidato"] and
            all(s[k]==old["candidato"][k] for k in STABLE) and
            s["cnpj_financeiro"]==old["cnpj_caixa"]==new["cnpj_caixa"],"Mudança de identidade financeira")
    require(v["cota_recalculada"] is not None and new["cota_data_comum"] is not None and
            Decimal(v["cota_recalculada"])==Decimal(new["cota_data_comum"])>0 and
            old["cota_data_comum"] is not None and
            v["rentabilidades"]==new["rentabilidades"],"Resultado financeiro não reproduzido")
    require(v["data_referencia"]==r["data_cota"] and v["grupo_ancoras"]==r["ancoras_exatas_distintas"] and
            v["fila_cadastral"]==r["status"],"Evidências incompatíveis")
    for p in PERIODS:
        if old["rentabilidades"][p]["status"]=="calculado_preliminar":
            require(new["rentabilidades"][p]["status"]=="calculado_preliminar","Regressão de período")
    return True

def groups(rows):
    buckets=defaultdict(list)
    for row in rows:
        for p in PERIODS:
            x=row["registro_fonte"]["rentabilidades"][p]
            if x["status"]=="calculado_preliminar":
                buckets[(p,x["base"],x["fim"])].append(row["siico"])
    return [{"periodo":p,"base":b,"fim":f,"siicos":sorted(sids),"total":len(sids)}
            for (p,b,f),sids in sorted(buckets.items())]

def build(root):
    a,b,old,new,rec,val=inputs(root)
    rows=[]
    for sid,o in old.items():
        r,v=rec[sid],val[sid]
        approved=eligible(o,new[sid],r,v)
        update=approved and b["data_referencia"]>a["data_referencia"]
        source=new[sid] if update else o
        dt=b["data_referencia"] if update else a["data_referencia"]
        rows.append({"siico":sid,"estado":"atualizacao_simulada" if update else "preservado",
            "fila_cadastral":r["status"],"estado_validacao":v["estado"],
            "data_snapshot_origem":dt,"data_referencia_financeira":dt if source["cota_data_comum"] is not None else None,
            "identidade_proposta":r["identidade_proposta"] if update else None,
            "arquivo_origem":NAMES[1] if update else NAMES[0],
            "registro_fonte":source,"homologado":False,"publicar":False,"aplicar":False})
    return {"versao":"932.9.4","modo":"simulacao_isolada_nao_consumir",
        "homologado":False,"publicar":False,"aplicar":False,
        "data_base_anterior":a["data_referencia"],"data_base_candidata":b["data_referencia"],
        "sha256_entradas":{n:digest(root/n) for n in NAMES},
        "total":len(rows),"estados":dict(Counter(x["estado"] for x in rows)),
        "datas_financeiras":dict(Counter(x["data_referencia_financeira"] or "sem_cota" for x in rows)),
        "grupos_comparaveis":groups(rows),"registros":rows}

def validate(root,report):
    # Valida o resultado, inclusive os registros não selecionados, sem chamar build.
    a,b,old,new,rec,val=inputs(root)
    experimental(report)
    require(report["modo"]=="simulacao_isolada_nao_consumir" and report["versao"]=="932.9.4","Modo inválido")
    require(report["sha256_entradas"]=={n:digest(root/n) for n in NAMES},"Proveniência inválida")
    rows=index(report["registros"],"siico")
    require(rows.keys()==old.keys() and len(rows)==report["total"],"Cobertura alterada")
    require(report["data_base_anterior"]==a["data_referencia"] and report["data_base_candidata"]==b["data_referencia"],"Referência global incompatível")
    identities=[]
    for sid,row in rows.items():
        experimental(row)
        o,n,r,v=old[sid],new[sid],rec[sid],val[sid]
        use_new=eligible(o,n,r,v) and b["data_referencia"]>a["data_referencia"]
        expected=n if use_new else o
        dt=b["data_referencia"] if use_new else a["data_referencia"]
        require(row["estado"]==("atualizacao_simulada" if use_new else "preservado") and
                row["arquivo_origem"]==(NAMES[1] if use_new else NAMES[0]) and
                row["data_snapshot_origem"]==dt and row["registro_fonte"]==expected and
                row["identidade_proposta"]==(r["identidade_proposta"] if use_new else None) and
                row["fila_cadastral"]==r["status"] and row["estado_validacao"]==v["estado"],"Linha alterada: "+sid)
        experimental(expected)
        require(row["data_referencia_financeira"]==(dt if expected["cota_data_comum"] is not None else None),"Data individual inválida")
        if o["cota_data_comum"] is not None:
            require(expected["cota_data_comum"] is not None and dt>=a["data_referencia"],"Regressão de cobertura")
        identity=row["identidade_proposta"] or expected["candidato"]
        if identity: identities.append((identity["cnpj_financeiro"],identity["id_subclasse"] or ""))
        for p in PERIODS:
            x=expected["rentabilidades"][p]
            require(x["fim"]==dt,"Período em data diferente: "+sid)
            if x["status"]=="calculado_preliminar":
                require(row["data_referencia_financeira"]==dt and x["base"] and date.fromisoformat(x["base"])<date.fromisoformat(dt) and
                        all(x[k] is not None and Decimal(x[k]).is_finite() for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Retorno incompleto")
            else:
                require(x["retorno_pct"] is None and x["percentual_cdi"] is None,"Retorno indisponível preenchido")
    require(len(identities)==len(set(identities)),"Colisão de identidade na composição")
    require(report["estados"]==dict(Counter(x["estado"] for x in rows.values())),"Resumo inválido")
    require(report["datas_financeiras"]==dict(Counter(x["data_referencia_financeira"] or "sem_cota" for x in rows.values())),"Resumo de datas inválido")
    require(report["grupos_comparaveis"]==groups(rows.values()),"Grupos temporais incompatíveis")
    return {"versao":"932.9.4","resultado":"simulacao_validada","total":len(rows),
            "estados":report["estados"],"datas_financeiras":report["datas_financeiras"],
            "grupos_comparaveis":len(report["grupos_comparaveis"]),"homologado":False,"publicar":False,"aplicar":False}

def test_negative(root,report):
    import copy
    def rejected(mut):
        q=copy.deepcopy(report);mut(q)
        try: validate(root,q)
        except ValueError: return
        raise AssertionError("Alteração indevida aceita")
    rejected(lambda q:q.update(publicar=True))
    rejected(lambda q:q["registros"].pop())
    rejected(lambda q:q["registros"][0].update(data_snapshot_origem="1900-01-01"))
    rejected(lambda q:q["registros"][0]["registro_fonte"].update(cota_data_comum="0"))
    rejected(lambda q:q["grupos_comparaveis"].clear())
    rejected(lambda q:q["sha256_entradas"].update({"anterior.json":"0"}))
    print("Autotestes negativos V932.9.4 OK",flush=True)

def run(root):
    report=build(root)
    result=validate(root,report)
    test_negative(root,report)
    path=root/"simulacao-seletiva-v932-9-4.json"
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(path)
    result["sha256_simulacao"]=digest(path)
    (root/"validacao-seletiva-v932-9-4.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    with path.with_suffix(".csv").open("w",encoding="utf-8-sig",newline="") as f:
        fields=("siico","estado","fila_cadastral","estado_validacao","data_snapshot_origem","data_referencia_financeira","arquivo_origem","homologado","publicar","aplicar")
        w=csv.DictWriter(f,fieldnames=fields,extrasaction="ignore",delimiter=";")
        w.writeheader();w.writerows(report["registros"])
    print("V932.9.4 "+json.dumps(result,ensure_ascii=False),flush=True)

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("directory",type=Path)
    run(parser.parse_args().directory)
