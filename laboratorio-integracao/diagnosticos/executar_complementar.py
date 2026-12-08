"""Executa auditorias complementares em fotografia isolada; publica apenas diagnosticos."""
import csv, json, hashlib, shutil, subprocess, sys, tempfile, os
from pathlib import Path
from datetime import datetime,timezone
from decimal import Decimal
from collections import Counter
ROOT=Path("laboratorio-integracao")
OUTPUTS=["auditoria_cadastral.json","propostas_vinculos.json","propostas_vinculos.csv","simulacao_vinculos.json","investigacao_referencia.json","pendencias_complementares.json","benchmark_revisao.json"]
def load(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def read(p,sep=","):
    with p.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f,delimiter=sep))
def norm(s):return "".join(c for c in str(s or "") if c.isdigit())
def flag(o):
    if o.get("homologado") is not False or o.get("publicar") is not False:raise ValueError("Estado inseguro")
def proposals(root,base,tri,d):
    a=load(root/"auditoria_cadastral.json");flag(a)
    if a["sha256_caixa"]!=sha(base) or a["sha256_triagem"]!=sha(tri):raise ValueError("Evidencia incompatível")
    b=read(base);t=read(tri,";")
    if len(b)!=len(t) or any((x["Fundo"],norm(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(b,t)):raise ValueError("Chaves divergentes")
    expected=[x for x in t if x["grupo_triagem"] in ("cnpj_compartilhado_caixa","cnpj_invalido")]
    if [(r["fundo"],norm(r["cnpj_atual"])) for r in a["registros"]]!=[(r["fundo_caixa"],r["cnpj"]) for r in expected]:raise ValueError("Universo cadastral divergente")
    out=[]
    for r in a["registros"]:
        flag(r)
        es=[e for e in r["candidatos"] if e.get("cota_concordante") is True]
        e=es[0] if len(es)==1 else {}
        if e and (e["situacao"]!="Em Funcionamento Normal" or e["id_subclasse"] or not r["data_caixa"] or Decimal(e["cota_mesma_data"])!=Decimal(r["cota_caixa"])):e={}
        cid=e.get("cnpj_classe","")
        out.append({"fundo":r["fundo"],"cnpj_original":norm(r["cnpj_atual"]),"codigo_caixa_original":r["codigo_caixa"],"grupo_original":r["grupo"],"data_comparacao":r["data_caixa"],"cota_caixa":r["cota_caixa"],"cnpj_proposto":cid,"id_classe":e.get("id_classe",""),"id_subclasse":e.get("id_subclasse",""),"denominacao_cvm":e.get("nome",""),"cota_cvm":e.get("cota_mesma_data",""),"similaridade":e.get("similaridade"),"benchmark_original":r["benchmark_atual"],"tipo":("confirmar_cnpj" if norm(r["cnpj_atual"])==cid else "corrigir_cnpj") if cid else "investigar","decisao":"pendente","homologado":False,"publicar":False,"aplicar":False})
    mapping={r["fundo"]:r["cnpj_proposto"] for r in out if r["cnpj_proposto"]}
    effective=[(r["Fundo"],mapping.get(r["Fundo"],norm(r["CNPJ"]))) for r in b]
    for r in out:
        r["colisoes_simuladas"]=[name for name,cid in effective if r["cnpj_proposto"] and cid==r["cnpj_proposto"] and name!=r["fundo"]]
        r["proxima_acao"]="Investigar cadastro e série" if not r["cnpj_proposto"] else "Resolver colisão remanescente" if r["colisoes_simuladas"] else "Revisar documentação e validar série completa"
    counts=Counter(r["tipo"] for r in out)
    report={"versao":1,"gerado_em":a["gerado_em"],"run_financeiro":d["run_id"],"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"sha256_cadastro_cvm":a["sha256_cadastro_cvm"],"fonte":a["fonte"],"sha256_evidencia":sha(root/"auditoria_cadastral.json"),"homologado":False,"publicar":False,"aplicar":False,"total":len(out),"propostas_cnpj":counts["corrigir_cnpj"],"confirmacoes_cnpj":counts["confirmar_cnpj"],"investigar":counts["investigar"],"sem_colisao_simulada":sum(bool(r["cnpj_proposto"] and not r["colisoes_simuladas"]) for r in out),"registros":out}
    write(root/"propostas_vinculos.json",report)
    with (root/"propostas_vinculos.csv").open("w",encoding="utf-8-sig",newline="") as f:
        fields=list(out[0]) if out else ["fundo","cnpj_original","cnpj_proposto","decisao"]
        w=csv.DictWriter(f,fieldnames=fields,delimiter=";");w.writeheader()
        for r in out:
            w.writerow({k:" | ".join(v) if isinstance(v,list) else ("'"+v if isinstance(v,str) and v.startswith(("=","+","-","@","\t","\r")) else v) for k,v in r.items()})
def benchmarks(root,base,tri,d):
    docs=load(root/"benchmark_evidencias.json");flag(docs)
    b=read(base);t=read(tri,";");p=load(root/"propostas_vinculos.json")
    byname={r["fundo"]:r for r in p["registros"]}
    known={r["fundo"]:r for r in docs["registros"]}
    output=[]
    for x,y in zip(b,t):
        name=x["Fundo"];e=known.get(name);cand=byname.get(name,{})
        row={"fundo":name,"cnpj_original":norm(x["CNPJ"]),"benchmark_original":x["Benchmark Oficial"],"codigo_original":x["codfundo"],"grupo":y["grupo_triagem"],"homologado":False,"publicar":False,"aplicar":False}
        if e and e["cnpj_original"]==row["cnpj_original"] and e["benchmark_original"]==row["benchmark_original"] and e["cnpj_documento"]==cand.get("cnpj_proposto"):
            row.update({"resultado":"divergencia_documental","evidencia":e})
        elif e:row["resultado"]="evidencia_desatualizada"
        elif y["grupo_triagem"] in ("cnpj_compartilhado_caixa","cnpj_invalido"):row["resultado"]="identidade_pendente"
        elif not x["Benchmark Oficial"] or x["Benchmark Oficial"] in ("OUTROS","NÃO SE APLICA"):row["resultado"]="referencia_indefinida"
        else:row["resultado"]="cadastro_nao_validado"
        output.append(row)
    write(root/"benchmark_revisao.json",{"versao":1,"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"sha256_documentos":sha(root/"benchmark_evidencias.json"),"run_financeiro":d["run_id"],"total":len(output),"situacoes":dict(Counter(r["resultado"] for r in output)),"homologado":False,"publicar":False,"aplicar":False,"registros":output})
def main():
    original=Path.cwd();base=original/"dados_atuais.csv";root=original/ROOT;tri=root/"triagem_com_cdi.csv";d=load(root/"diagnostico_execucao.json");flag(d)
    if d["estado"]!="ok" or d["sha256_caixa"]!=sha(base) or d["sha256_triagem"]!=sha(tri):raise ValueError("Triagem não verificada")
    report={"versao":1,"run_id":os.getenv("GITHUB_RUN_ID",""),"run_financeiro":d["run_id"],"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"inicio":datetime.now(timezone.utc).isoformat(),"estado":"falha","homologado":False,"publicar":False,"etapas":[]}
    try:
        with tempfile.TemporaryDirectory(prefix="auditoria-complementar-") as td:
            tmp=Path(td);r=tmp/ROOT;r.mkdir();shutil.copyfile(base,tmp/base.name)
            for n in ["triagem_com_cdi.csv","diagnostico_execucao.json","benchmark_evidencias.json"]:shutil.copyfile(root/n,r/n)
            for n in ["motor","diagnosticos"]:shutil.copytree(root/n,r/n,ignore=shutil.ignore_patterns("__pycache__"))
            def stage(name,action):
                print(name,flush=True);entry={"nome":name,"estado":"falha"};report["etapas"].append(entry);action();entry["estado"]="ok"
            def run(path):subprocess.run([sys.executable,str(r/path)],cwd=tmp,check=True)
            stage("Cadastro CVM",lambda:run("motor/revisar_cadastro.py"))
            stage("Propostas",lambda:proposals(r,tmp/base.name,r/tri.name,d))
            stage("Simulacao de vinculos",lambda:run("motor/simular_vinculos.py"))
            stage("Referencias",lambda:run("diagnosticos/investigar_referencia.py"))
            stage("Pendencias",lambda:run("diagnosticos/investigar_restantes.py"))
            stage("Benchmarks",lambda:benchmarks(r,tmp/base.name,r/tri.name,d))
            if sha(base)!=report["sha256_caixa"] or sha(tri)!=report["sha256_triagem"]:raise ValueError("Base mudou durante auditoria")
            report["arquivos"]={n:sha(r/n) for n in OUTPUTS}
            for n in OUTPUTS:
                if n.endswith(".json"):flag(load(r/n))
            for n in OUTPUTS:shutil.copyfile(r/n,root/(n+".tmp"))
            for n in OUTPUTS:(root/(n+".tmp")).replace(root/n)
            report["estado"]="ok"
    except Exception as e:report["erro"]=str(e);raise
    finally:
        report["fim"]=datetime.now(timezone.utc).isoformat();write(root/"diagnostico_complementar.json",report);print(json.dumps(report,ensure_ascii=False))
if __name__=="__main__":main()
