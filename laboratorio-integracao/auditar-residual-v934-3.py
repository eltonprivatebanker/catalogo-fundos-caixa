"""V934.3 – auditoria isolada dos 74 produtos fora do P3; nenhuma publicação."""
import argparse, copy, hashlib, json, runpy, subprocess, tempfile
from urllib.request import Request, build_opener
from urllib.parse import urlsplit
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FLAGS = dict(homologado=False, publicar=False, aplicar=False)
REF = "2026-12-14"
RUN = 49930214972
BASE_HASH = "9c72aeaf6ae5c65ce12b0c94baff9a797f7bcd15f81a9f5b6567232c3ea9b6be"
C = runpy.run_path(str(ROOT / "ciclo-seletivo-v933-5.py"))
M, R, H, Q = (C[k] for k in ("M", "R", "H", "Q"))
D = runpy.run_path(str(ROOT / "sanear-documentos-v933-3-4-1.py"))
need = M["need"]
read = C["read"]
sha = C["sha"]
index = M["index"]
locked = M["locked"]
iso = date.fromisoformat

def effective_old(row, queue, recon):
    # Preserved rows have no proposed identity. Use the existing source identity for
    # diagnostic comparisons ONLY, requiring corroboration by the historical queue
    # and the authenticated independent cadastral reconciliation.
    o = copy.deepcopy(row)
    ident = o["registro_fonte"]["candidato"]
    need(o["identidade_proposta"] is None and bool(ident), "Identidade anterior indisponivel")
    need(ident == recon["identidade_anterior"], "Identidade anterior divergente")
    need([ident["cnpj_financeiro"], ident.get("id_subclasse") or ""] == queue["identidade"], "Fila divergente")
    o["identidade_proposta"] = copy.deepcopy(ident)
    return o

def diagnose(old, new, observations, rates):
    series = {d: v for d, v in observations.items() if d <= iso(REF)}
    quotes = {d: v[0] for d, v in series.items() if len(v)==1 and v[0] is not None and v[0]>0}
    dates = sorted(quotes)
    jumps = [{"base":str(a),"fim":str(b),"retorno_pct":str((quotes[b]/quotes[a]-1)*100)}
             for a,b in zip(dates, dates[1:]) if abs((quotes[b]/quotes[a]-1)*100)>=10]
    anchors=[]
    for a in new["registro_fonte"]["asset"]["ancoras"]:
        d=iso(a["data"]); v=quotes.get(d)
        anchors.append({**a,"cvm_independente":str(v) if v is not None else None,
                        "coincide_asset":v is not None and v==Decimal(a["asset"])})
    returns={}
    for tag,row in (("anterior",old),("candidata",new)):
        d=iso(row["data_referencia_financeira"])
        returns[tag]={k:R["compare"](R["compute"](quotes,rates,d,k),row["registro_fonte"]["rentabilidades"][k])
                      for k in M["PERIODS"]}
    return {"resultado_estrito":C["verify_series"](old,new,observations,rates) or "ok",
            "cotas_observadas":len(quotes),"primeira":str(dates[0]) if dates else None,
            "ultima":str(dates[-1]) if dates else None,
            "datas_invalidas":sorted(str(d) for d in set(series)-set(quotes)),
            "lacunas":sorted(str(d) for d in rates if dates and dates[0]<=d<=iso(REF) and d not in quotes),
            "datas_extras":sorted(str(d) for d in quotes if d not in rates),
            "saltos":jumps, "ancoras":anchors, "reproducao_periodos":returns}

