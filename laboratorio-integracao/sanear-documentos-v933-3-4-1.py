"""V933.3.4.1 — saneamento documental, sem recalcular ou publicar dados financeiros."""
import argparse, hashlib, json, re, shutil, subprocess, tempfile, unicodedata
from pathlib import Path
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, urlunsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
ROOT=Path(__file__).resolve().parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
REF="2026-12-10"
TERMS=("incorporacao","cisao","amortizacao","desdobramento","grupamento","liquidacao","transformacao","transferencia de administracao","alteracao de cnpj","reapresentacao","retificacao","sucessao","mudanca de classe")
CNPJ=re.compile(r"(?<!\d)\d{2}[.\s]?\d{3}[.\s]?\d{3}[/\s]?\d{4}[-\s]?\d{2}(?!\d)")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def normalize(t):
    return " ".join("".join(c for c in unicodedata.normalize("NFKD",t.lower()) if not unicodedata.combining(c)).split())
def digits(t):return re.sub(r"\D","",t or "")
def read(name,blob):
    raw=(ROOT/name).read_bytes()
    need(hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==blob,"Blob divergente: "+name)
    return json.loads(raw),hashlib.sha256(raw).hexdigest()
def locked(x):need(all(x.get(k) is False for k in FLAGS),"Autorizacao indevida")
def secure(url):
    p=urlsplit(url)
    need(p.scheme in ("http","https") and p.username is None and p.password is None and p.port in (None,443,80) and (p.hostname=="cvm.gov.br" or (p.hostname or "").endswith(".cvm.gov.br")),"URL fora da CVM")
    return urlunsplit(("https",p.hostname,p.path,p.query,""))
class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        need(urlsplit(newurl).scheme=="https","Redirecionamento inseguro")
        secure(newurl)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def parse_text(txt,targets):
    pages=txt.split("\f"); hits={c:[] for c in targets}; term_pages=defaultdict(list)
    for i,page in enumerate(pages,1):
        for c in {digits(x) for x in CNPJ.findall(page)} & set(targets):hits[c].append(i)
        norm=normalize(page)
        for t in TERMS:
            if re.search(r"\b"+re.escape(t)+r"\b",norm):term_pages[t].append(i)
    return hits,dict(term_pages)
def inspect(job):
    url,targets=job
    base={"link_original":url,"cnpjs_alvo":sorted(targets),"conteudo_homologado":False}
    stage="validar_url"
    try:
        target=secure(url);stage="download_https"
        with build_opener(SafeRedirect()).open(Request(target,headers={"User-Agent":"Catalogo-auditoria/933.3.4.1"}),timeout=18) as resp:
            final=resp.geturl();need(urlsplit(final).scheme=="https","Origem nao segura");secure(final)
            raw=resp.read(16*1024*1024+1)
        stage="validar_pdf";need(len(raw)<=16*1024*1024 and raw.startswith(b"%PDF"),"PDF invalido ou excessivo")
        base.update({"url_final":final,"sha256_pdf":hashlib.sha256(raw).hexdigest(),"bytes":len(raw)})
        stage="extrair_texto"
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"doc.pdf";p.write_bytes(raw)
            output=Path(tmp)/"text.txt"
            subprocess.run(["pdftotext","-layout",str(p),str(output)],capture_output=True,timeout=25,check=True)
            need(output.stat().st_size<=8*1024*1024,"Texto excessivo")
            txt=output.read_text(encoding="utf-8",errors="replace")
        stage="triar_texto"
        hits,terms=parse_text(txt,targets)
        n=len(txt.strip())
        return {**base,"sha256_texto":hashlib.sha256(txt.encode()).hexdigest(),"caracteres":n,
                "paginas_cnpj":hits,"termos_paginas":terms,"estado":"texto_insuficiente" if n<100 else "termos_para_revisao" if terms else "sem_termos_na_triagem"}
    except Exception as e:return {**base,"estado":"extracao_indisponivel","etapa_falha":stage,"erro":type(e).__name__}
def test():
    need(bool(shutil.which("pdftotext")),"pdftotext ausente; interromper antes de coletar")
    subprocess.run(["pdftotext","-v"],capture_output=True,check=True)
    h,t=parse_text("CNPJ 03.191.874/0001-61. Incorporação\fAmortização",{"03191874000161","00000000000000"})
    need(h=={"03191874000161":[1],"00000000000000":[]} and t=={"incorporacao":[1],"amortizacao":[2]},"Teste de triagem")
    for url in ("https://evil.example/doc.pdf","https://cvm.gov.br.evil.example/a","https://cvm.gov.br@evil.example/a"):
        try:secure(url)
        except ValueError:pass
        else:raise AssertionError("URL insegura aceita")
