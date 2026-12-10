"""V932.5 — decisão conservadora e histórico persistente. Nenhuma homologação."""
import argparse, hashlib, json, os, shutil
from datetime import datetime, timezone
from pathlib import Path
from validar_publicacao_v932_2 import approve

ROOT=Path(__file__).resolve().parents[1]
LAB=ROOT/"laboratorio-integracao"
HISTORY=LAB/"historico-automacao-v932-5.json"
POLICY=LAB/"politica-publicacao-v932-5.json"
SNAPSHOT=LAB/"snapshots/financeiro-v932-2.json"
def read(path): return json.loads(path.read_text(encoding="utf-8-sig"))
def write(path,data):
    tmp=path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(path)
def decide(old,new,audit,dates,policy):
    before=old["data_referencia"]; after=new["data_referencia"]
    if after<before or dates["data_selecionada"]!=after or dates["data_base_anterior"]!=before or audit["data_referencia"]!=after:
        raise ValueError("Diagnósticos incompatíveis com os snapshots")
    rows=new["registros"]; rr=audit["registros"]
    sid={r["codigo_siico"] for r in rows}
    if len(rr)!=len(rows) or {r["siico"] for r in rr}!=sid or audit["total"]!=len(rows):
        raise ValueError("Auditoria incompleta")
    if any(audit.get(k) is not False for k in ("homologado","publicar")):
        raise ValueError("Auditoria não experimental")
    pending=[r["siico"] for r in rr if r["categoria"] not in ("identidade_sem_alteracao","sem_vinculo_anterior") or (r["anterior"] and not r["evidencia_cadastral_consistente"])]
    anchors=[r["siico"] for r in rr if r["cota_disponivel"] and (r["ancoras_divergentes"]>0 or r["ancoras_exatas"]==0)]
    reasons=[]
    if policy.get("publicacao_automatica_cvm") is not True: reasons.append("Política CVM desativada: revisão pendente")
    if pending: reasons.append(f"{len(pending)} vínculos cadastrais requerem revisão")
    if anchors: reasons.append(f"{len(anchors)} fundos com âncoras históricas divergentes ou sem âncora exata")
    changed=old["registros"]!=new["registros"]
    latest=dates.get("ultima_cota_identificada")
    if after==before:
        if changed:
            state="revisao_mesma_data"
            reasons.append("Registros diferentes sem avanço da data-base; revisão necessária")
        elif latest and latest>before:
            state="sem_avanco_cobertura"
            reasons.append("Existem cotas posteriores, mas a data comum segura não avançou")
        else:
            state="sem_novas_cotas"
            reasons.append("Nenhuma cota posterior localizada nos fundos monitorados")
    elif reasons:
        state="bloqueada_revisao"
    else:
        state="apta_publicacao_experimental"
    return {"decisao":state,"motivos":reasons,"data_base_anterior":before,"data_base_candidata":after,
        "ultima_cota_identificada":latest,"ultima_data_cdi":dates.get("ultima_data_cdi"),
        "cotas":new["resumo"]["data_comum"],"total":len(rows),"pendencias_cadastrais":len(pending),
        "pendencias_ancoras":len(anchors),"publicacao_autorizada":state=="apta_publicacao_experimental",
        "homologado":False}
def test():
    row={"codigo_siico":"1","candidato":{"cnpj":"1"}}
    old={"data_referencia":"2026-12-07","registros":[row],"resumo":{"data_comum":1}}
    audit={"data_referencia":"2026-12-07","total":1,"homologado":False,"publicar":False,"registros":[{"siico":"1","categoria":"identidade_sem_alteracao","anterior":row["candidato"],"evidencia_cadastral_consistente":True,"cota_disponivel":True,"ancoras_divergentes":0,"ancoras_exatas":2}]}
    dates={"data_base_anterior":"2026-12-07","data_selecionada":"2026-12-07","ultima_cota_identificada":"2026-12-07"}
    on={"publicacao_automatica_cvm":True}; off={"publicacao_automatica_cvm":False}
    assert decide(old,old,audit,dates,off)["decisao"]=="sem_novas_cotas"
    assert decide(old,old,audit,{**dates,"ultima_cota_identificada":"2026-12-08"},on)["decisao"]=="sem_avanco_cobertura"
    assert decide(old,{**old,"registros":[{**row,"cota":"2"}]},audit,dates,on)["decisao"]=="revisao_mesma_data"
    new={**old,"data_referencia":"2026-12-08"}
    a2={**audit,"data_referencia":"2026-12-08"}
    d2={**dates,"data_selecionada":"2026-12-08","ultima_cota_identificada":"2026-12-08"}
    assert decide(old,new,a2,d2,off)["decisao"]=="bloqueada_revisao"
    assert decide(old,new,a2,d2,on)["publicacao_autorizada"]
    a2["registros"][0]["ancoras_divergentes"]=1
    assert not decide(old,new,a2,d2,on)["publicacao_autorizada"]
    a2["registros"][0]["ancoras_divergentes"]=0
    a2["registros"][0]["categoria"]="id_classe_alterado"
    assert not decide(old,new,a2,d2,on)["publicacao_autorizada"]
    print("Autotestes de decisão V932.5 OK")
