"""V933.1.2: conferência externa, somente leitura, sem homologação."""
import csv, io, json, hashlib, zipfile, urllib.request, sys, re
from decimal import Decimal, InvalidOperation
from collections import defaultdict, Counter
from pathlib import Path
from datetime import datetime, timezone
BASE="https://dados.cvm.gov.br/dados/FI/"
from rede_financeira_resiliente import retry_source

@retry_source("CVM/auditoria")
def download(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Catalogo-auditoria/933.1.2"}),timeout=120) as r:
        if not r.geturl().startswith(BASE): raise ValueError("Origem inesperada")
        data=r.read(80*1024*1024+1)
        if len(data)>80*1024*1024: raise ValueError("Arquivo excessivo")
        meta={"url":url,"sha256":hashlib.sha256(data).hexdigest(),"last_modified":r.headers.get("Last-Modified"),"bytes":len(data)}
    return zipfile.ZipFile(io.BytesIO(data)),meta
def rows(z,member):
    with z.open(member) as f:
        reader=csv.DictReader(io.TextIOWrapper(f,encoding="latin-1"),delimiter=";")
        for row in reader: yield {k.strip().lower():v.strip() for k,v in row.items() if k and v is not None}
def digits(s): return re.sub(r"\D","",s or "")
def value(row,*keys):
    return next((row[k] for k in keys if row.get(k)),None)
def decimal(v):
    try:
        d=Decimal(str(v).replace(",","."))
        return d if d.is_finite() else None
    except InvalidOperation: return None
def compare(asset,old,official):
    a,b=decimal(asset),decimal(old)
    if len(official)!=1: return "ausente" if not official else "ambiguo"
    c=next(iter(official))
    if a is None or b is None: return "evidencia_incompleta"
    if c==a and c==b:return "ambas_coincidem"
    if c==a:return "cvm_atual_coincide_asset"
    if c==b:return "divergencia_reproduzida"
    return "cvm_atual_diferente_de_ambas"
def conferir_ancora(a,found,identity):
    # CNPJ e data não bastam quando existem subclasses. Nunca escolher por valor.
    sub=(identity or {}).get("id_subclasse") or ""
    selected=[y for y in found if (value(y["row"],"id_subclasse") or "")==sub] if identity else []
    other=[y for y in found if (value(y["row"],"id_subclasse") or "")!=sub]
    vals={decimal(value(y["row"],"vl_quota")) for y in selected}
    vals.discard(None)
    status=compare(a["asset"],a["cvm"],vals) if len(selected)==1 else ("ambiguo" if len(selected)>1 else "ausente")
    if not identity: status="identidade_pendente"
    asset=decimal(a["asset"])
    matches=[value(y["row"],"id_subclasse") for y in other if asset is not None and decimal(value(y["row"],"vl_quota"))==asset]
    return {"data":a["data"],"asset":a["asset"],"cvm_anterior":a["cvm"],"id_subclasse_esperada":sub or None,"status":status,"asset_coincide_outra_subclasse":bool(matches),"outras_subclasses_com_cota_asset":matches,"evidencias_selecionadas":selected,"evidencias":found}
def main():
    p=json.loads(Path(sys.argv[1]).read_text())
    if p.get("versao")!="933.1.1" or any(p.get(k) is not False for k in ("homologado","publicar","aplicar")): raise ValueError("Origem inválida")
    targets=p["registros"]
    ids={digits(x["cnpj"]) for x in targets}
    wanted={(digits(x["cnpj"]),a["data"]) for x in targets for a in x["ancoras_divergentes"]}
    sources=[];daily=defaultdict(list);cad=defaultdict(list)
    for month in sorted({d[:7].replace("-","") for _,d in wanted}):
        z,m=download(BASE+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(m)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in rows(z,member):
                    c=digits(value(row,"cnpj_fundo_classe","cnpj_fundo"));d=value(row,"dt_comptc")
                    if (c,d) in wanted:daily[c,d].append({"member":member,"row":row})
    z,m=download(BASE+"CAD/DADOS/registro_fundo_classe.zip");sources.append(m)
    subclasses=defaultdict(list)
    with z:
        members=[m for m in z.namelist() if m.lower().endswith(".csv")]
        for member in members:
            if Path(member).name.lower() not in ("registro_classe.csv","registro_fundo.csv"):continue
            for row in rows(z,member):
                c=digits(value(row,"cnpj_classe","cnpj_fundo","cnpj_fundo_classe","cnpj"))
                if c in ids:cad[c].append({"member":member,"row":row})
        classids={value(y["row"],"id_registro_classe") for records in cad.values() for y in records if Path(y["member"]).name.lower()=="registro_classe.csv"}
        for member in members:
            if Path(member).name.lower()!="registro_subclasse.csv":continue
            for row in rows(z,member):
                k=value(row,"id_registro_classe")
                if k and k in classids:subclasses[k].append({"member":member,"row":row})
    out=[]
    for x in targets:
        c=digits(x["cnpj"]);checks=[]
        identity=x["identidade_original"] or x["identidade_proposta"]
        for a in x["ancoras_divergentes"]:
            checks.append(conferir_ancora(a,daily[c,a["data"]],identity))
        classes=[y for y in cad[c] if Path(y["member"]).name.lower()=="registro_classe.csv"]
        subs=[y for cl in classes for y in subclasses[value(cl["row"],"id_registro_classe")]]
        expected=(identity or {}).get("id_subclasse")
        matching=[y for y in subs if value(y["row"],"id_subclasse")==expected] if expected else []
        out.append({"siico":x["siico"],"cnpj":c,"status_preliminar":x["status"],"identidade_original":x["identidade_original"],"identidade_proposta":x["identidade_proposta"],"cadastro_atual":cad[c],"subclasses_atual":subs,"subclasse_esperada_encontrada":len(matching)==1 if expected else None,"ancoras":checks,"homologado":False})
    print(json.dumps({"versao":"933.1.2.1","coletado_em":datetime.now(timezone.utc).isoformat(),"origem":p["origem"],"fontes":sources,"resumo":{"total":len(out),"produtos_com_cadastro_atual":sum(bool(x["cadastro_atual"]) for x in out),"cnpjs_distintos":len(ids),"ancoras_asset_outra_subclasse":sum(a["asset_coincide_outra_subclasse"] for x in out for a in x["ancoras"]),"ancoras":dict(Counter(a["status"] for x in out for a in x["ancoras"]))},"registros":out,"homologado":False,"publicar":False,"aplicar":False},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
