"""Orquestrador de laboratorio. Nao altera dados_atuais.csv nem publica cotas."""
import argparse, csv, hashlib, json, os, shutil, sys, tempfile, time, traceback
from collections import Counter
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from unittest.mock import patch
import requests
import robo_cvm_laboratorio as cvm
import auditar_cvm_mesma_data as audit
import investigar_divergencias_cvm as inv
import consolidar_auditoria_cvm as consolidate
import calcular_cdi_laboratorio as cdi

BR=ZoneInfo("America/Sao_Paulo")
def now(): return datetime.now(BR).isoformat()
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write_json(path,obj):
    temp=path.with_suffix(".tmp")
    temp.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding="utf-8")
    temp.replace(path)
def load_json(p): return json.loads(p.read_text(encoding="utf-8-sig"))
def read_csv(p,sep=","):
    with p.open(encoding="utf-8-sig",newline="") as f: return list(csv.DictReader(f,delimiter=sep))
def run_module(fn,args=()):
    previous=sys.argv
    try:
        sys.argv=["laboratorio",*args]
        fn()
    finally: sys.argv=previous
def validate_input(rows):
    required={"Fundo","CNPJ","Data Rentabilidade Ref","Cota (R$)","codfundo"}
    if not rows or not required<=set(rows[0]): raise ValueError("Base CAIXA vazia ou schema inesperado")
    if len({(r["Fundo"],cvm.norm(r["CNPJ"])) for r in rows})!=len(rows): raise ValueError("Chaves CAIXA repetidas")
    if not any(cvm.valid_cnpj(r["CNPJ"]) for r in rows): raise ValueError("Sem CNPJ valido")
    if not any(audit.br_decimal(r["Cota (R$)"]) and audit.ref(r["Data Rentabilidade Ref"]) for r in rows): raise ValueError("Sem referencia CAIXA valida")
def validate_output(rows,source):
    if len(rows)!=len(source): raise ValueError("Quantidade de registros alterada")
    if [(r["fundo_caixa"],r["cnpj"]) for r in rows]!=[(r["Fundo"],cvm.norm(r["CNPJ"])) for r in source]: raise ValueError("Vinculo CAIXA alterado")
    if any(r["homologado"]!="False" or r["publicar"]!="False" for r in rows): raise ValueError("Publicacao indevida")
    for r in rows:
        if r["grupo_triagem"]=="prioridade_exata":
            if cvm.dec(r["cota_caixa"])!=cvm.dec(r["cota_cvm_mesma_data"]) or not r["data_cota_cvm"]>r["data_comparacao"]: raise ValueError("Prioridade inconsistente")
            for p in cdi.PERIODOS:
                status=r["status_cdi_"+p]
                if status not in ("calculado_preliminar","sem_historico_fundo"): raise ValueError("CDI incompleto: "+status)
def self_test():
    cvm.self_test(); inv.self_test(); cdi.self_test()
    assert audit.compare(cvm.Decimal("100"),[("1","",None,cvm.Decimal("100"),None,"","")])[0]=="cota_concordante"
    try: validate_input([])
    except ValueError: pass
    else: raise AssertionError("Base vazia aceita")
    print("Testes do motor aprovados")
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--caixa",default="dados_atuais.csv")
    ap.add_argument("--saida",default="laboratorio-integracao")
    ap.add_argument("--self-test",action="store_true")
    args=ap.parse_args(); self_test()
    if args.self_test:return
    caixa=Path(args.caixa).resolve(); out=Path(args.saida).resolve()
    if out.name!="laboratorio-integracao":raise ValueError("Use somente laboratorio-integracao")
    out.mkdir(parents=True,exist_ok=True)
    report={"versao":1,"inicio":now(),"fim":None,"estado":"em_execucao","homologado":False,"publicar":False,"etapas":[],"run_id":os.getenv("GITHUB_RUN_ID",""),"commit_origem":os.getenv("GITHUB_SHA","")}
    cwd=Path.cwd(); started=time.monotonic()
    def stage(name,fn,report_name=None):
        entry={"nome":name,"inicio":now(),"estado":"em_execucao"};report["etapas"].append(entry)
        try:
            fn()
            if report_name:
                result=load_json(Path("laboratorio_cvm")/report_name)
                if result.get("falhas"):raise ValueError("Falhas na fonte: "+str(result["falhas"]))
                entry["resumo"]=result
            entry["estado"]="ok"
        except BaseException as e:
            entry["estado"]="falha";entry["erro"]=str(e)[:2000];raise
        finally:entry["fim"]=now()
    try:
        with tempfile.TemporaryDirectory(prefix="cvm-lab-") as tmp:
            os.chdir(tmp)
            source=Path("caixa_snapshot.csv");shutil.copyfile(caixa,source)
            report["sha256_caixa"]=digest(source)
            rows=read_csv(source);validate_input(rows)
            report["registros_caixa"]=len(rows)
            # Universo de busca atualizado pela fotografia CAIXA, nao pela lista CVM antiga.
            write_json(Path("fundos_caixa.json"),[{"nu_cnpj":r["CNPJ"],"no_fundo":r["Fundo"]} for r in rows if cvm.valid_cnpj(r["CNPJ"])])
            original_get=requests.Session.get
            cache={}
            def cached_get(session,url,*a,**kw):
                if str(url).startswith(cvm.URL.split("{}")[0]) and str(url).endswith(".zip"):
                    if url not in cache:
                        res=original_get(session,url,*a,**kw);res.raise_for_status();cache[url]=res
                    return cache[url]
                return original_get(session,url,*a,**kw)
            with patch.object(requests.Session,"get",cached_get):
                stage("Coleta CVM",lambda:run_module(cvm.main),"diagnostico_cvm.json")
                stage("Auditoria mesma data",audit.main,"diagnostico_mesma_data.json")
                stage("Investigacao de divergencias",inv.main,"diagnostico_divergencias.json")
                stage("Consolidacao",lambda:run_module(consolidate.main),"diagnostico_integracao_cvm.json")
                stage("Calculo CDI",lambda:run_module(cdi.main),"diagnostico_cdi.json")
            final=Path("laboratorio_cvm/triagem_com_cdi.csv")
            result=read_csv(final,";");validate_output(result,rows)
            report["grupos"]=dict(Counter(r["grupo_triagem"] for r in result))
            report["prioritarios"]=report["grupos"].get("prioridade_exata",0)
            report["datas_cvm_prioritarias"]=dict(Counter(r["data_cota_cvm"] for r in result if r["grupo_triagem"]=="prioridade_exata"))
            report["calculos_cdi"]=sum(r["status_cdi_"+p]=="calculado_preliminar" for r in result for p in cdi.PERIODOS)
            report["downloads_cvm_distintos"]=len(cache)
            report["sha256_triagem"]=digest(final)
            # Preserva dados bons anteriores em caso de falha. Somente triagem, nunca CSV oficial.
            tmp_out=out/"triagem_com_cdi.tmp";shutil.copyfile(final,tmp_out);tmp_out.replace(out/"triagem_com_cdi.csv")
            report["estado"]="ok"
    except BaseException as e:
        report["estado"]="falha";report["erro"]=str(e)[:2000];traceback.print_exc()
    finally:
        os.chdir(cwd);report["fim"]=now();report["duracao_segundos"]=round(time.monotonic()-started,2)
        write_json(out/"diagnostico_execucao.json",report)
        print(json.dumps({k:v for k,v in report.items() if k!="etapas"},ensure_ascii=False,indent=2))
    if report["estado"]!="ok":raise SystemExit(1)
if __name__=="__main__":main()
