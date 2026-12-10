"""V932.6 — investigação independente de pendências; somente artefato, sem publicação."""
import argparse,csv,hashlib,io,json,sys,urllib.request,zipfile
from collections import defaultdict
from datetime import date,datetime,timezone,timedelta
from decimal import Decimal
from pathlib import Path

def load(p): return json.loads(p.read_text(encoding="utf-8-sig"))
def num(x):
    try:
        v=Decimal(str(x))
        return v if v.is_finite() and v>0 else None
    except Exception: return None
def compare(anchor,series,sub):
    day=anchor["data"]; asset=num(anchor["asset"])
    values=series.get(day,set())
    exact=[q for s,q in values if s==sub]
    same=exact[0] if len(exact)==1 and exact[0] is not None and exact[0]>0 else None
    matches=[]
    if asset is not None:
        for d,v in sorted(series.items()):
            if abs((date.fromisoformat(d)-date.fromisoformat(day)).days)>5: continue
            q=[q for s,q in v if s==sub]
            if len(q)==1 and q[0]==asset: matches.append(d)
    return {"data":day,"asset":anchor["asset"],"cvm_mesma_data":str(same) if same is not None else None,
        "diferenca_pct":str((same/asset-1)*100) if same is not None and asset is not None else None,
        "status":"exata" if same is not None and same==asset else "divergente" if same is not None and asset is not None else "sem_cota_unica_valida",
        "datas_proximas_com_valor_exato":matches}
def fii_rows(raw,ids):
    rows={x:[] for x in ids}; schemas=[]
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        for m in z.infolist():
            if not m.filename.lower().endswith(".csv"): continue
            if m.file_size>100*1024*1024: raise ValueError("CSV FII excessivo")
            b=z.read(m)
            try: content=b.decode("utf-8-sig")
            except UnicodeDecodeError: content=b.decode("latin-1")
            rd=csv.DictReader(io.StringIO(content),delimiter=";")
            fields=set(rd.fieldnames or [])
            if "Valor_Patrimonial_Cotas" not in fields: continue
            keys=[k for k in ("CNPJ_Fundo","CNPJ_Classe","CNPJ_Fundo_Classe","CNPJ_FUNDO_CLASSE") if k in fields]
            if not keys or "Data_Referencia" not in fields:
                raise ValueError("Esquema FII desconhecido: "+m.filename)
            schemas.append(m.filename)
            for r in rd:
                c={''.join(x for x in str(r.get(k) or '') if x.isdigit()) for k in keys}
                for ident in c & ids:
                    # Conservar reapresentações separadas. Não calcular retornos.
                    rows[ident].append({"arquivo":m.filename,**{k:r.get(k) for k in keys+["Data_Referencia","Versao","Valor_Patrimonial_Cotas","Patrimonio_Liquido","Cotas_Emitidas","Quantidade_Cotas_Emitidas","Denominacao_Social"] if k in fields}})
    if not schemas: raise ValueError("Campo patrimonial não encontrado")
    return rows,schemas
