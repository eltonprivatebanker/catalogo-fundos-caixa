"""Coleta SGS 12 oficial, janela do coletor diário e recorte auditável.
Não estima dias, não usa outra série e não contorna recusas HTTP.
"""
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zoneinfo import ZoneInfo
import hashlib,json,os,re,urllib.parse,urllib.request

BASE="https://api.bcb.gov.br/dados/serie/bcdata.sgs.12/dados"
MAX_BYTES=5*1024*1024
def require(condition,message):
    if not condition:raise ValueError(message)
def collect_cdi(start,end,*,opener=None,today=None,evidence_dir=None):
    today=today or datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    require(type(start) is date and type(end) is date and start<=end<=today,"Janela CDI inválida")
    # Mesmo início mensal do coletor diário; no máximo dois dias adicionais.
    # A validação utiliza EXCLUSIVAMENTE o intervalo [start,end].
    lo=start.replace(day=1)
    hi=min(today,end+timedelta(days=2))
    params={"formato":"json","dataInicial":lo.strftime("%d/%m/%Y"),"dataFinal":hi.strftime("%d/%m/%Y")}
    url=BASE+"?"+urllib.parse.urlencode(params)
    opener=opener or urllib.request.urlopen
    with opener(url,timeout=120) as response:
        u=urllib.parse.urlsplit(response.geturl())
        require(u.scheme=="https" and u.netloc=="api.bcb.gov.br" and u.path==urllib.parse.urlsplit(BASE).path and urllib.parse.parse_qs(u.query)=={k:[v] for k,v in params.items()} and not u.fragment,"Origem/consulta BCB divergente")
        raw=response.read(MAX_BYTES+1)
    require(len(raw)<=MAX_BYTES,"Resposta BCB excessiva")
    doc=json.loads(raw)
    require(isinstance(doc,list) and bool(doc),"SGS 12 sem observações")
    all_rates={}
    for row in doc:
        require(isinstance(row,dict) and isinstance(row.get("data"),str) and isinstance(row.get("valor"),str),"Registro SGS inválido")
        d=datetime.strptime(row["data"],"%d/%m/%Y").date()
        require(d.strftime("%d/%m/%Y")==row["data"] and lo<=d<=hi and d not in all_rates,"Data SGS inválida, duplicada ou fora da consulta")
        v=row["valor"]
        require(re.fullmatch(r"\d+(?:[.,]\d+)?",v) is not None,"CDI inválido")
        try:value=Decimal(v.replace(",","."))
        except InvalidOperation:raise ValueError("CDI inválido")
        require(value.is_finite() and 0<=value<1,"CDI inválido")
        all_rates[d]=value
    rates={d:v for d,v in all_rates.items() if start<=d<=end}
    require(bool(rates) and end in rates,"CDI sem a data final da prova")
    meta={"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"bytes":len(raw),"observacoes":len(rates),"observacoes_resposta":len(all_rates),"unidade":"% a.d.","serie":12,"inicio_consulta":str(lo),"fim_consulta":str(hi),"inicio_recorte":str(start),"fim_recorte":str(end)}
    target=evidence_dir or os.environ.get("RADAR_CDI_EVIDENCE_DIR")
    if target:
        target=Path(target);require(target.is_dir(),"Diretório de evidência CDI indisponível")
        (target/"sgs12-resposta-original.json").write_bytes(raw)
        (target/"sgs12-metadados.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    return rates,meta
