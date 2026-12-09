#!/usr/bin/env python3
"""Auditoria somente documental. Não modifica fundos.json nem dados financeiros."""
import concurrent.futures as cf
import datetime as dt
import json
import re
import subprocess
import tempfile
import urllib.parse
from pathlib import Path
import requests

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"laboratorio-integracao/auditoria_documentos_v9276.json"
MAX_BYTES=12*1024*1024
DIGITS=lambda v: re.sub(r"\D","",str(v or ""))
CODE=lambda v: DIGITS(v).lstrip("0") or "0"
TYPES={"boletim":("de_link_boletim_comercial","LAC"),"lamina":("de_link_lamina","LA")}
def valid(url,code,typ):
    try:
        p=urllib.parse.urlsplit(str(url or ""))
        return (p.scheme=="https" and p.netloc=="www.caixa.gov.br" and
                re.fullmatch(r"/downloads/aplicacao-financeira-[a-z-]+/"+typ+r"_\d+\.pdf",p.path,re.I) and
                CODE(re.search(r"_(\d+)\.pdf$",p.path,re.I).group(1))==code)
    except (AttributeError,ValueError): return False
def audit(task):
    key,typ,url,cnpj=task
    result={"url":url,"status":"unavailable","checked_at":dt.datetime.now(dt.timezone.utc).isoformat()}
    try:
        with requests.get(url,timeout=(8,20),stream=True,allow_redirects=False,
                          headers={"User-Agent":"Mozilla/5.0 (document audit)","Accept":"application/pdf"}) as r:
            result["http_status"]=r.status_code
            if r.status_code in (404,410):
                result["status"]="missing"
                return key,typ,result
            if r.status_code!=200:
                result["reason"]="HTTP "+str(r.status_code)
                return key,typ,result
            data=bytearray()
            for part in r.iter_content(65536):
                data.extend(part)
                if len(data)>MAX_BYTES:
                    result["reason"]="PDF acima do limite"
                    return key,typ,result
            if not data[:1024].lstrip().startswith(b"%PDF-"):
                result["reason"]="Resposta não identificada como PDF"
                return key,typ,result
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/"doc.pdf";path.write_bytes(data)
            p=subprocess.run(["pdftotext","-layout","-f","1","-l","5",str(path),"-"],capture_output=True,timeout=25)
            if p.returncode:
                result["reason"]="Extração de texto indisponível"
                return key,typ,result
            content=p.stdout.decode("utf-8","replace")
        cnpjs={DIGITS(x) for x in re.findall(r"(?<!\d)\d{2}\.?\s*\d{3}\.?\s*\d{3}/?\s*\d{4}-?\s*\d{2}(?!\d)",content)}
        if cnpj in cnpjs:
            result["status"]="verified"
            result["reason"]="PDF contém CNPJ esperado; atualidade não confirmada"
        else:
            result["reason"]="CNPJ esperado não encontrado no texto extraído; revisão manual necessária"
        return key,typ,result
    except Exception as e:
        result["reason"]=str(e)[:220]
        return key,typ,result
def main():
    asset=json.loads((ROOT/"fundos.json").read_text(encoding="utf-8"))
    legacy=json.loads((ROOT/"fundos_caixa.json").read_text(encoding="utf-8"))["por_cnpj"]
    tasks=[]
    for a in asset:
        code=CODE(a.get("co_siico00") or a.get("co_siico"));cnpj=DIGITS(a.get("nu_cnpj"))
        if len(cnpj)!=14 or code=="0":continue
        old=legacy.get(cnpj,{})
        matched=DIGITS(old.get("cnpj"))==cnpj and CODE(old.get("codfundo"))==code
        for typ,(field,prefix) in TYPES.items():
            url=a.get(field)
            if not valid(url,code,prefix):
                url=old.get("docs",{}).get(typ) if matched else None
            if valid(url,code,prefix):tasks.append((code+"|"+cnpj,typ,url,cnpj))
    entries={}
    with cf.ThreadPoolExecutor(max_workers=6) as pool:
        for key,typ,result in pool.map(audit,tasks):
            entries.setdefault(key,{})[typ]=result
    counts={}
    for records in entries.values():
        for r in records.values():counts[r["status"]]=counts.get(r["status"],0)+1
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps({"version":1,"generated_at":dt.datetime.now(dt.timezone.utc).isoformat(),"counts":counts,"entries":entries},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(counts,ensure_ascii=False))
if __name__=="__main__":main()