def test():
    s={"2026-11-17":{("",Decimal("1.1"))},"2026-11-16":{("",Decimal("1.0"))}}
    x=compare({"data":"2026-11-17","asset":"1.0"},s,"")
    assert x["status"]=="divergente" and x["datas_proximas_com_valor_exato"]==["2026-11-16"]
    assert compare({"data":"2026-11-17","asset":"1.0"},s,"A")["status"]=="sem_cota_unica_valida"
    f=io.BytesIO()
    with zipfile.ZipFile(f,"w") as z: z.writestr("teste.csv","CNPJ_Fundo;Data_Referencia;Versao;Valor_Patrimonial_Cotas\n12.345.678/0001-90;2026-11-30;1;10\n")
    r,_=fii_rows(f.getvalue(),{"12345678000190"})
    assert len(r["12345678000190"])==1
    print("Autotestes V932.6 OK")
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--base",type=Path);p.add_argument("--output",type=Path);p.add_argument("--self-test",action="store_true")
    a=p.parse_args()
    if a.self_test: test();return
    from coletor_cvm_v926 import download_month,URL
    from auditoria_cadastro_cvm_v931_1 import download,read_registry,audit,ROOT,historical_snapshot
    base=load(a.base); raw=(ROOT/"fundos.json").read_bytes()
    if hashlib.sha256(raw).hexdigest()!=base["sha256_asset"]: raise ValueError("Asset divergente do snapshot")
    prior,_=historical_snapshot()
    cadastral={r["codigo_siico"]:r for r in audit(json.loads(raw),read_registry(download()),prior)}
    target=[r for r in base["registros"] if r["cota_data_comum"] is None or any(x["status"]=="divergente" for x in r["asset"]["ancoras"])]
    fi=[r for r in target if (r.get("candidato") or {}).get("tipo_fundo")!="FII"]
    ids={r["cnpj_caixa"] for r in fi}
    dates={date.fromisoformat(x["data"])+timedelta(days=i) for r in fi for x in r["asset"]["ancoras"] for i in (-5,0,5)}
    today=datetime.now(timezone.utc).date()
    months=sorted({d.strftime("%Y%m") for d in dates if d<=today}|{today.strftime("%Y%m")})
    series=defaultdict(lambda:defaultdict(set))
    for month in months:
        print("CVM diário",month,flush=True)
        for c,ds in download_month(month,ids).items():
            for d,vals in ds.items(): series[c][d].update(vals)
    records=[]
    for r in target:
        sid=r["codigo_siico"]; c=r["cnpj_caixa"]; old=r.get("candidato")
        reg=cadastral[sid]
        classes=[{k:x.get(k) for k in ("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao","Tipo_Classe")} for x in reg["classes_cvm"] if x["CNPJ_Classe"]==c]
        unique=list({json.dumps(x,sort_keys=True):x for x in classes}.values())
        rec={"siico":sid,"nome":r["nome_caixa"],"cnpj":c,"situacao_anterior":r["status"],"classe_anterior":old,"classes_cvm_atuais":unique,"homologado":False,"publicar":False}
        if (old or {}).get("tipo_fundo")!="FII":
            # Sem vínculo aprovado, a busca de classe sem subclasse é apenas evidência bruta.
            sub=(old or {}).get("id_subclasse") or ""
            ss=series[c]
            rec["ancoras"]=[compare(x,ss,sub) for x in r["asset"]["ancoras"]]
            rec["ultima_cota_experimental"]=next(({"data":d,"cota":str(q[0])} for d,vals in sorted(ss.items(),reverse=True) if d<=today.isoformat() and len(q:=[v for s,v in vals if s==sub])==1 and q[0] is not None and q[0]>0),None)
            rec["sem_vinculo_aprovado"]=old is None
        records.append(rec)
    fii_ids={r["cnpj_caixa"] for r in target if (r.get("candidato") or {}).get("tipo_fundo")=="FII"}
    fii_source="https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_"+str(today.year)+".zip"
    try:
        req=urllib.request.Request(fii_source,headers={"User-Agent":"catalogo-fundos-caixa-lab/932.6"})
        with urllib.request.urlopen(req,timeout=120) as response: data=response.read(30*1024*1024+1)
        if len(data)>30*1024*1024: raise ValueError("Arquivo FII excessivo")
        frows,schemas=fii_rows(data,fii_ids)
        fii={"status":"coleta_experimental","fonte":fii_source,"sha256":hashlib.sha256(data).hexdigest(),"arquivos":schemas,"registros":frows,"tipo_valor":"patrimonial mensal; não é cotação de bolsa nem rentabilidade diária"}
    except Exception as e:
        fii={"status":"falha_coleta_fii","fonte":fii_source,"erro":str(e),"registros":{}}
    out={"versao":"932.6","gerado_em":datetime.now(timezone.utc).isoformat(),"homologado":False,"publicar":False,"data_base_snapshot":base["data_referencia"],"total_investigados":len(records),"fonte_diaria":URL,"meses":months,"registros":records,"fii":fii}
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"investigados":len(records),"fii_status":fii["status"],"fii_registros":{k:len(v) for k,v in fii["registros"].items()},"publicar":False},ensure_ascii=False))
if __name__=="__main__":main()