def prepare(root,asset):
    old=read(root/"anterior.json"); new=read(root/"candidato.json")
    approve(old,new,hashlib.sha256(asset.read_bytes()).hexdigest())
    result=decide(old,new,read(root/"diagnostico-v932-4.json"),read(root/"diagnostico-datas-v932-4.json"),read(POLICY))
    result["sha256_candidato"]=hashlib.sha256((root/"candidato.json").read_bytes()).hexdigest()
    result["sha256_anterior"]=hashlib.sha256((root/"anterior.json").read_bytes()).hexdigest()
    write(root/"decisao-v932-5.json",result)
    print(json.dumps(result,ensure_ascii=False))
def record(mode,root,outcome,collect,publish):
    entry={"versao":"932.5","run_id":int(os.environ["GITHUB_RUN_ID"]),"numero":int(os.environ["GITHUB_RUN_NUMBER"]),
        "tentativa":int(os.environ["GITHUB_RUN_ATTEMPT"]),"origem":os.environ["GITHUB_EVENT_NAME"],
        "rotina":mode,"registrado_em":datetime.now(timezone.utc).isoformat(),"workflow_sha":os.environ.get("GITHUB_WORKFLOW_SHA"),
        "resultado_tecnico":outcome,"publicou":False}
    if mode=="cvm":
        path=root/"decisao-v932-5.json"
        if outcome=="success" and path.is_file():
            d=read(path); entry.update({k:v for k,v in d.items() if k not in ("sha256_candidato","sha256_anterior")})
            if d["publicacao_autorizada"]:
                # Revalidação de integridade e política imediatamente antes da substituição.
                if read(POLICY).get("publicacao_automatica_cvm") is not True:
                    raise ValueError("Política CVM bloqueada")
                if hashlib.sha256(SNAPSHOT.read_bytes()).hexdigest()!=d["sha256_anterior"] or hashlib.sha256((root/"candidato.json").read_bytes()).hexdigest()!=d["sha256_candidato"]:
                    raise ValueError("Snapshot alterado entre decisão e publicação")
                shutil.copyfile(root/"candidato.json",SNAPSHOT)
                entry["publicou"]=True; entry["decisao"]="publicacao_financeira_experimental"
        else:
            entry["decisao"]="falha_coleta_ou_validacao"
            entry["motivos"]=["Coleta, auditoria ou validação não concluída; base anterior preservada. Consulte os logs."]
            if (root/"diagnostico-datas-v932-4.json").is_file():
                d=read(root/"diagnostico-datas-v932-4.json")
                entry.update({k:d.get(k) for k in ("ultima_cota_identificada","ultima_data_cdi")})
        s=read(SNAPSHOT);entry["data_base_publicada"]=s["data_referencia"]
    else:
        entry["coleta"]=collect;entry["etapa_publicacao"]=publish
        if collect=="success":
            c=read(root/"candidato.json");entry["indicadores_gerados_em"]=c["atualizado_em"]
            if publish=="success":
                same=hashlib.sha256((ROOT/"mercado_atual.json").read_bytes()).hexdigest()==hashlib.sha256((root/"candidato.json").read_bytes()).hexdigest()
                if not same: raise ValueError("Indicadores publicados não correspondem ao candidato")
                changed=(root/"anterior.json").read_bytes()!=(root/"candidato.json").read_bytes()
                entry["publicou"]=changed
                entry["decisao"]="indicadores_publicados" if changed else "indicadores_sem_alteracao"
            elif publish=="skipped": entry["decisao"]="indicadores_validados_sem_publicar"
            else: entry["decisao"]="falha_publicacao_indicadores"
        else: entry["decisao"]="falha_coleta_indicadores"
        entry["indicadores_publicados_em"]=read(ROOT/"mercado_atual.json")["atualizado_em"]
    h=read(HISTORY); items=h["execucoes"]
    items=[r for r in items if not (r["run_id"]==entry["run_id"] and r["tentativa"]==entry["tentativa"] and r["rotina"]==mode)]
    items.append(entry)
    h["execucoes"]=sorted(items,key=lambda r:(r["run_id"],r["tentativa"]),reverse=True)[:100]
    write(HISTORY,h);write(root/"registro-v932-5.json",entry)
    print(json.dumps(entry,ensure_ascii=False))
def main():
    p=argparse.ArgumentParser()
    p.add_argument("acao",choices=["test","decidir","registrar"])
    p.add_argument("--root",type=Path);p.add_argument("--asset",type=Path)
    p.add_argument("--rotina",choices=["cvm","indicadores"]);p.add_argument("--outcome")
    p.add_argument("--collect",default="skipped");p.add_argument("--publish",default="skipped")
    a=p.parse_args()
    if a.acao=="test": test()
    elif a.acao=="decidir": prepare(a.root,a.asset)
    else: record(a.rotina,a.root,a.outcome,a.collect,a.publish)
if __name__=="__main__": main()
