"""V933.3.4: evidence-based P3 audit, read-only financial inputs."""
import argparse, hashlib, json, runpy, re, subprocess, tempfile, urllib.request, unicodedata
from pathlib import Path
from datetime import date
from decimal import Decimal, localcontext
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
END=date(2026,12,10)
OLD=date(2026,12,9)
TOL=Decimal("0.0000001")
R=runpy.run_path(str(ROOT/"reconstruir-financeiro-v933-2.py"))
H=runpy.run_path(str(ROOT/"homologar-v933-3.py"))
Q=runpy.run_path(str(ROOT/"fila-homologacao-v933-3-1.py"))
A=runpy.run_path(str(ROOT/"reauditar-v933-2-1.py"))
def need(ok,msg):
    if not ok:raise ValueError(msg)
def read(path,sha=None):
    raw=path.read_bytes(); h=hashlib.sha256(raw).hexdigest()
    need(sha is None or h==sha,"Hash divergente: "+str(path))
    return json.loads(raw),h
def ix(rows,key):
    d={str(x[key]):x for x in rows};need(len(d)==len(rows)==210,"Universo invalido");return d
def locked(x):
    need(all(x.get(k) is False for k in FLAGS),"Autorizacao indevida")
def continuity(quotes,rates,start,end):
    if not quotes:return {"estado":"sem_serie","lacunas":[],"extras":[],"saltos":[]}
    first=min(quotes)
    missing=sorted(d.isoformat() for d in rates if max(start,first)<=d<=end and d not in quotes)
    extras=sorted(d.isoformat() for d in quotes if d not in rates)
    jumps=[]
    for a,b in zip(sorted(quotes),sorted(quotes)[1:]):
        ret=(quotes[b]/quotes[a]-1)*100
        if abs(ret)>=10:jumps.append({"base":a.isoformat(),"fim":b.isoformat(),"retorno_pct":str(ret)})
    return {"estado":"continua_na_janela_observada" if not missing and not extras and end in quotes else "revisar",
            "primeira_cota_observada":first.isoformat(),"ultima_cota":max(quotes).isoformat(),
            "observacoes":len(quotes),"lacunas":missing,"extras":extras,"saltos":jumps}
def compare_period(new,old,first):
    if new["status"]==old["status"]=="calculado_preliminar":
        if any(new.get(k)!=old.get(k) for k in ("base","fim","dias_cdi")):return "intervalo_divergente"
        return "reproduzido" if all(abs(Decimal(new[k])-Decimal(old[k]))<=TOL for k in ("retorno_pct","cdi_pct","percentual_cdi")) else "valor_divergente"
    if old["status"]=="historico_insuficiente" and new["status"]=="historico_insuficiente" and old.get("base") and first and date.fromisoformat(old["base"])<first:
        return "base_anterior_primeira_cota_observada"
    return "indisponibilidade_revisar"
def calendar(rates,prev,start):
    c=H["calendar_check"]({"inicio_janela":start.isoformat(),"referencia_comum":END.isoformat(),"cdi_diario":[[d.isoformat(),str(v)] for d,v in sorted(rates.items())]})
    prior={date.fromisoformat(d):Decimal(v) for d,v in prev["cdi_diario"]}
    changes=[d.isoformat() for d,v in prior.items() if rates.get(d)!=v]
    extra=set(c["extras"])
    evidence=[]
    for d in sorted(extra):
        e=Q["DI_EVIDENCE"].get(d)
        if not e:continue
        with localcontext() as ctx:
            ctx.prec=40
            pct=((1+Decimal(e["taxa_aa"])/100)**(Decimal(1)/252)-1)*100
        if abs(pct-rates[date.fromisoformat(d)])<=Decimal("0.0000005"):
            evidence.append(d)
    unexplained=sorted(extra-set(evidence))
    ok=not c["ausentes"] and not unexplained and not changes and END in rates
    return {**c,"estado":"conciliado_na_janela" if ok else "revisar","esperadas_ajustadas":c["esperadas"]+len(evidence),
            "extras_documentadas":evidence,"extras_nao_explicadas":unexplained,"taxas_anteriores_alteradas":changes,
            "limite":"Calendario B3 e excecoes documentadas; nao certificacao independente de todos os valores DI."}