def inspect_context(job):
    # Same bounded HTTPS-only retrieval and text checks as the existing document
    # audit; retain excerpts in the isolated Actions artifact for contextual review.
    url, targets = job
    base = {"link_original":url,"cnpjs_alvo":sorted(targets),"conteudo_homologado":False}
    stage="validar_url"
    try:
        target=D["secure"](url);stage="download_https"
        with build_opener(D["SafeRedirect"]()).open(Request(target,headers={"User-Agent":"Catalogo-auditoria/934.3"}),timeout=18) as resp:
            final=resp.geturl()
            need(urlsplit(final).scheme=="https","Origem nao segura");D["secure"](final)
            raw=resp.read(16*1024*1024+1)
        stage="validar_pdf"
        need(len(raw)<=16*1024*1024 and raw.startswith(b"%PDF"),"PDF invalido ou excessivo")
        base.update({"url_final":final,"sha256_pdf":hashlib.sha256(raw).hexdigest(),"bytes":len(raw)})
        stage="extrair_texto"
        with tempfile.TemporaryDirectory() as tmp:
            original=Path(tmp)/"doc.pdf";original.write_bytes(raw)
            output=Path(tmp)/"text.txt"
            subprocess.run(["pdftotext","-layout",str(original),str(output)],capture_output=True,timeout=25,check=True)
            need(output.stat().st_size<=8*1024*1024,"Texto excessivo")
            txt=output.read_text(encoding="utf-8",errors="replace")
        stage="triar_texto"
        hits,terms=D["parse_text"](txt,targets)
        pages=txt.split("\f")
        selected=sorted(set([1]+[i for xs in hits.values() for i in xs]+[i for xs in terms.values() for i in xs]))[:8]
        excerpts=[{"pagina":i,"texto":" ".join(pages[i-1].split())[:3500]} for i in selected if 0<i<=len(pages)]
        return {**base,"sha256_texto":hashlib.sha256(txt.encode()).hexdigest(),"caracteres":len(txt.strip()),
                "paginas_cnpj":hits,"termos_paginas":terms,"trechos_para_revisao":excerpts,
                "estado":"texto_insuficiente" if len(txt.strip())<100 else "termos_para_revisao" if terms else "sem_termos_na_triagem"}
    except Exception as e:
        return {**base,"estado":"extracao_indisponivel","etapa_falha":stage,"erro":type(e).__name__}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("source",type=Path);parser.add_argument("output",type=Path)
    parser.add_argument("--offline",action="store_true",help="Somente conferir artefato; sem recoleta")
    args=parser.parse_args()
    src=args.source
    queue=M["read"](ROOT/"fila-homologacao-v933-3-1.json",blob="be11b6924989230ff8005484c08363a53b966d13")
    pre=M["read"](ROOT/"pre-homologacao-v933-3-3.json",blob="ed1ef148422b94c4c3cceaa4c370cebc2e192829")
    ptr=read(ROOT/"publicacao-v934/atual.json")
    need(ptr["sha256_payload"]==BASE_HASH,"Base publicada diferente da auditoria")
    public=C["checked_pointer"](ptr)
    preview=read(src/C["PN"]); manifest=read(src/C["MN"])
    reg=read(src/"registro-v932-5.json"); decision=read(src/"decisao-v932-5.json")
    raw=read(src/"candidato.json"); rec=read(src/"reconciliacao-cadastral-v932-9-2.json")
    fin=read(src/"validacao-financeira-v932-9-3.json"); sim=read(src/"simulacao-seletiva-v932-9-4.json")
    for v in (queue,pre,ptr,public,preview,manifest,raw,rec,fin,sim):locked(v)
    need(reg["run_id"]==RUN and reg["tentativa"]==1 and reg["rotina"]=="cvm" and reg["resultado_tecnico"]=="success" and reg["publicou"] is False and reg["homologado"] is False and reg["publicacao_autorizada"] is False,"Origem invalida")
    need(sha(src/C["PN"])==manifest["sha256"] and manifest["resumo"]==preview["resumo"],"Manifesto divergente")
    need(sha(src/"candidato.json")==decision["sha256_candidato"]==fin["sha256_candidato"],"Candidato alterado")
    need(sha(src/"reconciliacao-cadastral-v932-9-2.json")==fin["sha256_reconciliacao"],"Reconciliacao alterada")
    need(raw["data_referencia"]==rec["data_referencia"]==fin["data_referencia"]==REF,"Data de origem divergente")
    for k in ("referencia_publica","sha256_referencia_publica","sha256_asset"):
        need(public[k]==preview[k]==ptr[k],"Base comercial divergente")
    oi=index(public["registros"],"siico"); ni=index(preview["registros"],"siico")
    qi=index(queue["fila"],"siico"); pi=index(pre["fila"],"siico")
    ri=index(raw["registros"],"codigo_siico"); ci=index(rec["registros"],"siico"); fi=index(fin["registros"],"siico")
    need(oi.keys()==ni.keys()==qi.keys()==pi.keys()==ri.keys()==ci.keys()==fi.keys(),"Universo divergente")
    rows=[]; pairs={}; scope={}
    for sid,o in oi.items():
        if o["estado"]!="referencia_publica_preservada":continue
        q,p,n,r,c,f=qi[sid],pi[sid],ni[sid],ri[sid],ci[sid],fi[sid]
        for x in (o,q,p,n,r,c,f):locked(x)
        locked(o["registro_fonte"]);locked(n["registro_fonte"])
        need(q["cnpj"]==r["cnpj_caixa"]==c["cnpj"]==o["registro_fonte"]["cnpj_caixa"],"CNPJ divergente "+sid)
        latest=(r["financeiro"].get("ultima_cota") or {})
        row={"siico":sid,"nome":q["nome"],"cnpj":q["cnpj"],"prioridade":q["prioridade"],
             "referencia_publicada":o["data_referencia_financeira"],"referencia_previa":n["data_referencia_financeira"],
             "ultima_cota_bruta":latest.get("data"),"valor_cota_bruta":latest.get("cota"),"reconciliacao":c["status"],
             "validacao_original":f["estado"],"ancoras_exatas":c["ancoras_exatas_distintas"],
             "ancoras_divergentes":[a for a in r["asset"]["ancoras"] if a["status"]=="divergente"],
             "saltos_fila_anterior":q["saltos"],"pendencias_fila":q["pendencias"],**FLAGS}
        if not o["data_referencia_financeira"]:
            row["grupo"]="sem_cota"
            row["diagnostico"]="fii_fonte_especifica" if c["status"]=="fonte_especifica_fii" else "identidade_pendente"
        else:
            need(latest.get("data")==REF and r["cota_data_comum"],"Cota bruta divergente "+sid)
            row["grupo"]="candidata_14_12" if n["estado"]=="avanco_simulado" else "cota_bruta_14_12_ancora_pendente"
            row["diagnostico"]="pendente_recoleta_independente"
            if row["grupo"]=="candidata_14_12":
                need(p["status_tecnico"]=="pre_validado" and f["estado"]=="reproduzido_experimental","Candidato sem evidencia "+sid)
                proposed=n
            else:
                need(c["status"]=="revisao_financeira","Motivo inesperado "+sid)
                # The raw candidate is read only to diagnose its series, not to approve it.
                proposed={**n,"estado":"avanco_simulado","data_referencia_financeira":REF,
                          "registro_fonte":r,"identidade_proposta":c["identidade_proposta"]}
            try:
                old=effective_old(o,q,c)
                identity=M["reconcile_identity"](old,proposed)
                need(identity is not None and c["identidade_proposta"]==proposed["identidade_proposta"],"Identidade nao conciliada")
                row["reconciliacao_diagnostica"]=identity
                row["triagem_estrita"]=C["screen"](old,proposed,True) or "ok"
                pairs[sid]=(old,proposed)
            except (ValueError,KeyError,TypeError) as ex:
                row["triagem_estrita"]="identidade_ou_registro_divergente"
                row["detalhe_triagem"]=str(ex)
            scope[sid]=q
        rows.append(row)
    groups=Counter(r["grupo"] for r in rows)
    need(groups=={"candidata_14_12":43,"cota_bruta_14_12_ancora_pendente":25,"sem_cota":6},"Escopo inesperado")
    evidence={};sources=[]; doc_scan={}; error=None
    if not args.offline:
        if pairs:
            obs,rates,evidence=C["collect"](list(pairs.values()))
            for row in rows:
                sid=row["siico"]
                if sid not in pairs: continue
                row["serie_independente"]=diagnose(*pairs[sid],obs.get(sid,{}),rates)
                row["diagnostico"]=row["serie_independente"]["resultado_estrito"]
        # Refresh the CVM document index for the exact commercial CNPJ, keep prior
        # documents as separate evidence, never infer lack of events from no hits.
        try:
            docs,sources=H["event_scan"](
                {"registros":[{"cnpj_comercial":q["cnpj"],"siico":sid} for sid,q in scope.items()]},
                {"registros":[]})
            jobs=defaultdict(set)
            for row in rows:
                sid=row["siico"]
                if sid not in scope:continue
                q=scope[sid]; jumps=row.get("serie_independente",{}).get("saltos",q["saltos"])
                fresh=[Q["classify"]({**q,"saltos_triagem_10pct":jumps},e,iso("2025-11-04"),iso(REF)) for e in docs[sid]]
                priority=[d for d in (*q["documentos"],*fresh) if d["prioridade"].startswith("alta_") and d["escopo"]!="outra_subclasse" and d.get("link")]
                links=sorted({d["link"] for d in priority})
                row["documentos_prioritarios"]=priority
                row["links_prioritarios"]=links
                row["metadados_recoletados"]=len(fresh)
                # P2 first. All detected links remain in the report even if text cannot be obtained.
                if q["prioridade"]=="P2_documento_prioritario":
                    for url in links: jobs[url].add(q["cnpj"])
            D["test"]()
            need(len(jobs)<=100,"Escopo documental excedeu 100 documentos: revisar manualmente")
            with ThreadPoolExecutor(max_workers=4) as pool:
                for result in pool.map(inspect_context,sorted(jobs.items())):
                    doc_scan[result["link_original"]]=result
        except Exception as ex:
            error=type(ex).__name__+": "+str(ex)[:250]
    summary={"total":len(rows),"grupos":dict(groups),"prioridades":dict(Counter(r["prioridade"] for r in rows)),
             "triagem_estrita":dict(Counter(r.get("triagem_estrita","sem_cota") for r in rows)),
             "series_independentes":dict(Counter(r.get("serie_independente",{}).get("resultado_estrito","nao_executada") for r in rows)),
             "documentos_p2":dict(Counter(d["estado"] for d in doc_scan.values())),
             "liberados":0}
    result={"versao":"934.3","modo":"auditoria_residual_sem_publicacao","origem":{"run":RUN,"artefato":17060700807,"sha256_payload_publicado":BASE_HASH,"sha256_candidato":sha(src/"candidato.json")},
            "referencia":REF,"coletado_em":datetime.now(timezone.utc).isoformat(),"offline":args.offline,
            "resumo":summary,"evidencias":evidence,"fontes_eventos":sources,"erro_documental":error,
            "documentos_p2":list(doc_scan.values()),"registros":rows,
            "gate":{"liberar":False,"motivo":"Evidencia financeira e documental deve ser verificada por fundo; triagem nao equivale a homologacao."},**FLAGS}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("V934.3 RESUMO",json.dumps(summary,ensure_ascii=False),flush=True)
    if error:print("V934.3 DOCUMENTOS",error,flush=True)

if __name__=="__main__":main()
