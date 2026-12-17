"""Exporta evidencias experimentais para a central independente; nunca altera dados do catalogo."""
import argparse, hashlib, json, re, zipfile
from collections import Counter
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

FILES = ("candidato.json", "validacao-financeira-v932-9-3.json", "reconciliacao-cadastral-v932-9-2.json")
PERIODS = ("dia","mes","ano","12m")
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(data): return hashlib.sha256(data).hexdigest()
def encode(x): return (json.dumps(x,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
def valid_date(x):
    require(isinstance(x,str) and date.fromisoformat(x).isoformat()==x,"Data invalida")
    return x
def decimal(x,positive=False):
    if x is None: return None
    require(isinstance(x,str),"Valor deve ser texto decimal")
    try: d=Decimal(x)
    except InvalidOperation: raise ValueError("Decimal invalido")
    require(d.is_finite() and (not positive or d>0),"Decimal invalido")
    return x
def locked(x):
    require(all(x.get(k) is False for k in ("homologado","publicar","aplicar")),"Flags experimentais invalidas")
def indexed(rows,key):
    require(len(rows)==210,"Universo diferente de 210")
    d={str(r[key]):r for r in rows}
    require(len(d)==210 and all(re.fullmatch(r"[0-9]{1,8}",s) for s in d),"SIICO duplicado ou invalido")
    return d
def rows_from_archive(archive,run,attempt,artifact,expected,queue):
    raw=Path(archive).read_bytes()
    require(sha(raw)==expected,"Hash do ZIP divergente")
    with zipfile.ZipFile(archive) as z:
        require(all(z.namelist().count(n)==1 for n in FILES),"Artefato incompleto ou duplicado")
        require(all(z.getinfo(n).file_size<25_000_000 for n in FILES),"Arquivo muito grande")
        files={n:z.read(n) for n in FILES}
    c,v,r=(json.loads(files[n]) for n in FILES)
    for f in (c,v,r,queue): locked(f)
    ref=valid_date(c["data_referencia"]); require(v["data_referencia"]==r["data_referencia"]==ref,"Referencias divergentes")
    require(v["sha256_candidato"]==sha(files[FILES[0]]) and v["sha256_reconciliacao"]==sha(files[FILES[2]]),"Vinculo entre evidencias divergente")
    datetime.fromisoformat(c["gerado_em"])
    require(c["sha256_asset"]==r["sha256_asset"],"Base comercial divergente")
    C=indexed(c["registros"],"codigo_siico"); V=indexed(v["registros"],"siico"); R=indexed(r["registros"],"siico"); Q=indexed(queue["fila"],"siico")
    require(C.keys()==V.keys()==R.keys()==Q.keys(),"Universos divergentes")
    rows=[]
    for code,cr in C.items():
        vr,rr,qr=V[code],R[code],Q[code]
        for x in (cr,vr,rr,qr): locked(x)
        cnpj=cr["cnpj_caixa"]
        require(re.fullmatch(r"\d{14}",cnpj) and cnpj==rr["cnpj"]==qr["cnpj"],"Cadastro divergente: "+code)
        require(cr["nome_caixa"]==vr["nome"]==rr["nome"],"Nome divergente: "+code)
        fin=cr["financeiro"]; last=fin.get("ultima_cota"); d=valid_date(last["data"]) if last else None
        quota=decimal(last["cota"],True) if last else None
        require(not d or d<=ref,"Cota posterior a referencia")
        rawret=cr["rentabilidades"]; ret={}
        for period in PERIODS:
            p=rawret.get(period) or {}
            # Nao atribuir retorno calculado em data diferente a cota mais recente.
            same=quota is not None and cr.get("cota_data_comum") is not None and Decimal(cr["cota_data_comum"])==Decimal(quota) and p.get("fim")==d and p.get("status")=="calculado_preliminar"
            ret[period]=decimal(p.get("retorno_pct")) if same else None
        reasons=[]
        if not last: reasons.append(fin["status"])
        if rr.get("ancoras_divergentes",0): reasons.append("ancoras_asset_cvm_divergentes")
        if vr["estado"]!="reproduzido_experimental": reasons.append(vr["estado"])
        reasons += vr.get("motivos") or []
        identity=cr.get("candidato") or {}
        cvm=identity.get("cnpj_financeiro")
        require(cvm is None or re.fullmatch(r"\d{14}",cvm),"CNPJ candidato invalido")
        rows.append({"siico":code,"nome":cr["nome_caixa"],"cnpj":cnpj,"cnpj_cvm":cvm,
                     "data":d,"cota":quota,"retornos":ret,"triagem":vr["estado"],
                     "reconciliacao":rr["status"],"motivos":list(dict.fromkeys(reasons)),
                     "prioridade_fila":qr["prioridade"],"pendencias_fila":qr["pendencias"],
                     "ancoras_divergentes":rr["ancoras_divergentes"]})
    return {"versao":1,"modo":"conferencia_experimental","homologado":False,"publicar":False,"aplicar":False,
            "run_id":run,"tentativa":attempt,"artefato":artifact,"sha256_artefato":expected,
            "referencia":ref,"gerado_em":c["gerado_em"],"fila_origem":queue["origem"]["validado_em"],
            "total":len(rows),"cotas":sum(x["cota"] is not None for x in rows),"rows":rows,
            "estados":dict(Counter(row["triagem"] for row in rows))}
def publish(out,snap):
    out.mkdir(parents=True,exist_ok=True)
    path=out/"indice.json"; index=json.loads(path.read_bytes()) if path.exists() else {"versao":1,"snapshots":[]}
    require(index["versao"]==1,"Indice invalido")
    name=f"run-{snap['run_id']}-{snap['tentativa']}.json"; dst=out/name; data=encode(snap)
    entry={"arquivo":name,"sha256":sha(data),"referencia":snap["referencia"],"gerado_em":snap["gerado_em"],"run_id":snap["run_id"],"tentativa":snap["tentativa"],"cotas":snap["cotas"]}
    matching=[x for x in index["snapshots"] if x["arquivo"]==name]
    if matching:
        require(matching==[entry] and dst.read_bytes()==data,"Snapshot imutavel divergente")
        return
    require(not dst.exists(),"Snapshot orfao; revisar")
    for x in index["snapshots"]:
        require(re.fullmatch(r"run-\d+-\d+\.json",x["arquivo"]) and sha((out/x["arquivo"]).read_bytes())==x["sha256"],"Historico divergente")
    dst.write_bytes(data)
    index["snapshots"].append(entry)
    # Nenhuma execucao mais antiga pode substituir a referencia mais recente.
    index["snapshots"].sort(key=lambda x:(x["referencia"],x["run_id"],x["tentativa"]),reverse=True)
    path.write_bytes(encode(index))
    print(json.dumps({"total":snap["total"],"cotas":snap["cotas"],"estados":snap["estados"],"referencia":snap["referencia"]}))
def main():
    p=argparse.ArgumentParser()
    for name in ("archive","sha256","queue","output"):p.add_argument("--"+name,required=True)
    for name in ("run","attempt","artifact"):p.add_argument("--"+name,required=True,type=int)
    a=p.parse_args(); require(min(a.run,a.attempt,a.artifact)>0 and re.fullmatch(r"[a-f0-9]{64}",a.sha256),"Metadados invalidos")
    s=rows_from_archive(a.archive,a.run,a.attempt,a.artifact,a.sha256,json.loads(Path(a.queue).read_bytes()))
    publish(Path(a.output),s)
if __name__=="__main__":main()