def main():
    p=argparse.ArgumentParser();p.add_argument("output",type=Path);a=p.parse_args()
    test()
    fin,fh=read("auditoria-p3-v933-3-4.json","6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
    queue,qh=read("fila-homologacao-v933-3-1.json","be11b6924989230ff8005484c08363a53b966d13")
    for x in (fin,queue):locked(x);need(x["gate"]["liberar"] is False,"Gate aberto")
    need(fin["versao"]=="933.3.4" and fin["referencia"]==REF and fin["origem"]["sha256_fila"]==qh,"Origem financeira divergente")
    need(fin["resumo"]["estados_financeiros"]=={"evidencias_financeiras_conferidas":136} and fin["calendario"]["estado"]=="conciliado_na_janela","Financeiro nao conferido")
    qi={x["siico"]:x for x in queue["fila"] if x["prioridade"]=="P3_revisao_regular"}
    fi={x["siico"]:x for x in fin["registros"]}
    need(len(qi)==len(fi)==len(fin["registros"])==136 and qi.keys()==fi.keys(),"Universo P3 divergente")
    jobs=defaultdict(set);selection={};retry={d["link"] for d in fin["triagem_documental_amostra"]}
    need(len(retry)==12,"Amostra anterior divergente")
    for sid,q in qi.items():
        f=fi[sid];locked(q);locked(f)
        need(q["cnpj"]==f["cnpj"] and q["identidade"]==f["identidade"] and not f["motivos_financeiros"],"Registro divergente "+sid)
        docs=q["documentos"]
        candidates=[d for d in docs if d["prioridade"]=="estrutura_cadastral" and d["escopo"]!="outra_subclasse" and d.get("link") and d.get("competencia") and d.get("recebimento") and d["competencia"]<=REF and d["recebimento"]<=REF]
        # One most recent structural document per fund, prefer exact subclass when documented.
        candidates.sort(key=lambda d:(d["escopo"]=="subclasse_exata",d["competencia"],d["recebimento"],d["arquivo"] or ""),reverse=True)
        chosen=candidates[0] if candidates else None
        flags=[d for d in f["documentos"]["prioritarios_ou_escopo_pendente"] if d.get("link") and d["escopo"]!="outra_subclasse"]
        tasks={d["link"] for d in flags}
        tasks.update(d["link"] for d in docs if d.get("link") in retry and d["escopo"]!="outra_subclasse")
        if chosen:tasks.add(chosen["link"])
        for url in tasks:jobs[url].add(q["cnpj"])
        selection[sid]={"estrutura_selecionada":chosen,"links_prioritarios":sorted(tasks-({chosen["link"]} if chosen else set())),"links_selecionados":sorted(tasks)}
    need(retry<=set(jobs),"Documento da amostra nao reencontrado")
    # Limited parallelism and deduplication, no retry loop or OCR.
    ordered=sorted(jobs.items(),key=lambda x:(x[0] not in retry,x[0]))
    scans={}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for i,x in enumerate(pool.map(inspect,ordered),1):
            scans[x["link_original"]]=x
            if i%20==0 or i==len(ordered):print("Documentos processados",i,"/",len(ordered),flush=True)
    rows=[]
    for sid,q in qi.items():
        s=selection[sid];f=fi[sid];d=s["estrutura_selecionada"];t=scans.get(d["link"]) if d else None
        pages=t.get("paginas_cnpj",{}).get(q["cnpj"],[]) if t else []
        hit=bool(pages) and t["estado"] in ("termos_para_revisao","sem_termos_na_triagem")
        reasons=["vinculo_juridico_comercial_e_documentos_de_contratacao_nao_homologados","revisao_documental_contextual","regressao_rollback_e_aprovacao_explicita"]
        if not hit:reasons.append("cnpj_estrutural_nao_confirmado_por_triagem")
        if any(scans[u]["estado"] not in ("termos_para_revisao","sem_termos_na_triagem") for u in s["links_selecionados"]):reasons.append("extracao_documental_pendente")
        if any(scans[u].get("termos_paginas") for u in s["links_selecionados"]):reasons.append("termos_indicativos_requerem_contexto")
        rows.append({"siico":sid,"nome":q["nome"],"cnpj":q["cnpj"],"identidade":q["identidade"],
            "financeiro":"evidencias_conferidas_v933_3_4","periodos":f["periodos"],"continuidade":f["continuidade"]["estado"],
            "documentos_associados":f["documentos"]["total"],**s,
            "cnpj_localizado_no_texto_estrutural":hit,"paginas_cnpj_estrutural":pages,
            "estado_documental":"cnpj_localizado_triagem_pendente" if hit else "vinculo_documental_a_verificar",
            "pendencias":reasons,**FLAGS})
    counts=Counter(x["estado"] for x in scans.values())
    out={"versao":"933.3.4.1","referencia_financeira":REF,"origem":{"run_auditoria_financeira":48985455284,"sha256_auditoria":fh,"sha256_fila":qh},
        "metodo":{"limite":"Triagem de texto e ocorrencia de CNPJ nao comprovam titularidade, vigencia, ausencia de eventos ou homologacao. Sem OCR. Nao recalcula cotas.",
                  "selecao":"um documento estrutural recente por P3 e documentos sinalizados, deduplicados por URL"},
        "resumo":{"total":136,"financeiro_conferido":136,"calendario_conciliado":fin["calendario"]["observadas"],
            "documentos_associados":sum(x["documentos_associados"] for x in rows),"links_selecionados":len(scans),"reteste_12":dict(Counter(scans[u]["estado"] for u in retry)),
            "triagem":dict(counts),"falhas_por_etapa":dict(Counter(x["etapa_falha"] for x in scans.values() if "etapa_falha" in x)),
            "cnpj_estrutural_localizado":sum(x["cnpj_localizado_no_texto_estrutural"] for x in rows),
            "documentos_homologados":0,"homologados":0,"liberados":0},
        "documentos":list(scans.values()),"registros":rows,"gate":{"liberar":False,"motivos":["Triagem documental nao e homologacao","Vinculo comercial, revisao contextual, regressao, rollback e aprovacao final pendentes"]},**FLAGS}
    a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("RESUMO",json.dumps(out["resumo"],ensure_ascii=False),flush=True)
if __name__=="__main__":main()
