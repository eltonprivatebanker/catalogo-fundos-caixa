"""V934.5: auditoria de evidência, isolada; nunca promove ou homologa."""
import argparse, copy, hashlib, json, runpy, subprocess, tempfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.request import Request, build_opener
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M,R=C["M"],C["R"]
D=runpy.run_path(str(ROOT/"sanear-documentos-v933-3-4-1.py"))
read,sha,index,need,locked=C["read"],C["sha"],M["index"],M["need"],M["locked"]
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
REF="2026-12-14"
AUDIT_HASH="217c2656e196b8fe9f87da5fa63043ed97e57aafb64792d7cb769a71fc3b151c"
PUBLIC_HASH="57ed8ea9b205b30bcfacebcb33c73fb98f1ab1df3a67a63e5e211faf6a5126fb"
MARKET={
 "2026-10-26":{"referencia":"Ibovespa","variacao_pct":"-13.88","fonte":"https://arquivos.b3.com.br/bdi/download/bdi/2026-10-26/BDI_00_20261026.pdf","nota":"Contexto de ações; não comprova cada cota nem o benchmark setorial."},
 "2026-10-05":{"referencia":"Ibovespa","variacao_pct":"7.70","fonte":"https://borainvestir.b3.com.br/noticias/mercado/ibovespa-b3-fecha-acima-dos-206-mil-pontos-no-maior-patamar-da-historia-dolar-cai-a-r-5/","nota":"Referência geral, não benchmark setorial."},
 "2026-01-30":{"referencia":"Ouro","variacao_pct":None,"fonte":"https://economia.uol.com.br/noticias/reuters/2026/02/02/ouro-e-prata-ampliam-perdas-apos-aumento-da-margem-da-cme-estimular-vendas.htm","nota":"Queda internacional; não equivale ao benchmark do fundo em reais."},
 "2026-02-05":{"referencia":"Bitcoin","variacao_pct":None,"fonte":"https://www.reuters.com/business/bitcoin-slumps-with-key-70000-level-sight-2026-02-05/","nota":"Queda internacional; BTC não é o Nasdaq Crypto Index."},
 "2026-11-26":{"referencia":"BBAS3","variacao_pct":"12.6","fonte":"https://usequantor.app/noticias/2026-11-26/bbas3","nota":"Fonte secundária, confirmação primária pendente."}
}
BOND={"referencia":"Tesouro IPCA+","variacao_pct":None,"fonte":"https://investnews.com.br/investimentos/taxas-do-tesouro-direto-disparam-prefixado-vai-a-quase-16-e-ipca-passa-de-8/","nota":"Alta das taxas; falta preço do título e vencimento exatos."}

def document(job):
    url,targets=job
    base={"url":url,"cnpjs":sorted(targets),"homologado":False}
    stage="validar_url"
    try:
        target=D["secure"](url);stage="download"
        with build_opener(D["SafeRedirect"]()).open(Request(target,headers={"User-Agent":"Catalogo-auditoria/934.5"}),timeout=20) as resp:
            final=resp.geturl();need(urlsplit(final).scheme=="https","URL insegura");D["secure"](final)
            raw=resp.read(16*1024*1024+1)
        stage="extrair"
        need(len(raw)<=16*1024*1024 and raw.startswith(b"%PDF"),"PDF inválido")
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"doc.pdf";p.write_bytes(raw);t=Path(tmp)/"text.txt"
            subprocess.run(["pdftotext","-layout",str(p),str(t)],capture_output=True,timeout=25,check=True)
            need(t.stat().st_size<=8*1024*1024,"Texto excessivo")
            txt=t.read_text(encoding="utf-8",errors="replace")
        hits,terms=D["parse_text"](txt,targets)
        return {**base,"url_final":final,"sha256_pdf":hashlib.sha256(raw).hexdigest(),"sha256_texto":hashlib.sha256(txt.encode()).hexdigest(),"paginas_cnpj":hits,"termos_paginas":terms,"estado":"texto_extraido" if len(txt.strip())>=100 else "texto_insuficiente",
                "texto_para_revisao":txt[:12000]}
    except Exception as e:
        return {**base,"estado":"indisponivel","etapa":stage,"erro":type(e).__name__}

