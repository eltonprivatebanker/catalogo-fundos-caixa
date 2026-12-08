"""Revisao cadastral independente. Sugestoes somente; nao altera a base."""
import argparse,csv,hashlib,io,json,re,unicodedata,zipfile
from collections import defaultdict,Counter
from datetime import datetime,date
from difflib import SequenceMatcher
from pathlib import Path
from zoneinfo import ZoneInfo
import requests
from robo_cvm_laboratorio import norm,valid_cnpj,read_zip,URL,dec
from auditar_cvm_mesma_data import br_decimal,ref
SOURCE="https://dados.cvm.gov.br/dados/FI/CAD/DADOS/registro_fundo_classe.zip"
BR=ZoneInfo("America/Sao_Paulo")
STOP=set("CAIXA FUNDO FUNDOS INVESTIMENTO INVESTIMENTOS EM DE DA DO DAS DOS E COTAS COTA CLASSE CLASSES SUBCLASSE FIF FIC FI FIM RF MM RESP RESPONSABILIDADE LIMITADA LIMITADO LTDA RL LP LONGO PRAZO RENDA FIXA FINANCEIRO FINANCEIRA".split())
def words(s):
    s=unicodedata.normalize("NFKD",str(s or "")).encode("ascii","ignore").decode().upper().replace("+"," PLUS")
    s=re.sub(r"\bMULTIMERCADO\b"," MM ",s)
    return tuple(x for x in re.findall(r"[A-Z0-9]+",s) if x not in STOP)
def score(a,b):
    x,y=words(a),words(b)
    if not x or not y:return 0
    if x==y:return 1
    sx,sy=set(x),set(y)
    if not sx&sy:return 0
    return .65*len(sx&sy)/len(sx|sy)+.35*SequenceMatcher(None," ".join(x)," ".join(y),autojunk=False).ratio()
def read(path,sep=","):
    with path.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f,delimiter=sep))
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def unpack(payload):
    result={}
    with zipfile.ZipFile(io.BytesIO(payload)) as z:
        for fn in ("registro_fundo.csv","registro_classe.csv","registro_subclasse.csv"):
            matches=[n for n in z.namelist() if n.rsplit("/",1)[-1].lower()==fn]
            if len(matches)!=1:raise ValueError("Arquivo ausente/duplicado: "+fn)
            raw=z.read(matches[0])
            try:s=raw.decode("utf-8-sig")
            except UnicodeDecodeError:s=raw.decode("latin1")
            rows=list(csv.DictReader(io.StringIO(s),delimiter=";"))
            needed={"Denominacao_Social","Situacao"}
            needed|= {"ID_Registro_Fundo","CNPJ_Fundo"} if fn=="registro_fundo.csv" else {"ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe"} if fn=="registro_classe.csv" else {"ID_Registro_Classe","ID_Subclasse"}
            if not rows or not needed<=set(rows[0]):raise ValueError("Schema inesperado: "+fn)
            result[fn]=rows
    return result
def registry(tables):
    fs={r["ID_Registro_Fundo"]:r for r in tables["registro_fundo.csv"]}
    classes={r["ID_Registro_Classe"]:r for r in tables["registro_classe.csv"]}
    entries=[]
    for id,c in classes.items():
        f=fs.get(c["ID_Registro_Fundo"],{})
        cid=norm(c.get("CNPJ_Classe"))
        if not valid_cnpj(cid):continue
        entries.append({"tipo":"classe","cnpj_classe":cid,"cnpj_fundo":norm(f.get("CNPJ_Fundo")),"id_classe":id,"id_subclasse":"","nome":c["Denominacao_Social"],"nome_fundo":f.get("Denominacao_Social",""),"situacao":c["Situacao"],"codigo_cvm":c.get("Codigo_CVM",""),"administrador":f.get("Administrador","")})
    byid={x["id_classe"]:x for x in entries}
    for s in tables["registro_subclasse.csv"]:
        c=byid.get(s["ID_Registro_Classe"])
        if c and s["ID_Subclasse"]:
            entries.append({**c,"tipo":"subclasse","id_subclasse":s["ID_Subclasse"],"nome":s["Denominacao_Social"],"situacao":s["Situacao"],"codigo_cvm":s.get("Codigo_CVM","")})
    return entries
def suggest(b,entries):
    cid=norm(b["CNPJ"]);name=b["Fundo"]
    out=[]
    for e in entries:
        same=bool(cid and cid==e["cnpj_classe"]);parent=bool(cid and cid==e["cnpj_fundo"])
        # Nome original do produto, nao a razao social possivelmente associada de forma incorreta.
        if not (same or parent or "CAIXA" in (e["nome"]+" "+e["nome_fundo"]+" "+e["administrador"]).upper()):continue
        sim=score(name,e["nome"])
        if not (same or parent or sim>=.48):continue
        out.append({**e,"similaridade":round(sim,5),"cnpj_atual_igual":same,"cnpj_fundo_igual":parent,"nome_normalizado_exato":bool(words(name) and words(name)==words(e["nome"]))})
    out.sort(key=lambda e:(e["nome_normalizado_exato"],e["similaridade"],e["cnpj_atual_igual"],e["cnpj_fundo_igual"],e["tipo"]=="classe"),reverse=True)
    # Nao esconde registros com o CNPJ atual, mesmo que o nome seja diferente.
    kept=out[:5]+[e for e in out[5:] if e["cnpj_atual_igual"] or e["cnpj_fundo_igual"]]
    return kept