def keydoc(d):
    return (d.get("arquivo") or "",d.get("tipo") or "",d.get("competencia") or "",d.get("recebimento") or "",d.get("escopo") or "")
def inspect_document(doc):
    # Bounded text triage, never approval; no OCR and no external non-CVM host.
    from urllib.parse import urlparse
    link=doc.get("link") or ""
    def allowed(u):
        p=urlparse(u);return p.scheme in ("http","https") and (p.hostname=="cvm.gov.br" or (p.hostname or "").endswith(".cvm.gov.br"))
    out={"arquivo":doc.get("arquivo"),"link":link,"conteudo_revisado":False}
    if not allowed(link):return {**out,"estado":"link_nao_permitido"}
    class SafeRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,req,fp,code,msg,headers,newurl):
            if not allowed(newurl):raise ValueError("redirecionamento fora CVM")
            return super().redirect_request(req,fp,code,msg,headers,newurl)
    try:
        with urllib.request.build_opener(SafeRedirect()).open(urllib.request.Request(link,headers={"User-Agent":"Catalogo-auditoria/933.3.4"}),timeout=20) as r:
            need(allowed(r.geturl()),"origem invalida");raw=r.read(16*1024*1024+1)
        need(len(raw)<=16*1024*1024 and raw.startswith(b"%PDF"),"PDF invalido ou excessivo")
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"doc.pdf";p.write_bytes(raw)
            proc=subprocess.run(["pdftotext","-layout",str(p),"-"],capture_output=True,timeout=20,check=True)
        txt=proc.stdout.decode("utf-8",errors="replace")
        norm="".join(c for c in unicodedata.normalize("NFKD",txt.lower()) if not unicodedata.combining(c))
        terms=[t for t in ("incorporacao","cisao","amortizacao","desdobramento","grupamento","liquidacao","transformacao","transferencia de administracao","alteracao de cnpj","reapresentacao","retificacao") if re.search(r"\b"+re.escape(t)+r"\b",norm)]
        return {**out,"sha256_pdf":hashlib.sha256(raw).hexdigest(),"caracteres":len(txt.strip()),
                "termos_triagem":terms,"estado":"texto_insuficiente" if len(txt.strip())<100 else "termos_para_revisao" if terms else "sem_termo_na_triagem"}
    except Exception as e:return {**out,"estado":"extracao_indisponivel","erro":type(e).__name__}