def main():
    p=argparse.ArgumentParser();p.add_argument("src",type=Path);p.add_argument("audit",type=Path);p.add_argument("out",type=Path);a=p.parse_args()
    need(sha(a.audit)==AUDIT_HASH,"Auditoria anterior adulterada")
    audit=read(a.audit); locked(audit)
    need(not audit["offline"] and audit["erro_documental"] is None,"Auditoria previa incompleta")
    src=a.src; raw=read(src/"candidato.json");rec=read(src/"reconciliacao-cadastral-v932-9-2.json");fin=read(src/"validacao-financeira-v932-9-3.json")
    preview=read(src/C["PN"]);manifest=read(src/C["MN"]);reg=read(src/"registro-v932-5.json")
    ptr=read(ROOT/"publicacao-v934/atual.json");need(ptr["sha256_payload"]==PUBLIC_HASH,"Base protegida diferente")
    public=C["checked_pointer"](ptr)
    need(reg["run_id"]==49930214972 and reg["tentativa"]==1 and not reg["publicou"],"Origem")
    need(sha(src/C["PN"])==manifest["sha256"] and sha(src/"candidato.json")==audit["origem"]["sha256_candidato"]==fin["sha256_candidato"] and sha(src/"reconciliacao-cadastral-v932-9-2.json")==fin["sha256_reconciliacao"],"Artefatos divergentes")
    q=M["read"](ROOT/"fila-homologacao-v933-3-1.json",blob="be11b6924989230ff8005484c08363a53b966d13")
    oi=index(public["registros"],"siico");ni=index(preview["registros"],"siico");ri=index(raw["registros"],"codigo_siico");ci=index(rec["registros"],"siico");qi=index(q["fila"],"siico")
    rows=[x for x in audit["registros"] if x["diagnostico"]=="salto_historico_revisar"]
    need(len(rows)==36 and len(oi)==210,"Escopo")
    pairs={};jobs=defaultdict(set)
    for x in rows:
        sid=x["siico"]; old=copy.deepcopy(oi[sid]);n=ni[sid];r=ri[sid];c=ci[sid]
        need(old["data_referencia_financeira"]=="2026-12-08" and x["referencia_publicada"]=="2026-12-08","Publicação modificada "+sid)
        ident=old["registro_fonte"]["candidato"]
        need(old["identidade_proposta"] is None and ident==c["identidade_anterior"] and [ident["cnpj_financeiro"],ident.get("id_subclasse") or ""]==qi[sid]["identidade"],"Identidade "+sid)
        old["identidade_proposta"]=copy.deepcopy(ident)
        if x["grupo"]!="candidata_14_12":
            n={**n,"estado":"avanco_simulado","data_referencia_financeira":REF,"registro_fonte":r,"identidade_proposta":c["identidade_proposta"]}
        need(M["reconcile_identity"](old,n) is not None and C["screen"](old,n,True) is None,"Triagem "+sid)
        pairs[sid]=(old,n)
        for url in x["links_prioritarios"]:jobs[url].add(x["cnpj"])
    D["test"]();need(len(jobs)==14,"Escopo documental")
    with ThreadPoolExecutor(max_workers=6) as pool: docs=list(pool.map(document,sorted(jobs.items())))
    # Recapture official BCB/CVM data rather than relying on a broad market explanation.
    obs,rates,evidence=C["collect"](list(pairs.values()))
    records=[]
    for x in rows:
        sid=x["siico"];o,n=pairs[sid];series=obs[sid]
        why=C["verify_series"](o,n,series,rates);need(why=="salto_historico_revisar","Resultado estrito mudou "+sid)
        need(all(len(v)==1 and v[0] is not None and v[0]>0 for v in series.values()),"Cota inválida")
        quotes={d:v[0] for d,v in series.items()};days=sorted(quotes)
        jumps=[]
        for b,e in zip(days,days[1:]):
            v=(quotes[e]/quotes[b]-1)*100
            if abs(v)<10:continue
            ctx=BOND if sid in ("7909","7932") and str(e)=="2026-10-26" else MARKET[str(e)]
            jumps.append({"base":str(b),"fim":str(e),"cota_base":str(quotes[b]),"cota_fim":str(quotes[e]),"retorno_pct":str(v),"contexto_mercado":ctx,"atribuicao_individual":"pendente"})
        oldj=x["serie_independente"]["saltos"]
        need([(j["base"],j["fim"],Decimal(j["retorno_pct"])) for j in jumps]==[(j["base"],j["fim"],Decimal(j["retorno_pct"])) for j in oldj],"Saltos anteriores divergentes "+sid)
        anchors=[{**z,"cvm_recoletada":str(quotes.get(date.fromisoformat(z["data"]))),"coincide":quotes.get(date.fromisoformat(z["data"]))==Decimal(z["asset"])} for z in n["registro_fonte"]["asset"]["ancoras"]]
        periods={}
        for tag,row in (("anterior",o),("candidata",n)):
            periods[tag]={k:R["compare"](R["compute"](quotes,rates,date.fromisoformat(row["data_referencia_financeira"]),k),row["registro_fonte"]["rentabilidades"][k]) for k in M["PERIODS"]}
        need(periods==x["serie_independente"]["reproducao_periodos"],"Reprodução financeira mudou "+sid)
        need(len(quotes)==x["serie_independente"]["cotas_observadas"],"Quantidade de cotas mudou "+sid)
        divergent=[z for z in anchors if z["status"]=="divergente" or (z["status"]=="exata" and not z["coincide"])]
        need(len(divergent)==len(x["ancoras_divergentes"]),"Âncoras mudaram "+sid)
        need(C["choose"](o,n,True,lambda old,new:C["verify_series"](old,new,series,rates))==(o,"salto_historico_revisar"),"Gate falhou")
        records.append({"siico":sid,"cnpj":x["cnpj"],"nome":x["nome"],"benchmark":ri[sid]["benchmark_caixa"],"categoria":ri[sid]["categoria_caixa"],"cota_bruta_14_12":x["valor_cota_bruta"],"referencia_preservada":"2026-12-08","saltos":jumps,"ancoras":anchors,"reproducao":periods,"links_documentais":x["links_prioritarios"],"diagnostico":"dupla_pendencia_ancora_e_salto" if divergent else "salto_reproduzido_atribuicao_pendente","gate_estrito":why,**FLAGS})
    totals=Counter(j["fim"] for x in records for j in x["saltos"])
    need(totals=={"2026-10-26":34,"2026-10-05":5,"2026-01-30":1,"2026-02-05":1,"2026-11-26":1},"Distribuição mudou")
    summary={"fundos":36,"saltos":sum(totals.values()),"datas":dict(totals),"diagnosticos":dict(Counter(x["diagnostico"] for x in records)),"documentos":dict(Counter(d["estado"] for d in docs)),"promocoes":0}
    a.out.mkdir(parents=True,exist_ok=True)
    result={"versao":"934.5","modo":"auditoria_sem_publicacao","origem":{"auditoria_run":49936235244,"auditoria_artefato":17061668408,"sha256_relatorio":AUDIT_HASH,"candidato_run":49930214972,"publico_sha256":PUBLIC_HASH},"referencia":REF,"coleta":datetime.now(timezone.utc).isoformat(),"resumo":summary,"evidencia":evidence,"registros":records,"documentos":[{k:v for k,v in d.items() if k!="texto_para_revisao"} for d in docs],**FLAGS}
    (a.out/"relatorio-v934-5.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    (a.out/"documentos-revisao.json").write_text(json.dumps(docs,ensure_ascii=False,indent=2)+"\n")
    print("V934.5",json.dumps(summary,ensure_ascii=False),flush=True)

if __name__=="__main__":main()