def selftest():
    assert score("CAIXA IRF-M 1","CAIXA IRF-M 1+ ")<1
    assert score("CAIXA SEGURIDADE II","CAIXA SEGURIDADE I")<1
    assert score("CAIXA FIC FIF MAXI RF","CAIXA MAXI FUNDO DE INVESTIMENTO RENDA FIXA")==1
    assert score("ABC","XYZ")==0
def main():
    p=argparse.ArgumentParser();p.add_argument("--self-test",action="store_true");args=p.parse_args();selftest()
    if args.self_test:return
    root=Path("laboratorio-integracao");base=Path("dados_atuais.csv");tri=root/"triagem_com_cdi.csv";diag=json.loads((root/"diagnostico_execucao.json").read_text(encoding="utf-8"))
    if diag["estado"]!="ok" or diag["sha256_caixa"]!=digest(base) or diag["sha256_triagem"]!=digest(tri):raise ValueError("Triagem nao verificada")
    b,t=read(base),read(tri,";")
    if len(b)!=len(t) or any((x["Fundo"],norm(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(b,t)):raise ValueError("Chaves divergentes")
    targets=[(x,y) for x,y in zip(b,t) if y["grupo_triagem"] in ("cnpj_compartilhado_caixa","cnpj_invalido")]
    with requests.Session() as s:
        s.headers["User-Agent"]="CatalogoFundosCVM-laboratorio/1.0"
        res=s.get(SOURCE,timeout=(20,120));res.raise_for_status();tables=unpack(res.content);source_hash=hashlib.sha256(res.content).hexdigest()
        entries=registry(tables)
        candidates=[(x,y,suggest(x,entries)) for x,y in targets]
        ids={e["cnpj_classe"] for _,_,es in candidates for e in es}
        months=sorted({y["data_comparacao"][:7].replace("-","") for _,y,es in candidates if es and y["data_comparacao"]})
        history=defaultdict(set);errors={}
        for m in months:
            url=URL.format(m)
            try:
                rr=s.get(url,timeout=(20,120));rr.raise_for_status()
                rows,_=read_zip(rr.content,ids,datetime.now(BR).date(),url)
                for cid,sub,dt,q,pl,source,typ in rows:
                    if typ=="CNPJ_FUNDO_CLASSE":history[(cid,sub,dt.isoformat())].add(q)
            except Exception as e:errors[m]=str(e)
    if errors:raise ValueError("Informe diario indisponivel: "+str(errors))
    records=[]
    for x,y,es in candidates:
        qa=dec(y["cota_caixa"]);dt=y["data_comparacao"]
        for e in es:
            qs=history.get((e["cnpj_classe"],e["id_subclasse"],dt),set())
            qc=next(iter(qs)) if len(qs)==1 else None
            e["cota_mesma_data"]=str(qc) if qc is not None else ""
            e["cota_concordante"]=bool(qc is not None and qa is not None and qc==qa)
            e["diferenca_pct"]=str((qc/qa-1)*100) if qc is not None and qa is not None and qa>0 else ""
            e["evidencia"]="cota_exata" if e["cota_concordante"] else "cota_diferente" if qc is not None and qa is not None else "serie_ambigua" if len(qs)>1 else "sem_comparacao"
        es.sort(key=lambda e:(e["cota_concordante"],e["nome_normalizado_exato"],e["similaridade"]),reverse=True)
        exact=[e for e in es if e["cota_concordante"]]
        state="cota_exata_unica_revisar" if len(exact)==1 else "multiplas_cotas_exatas_revisar" if exact else "sugestao_cadastral_revisar" if es else "sem_sugestao"
        records.append({"fundo":x["Fundo"],"cnpj_atual":x["CNPJ"],"codigo_caixa":x["codfundo"],"grupo":y["grupo_triagem"],"data_caixa":dt,"cota_caixa":y["cota_caixa"],"benchmark_atual":x["Benchmark Oficial"],"situacao":state,"candidatos":es,"homologado":False,"publicar":False})
    report={"versao":1,"gerado_em":datetime.now(BR).isoformat(),"run_financeiro":diag["run_id"],"sha256_caixa":digest(base),"sha256_triagem":digest(tri),"fonte":SOURCE,"sha256_cadastro_cvm":source_hash,"registros_fonte":{k:len(v) for k,v in tables.items()},"total":len(records),"situacoes":dict(Counter(x["situacao"] for x in records)),"homologado":False,"publicar":False,"registros":records}
    path=root/"auditoria_cadastral.json";tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(path)
    print(json.dumps({k:v for k,v in report.items() if k!="registros"},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