def main():
    p=argparse.ArgumentParser();p.add_argument("daily",type=Path);p.add_argument("old",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    pre,ph=read(ROOT/"pre-homologacao-v933-3-3.json")
    queue,qh=read(ROOT/"fila-homologacao-v933-3-1.json",pre["origem"]["sha256_fila"])
    candidate,ch=read(a.daily/"candidato.json",pre["origem"]["sha256_candidato"])
    previous,rh=read(a.old/"reconstrucao.json","ec6054b6b4524b3bc121cba468acc6e395a038239868945b459c6ca7e69300fc")
    conf,eh=read(a.old/"conferencia.json","257d6f324be69e9c0c6a802ebe8c44c346167c84a0020b718edb0aff73d03c29")
    for x in (pre,queue,candidate,previous,conf):locked(x)
    need(pre["origem"]["run_id"]==48952947120 and candidate["data_referencia"]==END.isoformat() and previous["referencia_comum"]==OLD.isoformat(),"Datas divergentes")
    need(previous["origem"]==conf["origem"],"Origens anteriores divergentes")
    pi,qi,ci,ri=ix(pre["fila"],"siico"),ix(queue["fila"],"siico"),ix(candidate["registros"],"codigo_siico"),ix(previous["registros"],"siico")
    need(pi.keys()==qi.keys()==ci.keys()==ri.keys(),"Inventario divergente")
    ids=[s for s,x in pi.items() if x["triagem"]=="P3_candidato_pre_validado"]
    need(len(ids)==136 and all(qi[s]["prioridade"]=="P3_revisao_regular" for s in ids),"P3 divergente")
    wanted={}
    for s in ids:
        for x in (pi[s],qi[s],ci[s],ri[s]):locked(x)
        ident=pi[s]["identidade_proposta_apenas_evidencia"]
        key=(ident["cnpj_financeiro"],ident.get("id_subclasse") or "")
        need(key==tuple(qi[s]["identidade"])==tuple(ri[s]["identidade"]) and key[0]==ci[s]["cnpj_caixa"],"Identidade divergente "+s)
        need(key not in wanted,"Identidade duplicada");wanted[key]=s
    start=date.fromisoformat(previous["inicio_janela"])
    rates,bc=R["official_cdi"](start,END)
    cal=calendar(rates,previous,start)
    obs=defaultdict(lambda:defaultdict(list));sources=[]
    cnpjs={k[0] for k in wanted}
    for m in R["months"](start,END):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+m+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in R["rows"](z,member):
                    c=R["digits"](R["value"](row,"cnpj_fundo_classe","cnpj_fundo"))
                    if c not in cnpjs:continue
                    key=(c,R["value"](row,"id_subclasse") or "")
                    if key not in wanted:continue
                    d=date.fromisoformat(R["value"](row,"dt_comptc"))
                    if start<=d<=END:obs[wanted[key]][d].append(R["decimal"](R["value"](row,"vl_quota")))
        print("CVM",m,flush=True)
    events,eventmeta=H["event_scan"](previous,conf)
    result=[];docs_to_scan={}
    for s in ids:
        q=qi[s];c=ci[s];old=ri[s];series=obs[s]
        invalid=sorted(d.isoformat() for d,v in series.items() if len(v)!=1 or v[0] is None or v[0]<=0)
        quotes={d:v[0] for d,v in series.items() if len(v)==1 and v[0] is not None and v[0]>0}
        previous_quotes={date.fromisoformat(d):Decimal(v) for d,v in old["serie_cvm"]}
        changed=[d.isoformat() for d,v in previous_quotes.items() if quotes.get(d)!=v]
        inserted=sorted(d.isoformat() for d in quotes if d<=OLD and d not in previous_quotes)
        con=continuity(quotes,rates,start,END)
        calc={p:R["compute"](quotes,rates,END,p) for p in R["PERIODS"]}
        first=min(quotes) if quotes else None
        periods={p:compare_period(calc[p],c["rentabilidades"][p],first) for p in R["PERIODS"]}
        anchors=c["asset"]["ancoras"]
        anchor_checks=[{"data":x["data"],"asset":x["asset"],"coincide":quotes.get(date.fromisoformat(x["data"]))==Decimal(x["asset"])} for x in anchors]
        exact=sum(x["coincide"] for x in anchor_checks)
        newdocs=[Q["classify"]({**q,"saltos_triagem_10pct":con["saltos"]},e,start,END) for e in events[s]]
        oldkeys={keydoc(d) for d in q["documentos"]};newkeys={keydoc(d) for d in newdocs}
        added=[d for d in newdocs if keydoc(d) not in oldkeys]
        flagged=[d for d in newdocs if d["prioridade"].startswith("alta_") or d["prioridade"] in ("escopo_pendente","fora_janela_revisar","tipo_nao_classificado")]
        for d in added+flagged:
            if d["escopo"]!="outra_subclasse" and d.get("link"):docs_to_scan.setdefault(d["link"],d)
        reasons=[]
        if cal["estado"]!="conciliado_na_janela":reasons.append("calendario")
        if con["estado"]!="continua_na_janela_observada" or invalid or changed or inserted:reasons.append("continuidade_ou_reapresentacao")
        if con["saltos"]:reasons.append("saltos")
        if quotes.get(END)!=Decimal(c["cota_data_comum"]):reasons.append("cota_final")
        if exact<2 or exact!=len(anchor_checks):reasons.append("ancoras_asset")
        if any(v not in ("reproduzido","base_anterior_primeira_cota_observada") for v in periods.values()):reasons.append("periodos")
        result.append({"siico":s,"nome":q["nome"],"cnpj":q["cnpj"],"identidade":q["identidade"],
            "continuidade":con,"datas_invalidas":invalid,"datas_historicas_alteradas_ou_ausentes":changed,"datas_historicas_inseridas":inserted,
            "ancoras_asset_snapshot":anchor_checks,"vinculo_comercial":"CNPJ/subclasse e cotas do snapshot Asset conferidos; continuidade juridica/comercial nao homologada",
            "periodos":periods,"calculos_independentes":calc,"documentos":{"total":len(newdocs),"novos":added,"prioritarios_ou_escopo_pendente":flagged,
            "metadados_anteriores_nao_localizados":len(oldkeys-newkeys),"conteudo_homologado":False},
            "estado_financeiro":"evidencias_financeiras_conferidas" if not reasons else "revisar",
            "motivos_financeiros":reasons,"pendencias_finais":["validacao_documental_e_vinculo_comercial","regressao_rollback","aprovacao_explicita"],**FLAGS})
    # Prioritize new/high metadata, bounded pilot; no automatic document approval.
    chosen=sorted(docs_to_scan.values(),key=lambda d:(not d["prioridade"].startswith("alta_"),d.get("arquivo") or ""))[:24]
    with ThreadPoolExecutor(max_workers=4) as pool:scans=list(pool.map(inspect_document,chosen))
    need(len(result)==136 and all(x["homologado"] is False for x in result),"Escopo")
    # Negative test: missing interior date and >=10% variation cannot pass.
    d0,d1,d2=map(date.fromisoformat,("2026-12-08","2026-12-09","2026-12-10"))
    test_rates={d0:Decimal(".05"),d1:Decimal(".05"),d2:Decimal(".05")}
    need(continuity({d0:Decimal(100),d2:Decimal(120)},test_rates,d0,d2)["estado"]=="revisar","Teste lacuna")
    need(bool(continuity({d0:Decimal(100),d1:Decimal(110),d2:Decimal(111)},test_rates,d0,d2)["saltos"]),"Teste salto")
    summary={"total":136,"estados_financeiros":dict(Counter(x["estado_financeiro"] for x in result)),
        "continuidade":dict(Counter(x["continuidade"]["estado"] for x in result)),
        "periodos":{p:dict(Counter(x["periodos"][p] for x in result)) for p in R["PERIODS"]},
        "motivos":dict(Counter(m for x in result for m in x["motivos_financeiros"])),
        "documentos_associados":sum(x["documentos"]["total"] for x in result),
        "documentos_novos_associados":sum(len(x["documentos"]["novos"]) for x in result),
        "links_elegiveis_triagem":len(docs_to_scan),"links_amostra_triagem":len(scans),
        "triagem_textual":dict(Counter(x["estado"] for x in scans)),"homologados":0}
    out={"versao":"933.3.4","referencia":END.isoformat(),"origem":{"run_financeiro":48952947120,"run_reconstrucao":48935412122,"sha256_pre":ph,"sha256_fila":qh,"sha256_candidato":ch,"sha256_reconstrucao":rh,"sha256_conferencia":eh},
        "fontes_cvm":sources,"fonte_cdi":bc,"fontes_eventos":eventmeta,"calendario":cal,"resumo":summary,"triagem_documental_amostra":scans,
        "registros":result,"gate":{"liberar":False,"motivos":["Conteudo documental e vinculo juridico/comercial nao homologados","Excecoes, regressao, rollback e aprovacao final pendentes"]},**FLAGS}
    a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("CALENDARIO",json.dumps(cal,ensure_ascii=False),flush=True);print("RESUMO",json.dumps(summary,ensure_ascii=False),flush=True)
if __name__=="__main__":main()
