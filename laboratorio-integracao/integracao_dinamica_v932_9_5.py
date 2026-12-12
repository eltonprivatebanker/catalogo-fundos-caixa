"""V932.9.5.1/2: preparar base dinâmica de conferência, sem publicar."""
import json
from pathlib import Path
from collections import Counter, defaultdict
from decimal import Decimal
from datetime import date
from simulacao_seletiva_v932_9_4 import read, digest, require, experimental, index, validate, PERIODS, STABLE

REPO=Path(__file__).resolve().parents[1]
CONFIG=REPO/"laboratorio-integracao/referencia-publica-v932-9-5.json"
PAYLOAD="previa-dinamica-v932-9-5.json"
MANIFEST="manifesto-dinamico-v932-9-5.json"

def write(path,data):
    temp=path.with_suffix(".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    temp.replace(path)

def baseline():
    c=read(CONFIG); experimental(c)
    require(c["modo"]=="referencia_publica_conferencia","Configuração incompatível")
    path=(REPO/c["arquivo"]).resolve()
    require(path.is_relative_to(REPO/"laboratorio-integracao/snapshots"),"Caminho de referência inválido")
    require(digest(path)==c["sha256"],"Hash da referência pública divergente")
    p=read(path);experimental(p)
    require(p["versao"]=="931.4","Versão pública incompatível")
    return c,p

def groups(rows):
    buckets=defaultdict(list)
    for r in rows:
        for p in PERIODS:
            v=r["registro_fonte"]["rentabilidades"][p]
            if v["status"]=="calculado_preliminar":
                buckets[(p,v["base"],v["fim"],str(v["cdi_pct"]),v["dias_cdi"])].append(r["siico"])
    return [{"periodo":p,"base":b,"fim":f,"cdi_pct":c,"dias_cdi":d,
             "siicos":sorted(ids),"total":len(ids)}
            for (p,b,f,c,d),ids in sorted(buckets.items())]

def reason(public,sim,public_day,checked):
    if sim["estado"]!="atualizacao_simulada": return "fora_da_fila_seletiva"
    new=sim["registro_fonte"]; proposal=sim["identidade_proposta"]
    if sim["data_snapshot_origem"]<=public_day: return "sem_avanco_da_referencia_publica"
    if not public["candidato"] or public["candidato"]!=new["candidato"] or not proposal:
        return "identidade_publica_diferente"
    if any(proposal[k]!=public["candidato"][k] for k in STABLE):
        return "identidade_financeira_diferente"
    if public["cota_data_comum"] is None or new["cota_data_comum"] is None:
        return "cota_indisponivel"
    if checked!=Decimal(public["cota_data_comum"]): return "cota_publica_nao_reproduzida"
    for p in PERIODS:
        if public["rentabilidades"][p]["status"]=="calculado_preliminar" and new["rentabilidades"][p]["status"]!="calculado_preliminar":
            return "perda_de_periodo_publico:"+p
    return None

def reconcile(public,sim,checks):
    experimental(public);experimental(sim)
    old=index(public["registros"],"codigo_siico")
    ss=index(sim["registros"],"siico")
    require(old.keys()==ss.keys() and len(old)==public["resumo"]["total"]==sim["total"],"Inventário público divergente")
    rows=[]
    for sid,o in old.items():
        s=ss[sid];experimental(o);experimental(s)
        n=s["registro_fonte"];experimental(n)
        require(o["cnpj_caixa"]==n["cnpj_caixa"] and o["nome_caixa"]==n["nome_caixa"],"Cadastro público divergente: "+sid)
        why=reason(o,s,public["data_referencia"],checks.get(sid))
        use=why is None
        row=n if use else o
        dt=s["data_snapshot_origem"] if use else public["data_referencia"]
        rows.append({"siico":sid,"estado":"avanco_simulado" if use else "referencia_publica_preservada",
                     "motivo":why,"data_snapshot_origem":dt,
                     "data_referencia_financeira":dt if row["cota_data_comum"] is not None else None,
                     "cota_publica_reproduzida":str(checks[sid]) if sid in checks else None,
                     "identidade_proposta":s["identidade_proposta"] if use else None,
                     "registro_fonte":row,"homologado":False,"publicar":False,"aplicar":False})
    return rows

def verify(public,sim,checks,rows):
    old=index(public["registros"],"codigo_siico")
    ss=index(sim["registros"],"siico")
    rr=index(rows,"siico")
    require(old.keys()==ss.keys()==rr.keys(),"Cobertura pública alterada")
    ids=[]
    for sid,o in old.items():
        r=rr[sid];s=ss[sid];experimental(r)
        why=reason(o,s,public["data_referencia"],checks.get(sid))
        use=why is None
        expected=s["registro_fonte"] if use else o
        dt=s["data_snapshot_origem"] if use else public["data_referencia"]
        require(r["registro_fonte"]==expected and r["data_snapshot_origem"]==dt and
                r["estado"]==("avanco_simulado" if use else "referencia_publica_preservada") and
                r["motivo"]==why and r["identidade_proposta"]==(s["identidade_proposta"] if use else None),"Composição inválida: "+sid)
        require(dt>=public["data_referencia"] and r["data_referencia_financeira"]==(dt if expected["cota_data_comum"] is not None else None),"Retrocesso ou data falsa")
        require(r["cota_publica_reproduzida"]==(str(checks[sid]) if sid in checks else None),"Evidência de cota alterada")
        if o["cota_data_comum"] is not None: require(expected["cota_data_comum"] is not None,"Perda de cobertura")
        identity=r["identidade_proposta"] or expected["candidato"]
        if identity: ids.append((identity["cnpj_financeiro"],identity["id_subclasse"] or ""))
        for p in PERIODS:
            x=expected["rentabilidades"][p]
            require(x["fim"]==dt,"Data do período incompatível")
            if o["rentabilidades"][p]["status"]=="calculado_preliminar":
                require(x["status"]=="calculado_preliminar","Regressão de período")
    require(len(ids)==len(set(ids)),"Identidade financeira duplicada")

def collect_public_quotes(public,sim):
    from coletor_cvm_v926 import download_month
    old=index(public["registros"],"codigo_siico")
    ids={old[s["siico"]]["candidato"]["cnpj_financeiro"] for s in sim["registros"]
         if s["estado"]=="atualizacao_simulada" and old[s["siico"]]["candidato"]}
    day=public["data_referencia"]; month=date.fromisoformat(day).strftime("%Y%m")
    series=download_month(month,ids) if ids else {}
    checks={}
    for s in sim["registros"]:
        o=old[s["siico"]];c=o["candidato"]
        if s["estado"]!="atualizacao_simulada" or not c: continue
        values=series.get(c["cnpj_financeiro"],{}).get(day,set())
        same=[q for sub,q in values if sub==(c["id_subclasse"] or "")]
        if len(same)==1 and same[0] is not None and same[0]>0: checks[s["siico"]]=same[0]
    return checks

def test(public,sim,checks,rows):
    import copy
    def reject(change):
        bad=copy.deepcopy(rows);change(bad)
        try: verify(public,sim,checks,bad)
        except ValueError: return
        raise AssertionError("Alteração inválida aceita")
    reject(lambda a:a.pop())
    reject(lambda a:a[0].update(data_snapshot_origem="1900-01-01"))
    reject(lambda a:a[0].update(publicar=True))
    reject(lambda a:a[0]["registro_fonte"].update(cota_data_comum="0"))
    advanced=next((r for r in rows if r["estado"]=="avanco_simulado"),None)
    if advanced:
        altered=dict(checks);altered.pop(advanced["siico"],None)
        rebuilt=reconcile(public,sim,altered)
        require(next(r for r in rebuilt if r["siico"]==advanced["siico"])["estado"]=="referencia_publica_preservada","Ausência de evidência não bloqueada")
    print("Autotestes V932.9.5 OK",flush=True)

def run(root):
    config,public=baseline()
    sim=read(root/"simulacao-seletiva-v932-9-4.json")
    v=read(root/"validacao-seletiva-v932-9-4.json");experimental(v)
    require(v["sha256_simulacao"]==digest(root/"simulacao-seletiva-v932-9-4.json") and v["resultado"]=="simulacao_validada","Simulação não validada")
    validate(root,sim)
    candidate=read(root/"candidato.json")
    require(public["sha256_asset"]==candidate["sha256_asset"],"Base comercial incompatível")
    checks=collect_public_quotes(public,sim)
    rows=reconcile(public,sim,checks)
    verify(public,sim,checks,rows)
    test(public,sim,checks,rows)
    summary={"total":len(rows),"estados":dict(Counter(r["estado"] for r in rows)),
             "motivos":dict(Counter(r["motivo"] for r in rows if r["motivo"])),
             "datas_financeiras":dict(Counter(r["data_referencia_financeira"] or "sem_cota" for r in rows)),
             "cotas_publicas_reproduzidas":sum(r["cota_publica_reproduzida"] is not None and Decimal(r["cota_publica_reproduzida"])==Decimal(o["cota_data_comum"]) for r,o in zip(rows,public["registros"]) if o["cota_data_comum"] is not None),
             "grupos_comparaveis":len(groups(rows))}
    payload={"versao":"932.9.5","modo":"previa_isolada_nao_consumir","homologado":False,"publicar":False,"aplicar":False,
             "referencia_publica":public["data_referencia"],"sha256_referencia_publica":config["sha256"],
             "sha256_asset":public["sha256_asset"],"sha256_simulacao":v["sha256_simulacao"],
             "resumo":summary,"grupos_comparaveis":groups(rows),"registros":rows}
    write(root/PAYLOAD,payload)
    manifest={"versao":"932.9.5","modo":"previa_isolada_nao_consumir","homologado":False,"publicar":False,"aplicar":False,
              "referencia_publica":public["data_referencia"],"sha256_referencia_publica":config["sha256"],
              "sha256_asset":public["sha256_asset"],"sha256_simulacao":v["sha256_simulacao"],
              "arquivo":PAYLOAD,"sha256":digest(root/PAYLOAD),"resumo":summary}
    write(root/MANIFEST,manifest)
    print("V932.9.5 "+json.dumps({**manifest,"sha256_manifesto":digest(root/MANIFEST)},ensure_ascii=False),flush=True)
