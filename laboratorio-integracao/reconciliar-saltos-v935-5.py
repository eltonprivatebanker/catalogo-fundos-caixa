"""V935.5: conciliações nominais, somente leitura, sem ampliar lista autorizada.

python laboratorio-integracao/reconciliar-saltos-v935-5.py --historico ZIP --ciclo ZIP
Opcional: --asset JSON (captura exata de 28/10) --recoletar (CVM oficial).
O relatório JSON vai para stdout; nenhum ponteiro ou publicação é alterado.
"""
import argparse, contextlib, hashlib, json, runpy, subprocess, sys, zipfile
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FLAGS = dict(homologado=False, publicar=False, aplicar=False)
PRIOR_SHA = "bdcb7488d91ab17c598fb43ef85a59c141c78df32317bde5fdaaa5415ce57159"
CURRENT_SHA = "c94d78b2195cc975fabea91bf132b89e31f11e165c422e9ed18d85d4bef2a199"
ASSET_COMMIT = "42795cdaefb6e254ec088eff9fb9161c29f0f0e4"
ASSET_BLOB = "de8e54839d7d3626777c372166a0f10931da1a6d"
IDS = {"5902", "5563", "5567", "5397", "6160", "6530", "6447", "5842"}
PERIODS = {"dia", "mes", "ano", "12m"}
# Observação nominal da interface pública. Não é certificação independente da ANBIMA
# nem autorização para coleta automatizada de seu portal.
OBS = {
    "siico": "6447", "cnpj": "30068271000140", "codigo_anbima": "C0000511099",
    "url": "https://data.anbima.com.br/fundos/C0000511099/dados-periodicos",
    "observado_em": "2026-12-22", "atualizacao_exibida": "22/12/2026, 15h49",
    "cotas": {"2026-11-25": "930.037054", "2026-11-26": "1046.691190", "2026-12-18": "956.808610"},
    "observacao": "Valores exibidos pelo portal, fornecidos pelos responsáveis pelo fundo e não verificados pela ANBIMA."
}
DOCS = {
    "6530": ("40209029000100", "a0bab2fff669e8fd6d5aeaa9ccddf9aa4c64ed8c2ca114ca1a3a9fef6dc93ab1",
             "d19800a7e32f80a62cde8ce73f48d163486828f30ab90221394356e8ef95a119",
             "ata ordinária de 23/10: contas do exercício findo em 30/06/2026 consideradas aprovadas; não descreve ajuste de cotas."),
    "5842": ("15154236000150", "f64c4a11645cbe768ce52dc8bbf41d9e3d7bc88291c7f5bbb5ee51ff8211a85d",
             "f53189ca600d1fac735d195484af0f371a34d98230f1a9f4492b9fd5cb867149",
             "fato relevante datado de 03/12/2026 informa abertura para aplicações em 04/12/2025; inconsistência documental pendente de esclarecimento.")
}

def need(ok, msg):
    if not ok: raise ValueError(msg)

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def locked(d):
    need(all(d.get(k) is False for k in FLAGS), "Flags experimentais alteradas")

def archive(path, digest):
    need(sha(path.read_bytes()) == digest, "Hash de arquivo divergente: "+path.name)
    return zipfile.ZipFile(path)

def js(z, name):
    return json.loads(z.read(name))

def byid(rows, key):
    d = {str(x[key]): x for x in rows}
    need(len(d) == len(rows), "Registro duplicado")
    return d

def stable(a, b):
    return all(a.get(k)==b.get(k) for k in ("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe"))

def verify_doc(documents, sid):
    cnpj, pdf, txt, decision = DOCS[sid]
    matches = [x for x in documents if cnpj in x["cnpjs"]]
    need(len(matches)==1, "Documento ausente/duplicado: "+sid)
    d=matches[0]; text=d["texto_para_revisao"]
    need(d["estado"]=="texto_extraido" and d["sha256_pdf"]==pdf and d["sha256_texto"]==txt
         and sha(text.encode())==txt and d["paginas_cnpj"].get(cnpj)==[1], "Evidência documental divergente: "+sid)
    if sid=="6530":
        need("30 de junho de 2026" in text and "consideradas aprovadas" in text, "Texto da ata divergente")
    else:
        need("03 de dezembro de 2026" in text and "04/12/2025" in text, "Texto do fato relevante divergente")
    return {"url":d["url_final"],"sha256_pdf":pdf,"sha256_texto":txt,"avaliacao":decision,
            "estado":"revisado_sem_comprovar_salto" if sid=="6530" else "inconsistencia_data_pendente"}

def asset_values(r):
    result={}
    for suffix in ("atual","dia_anterior","mes_anterior","ano_anterior","12m_anterior"):
        d,q=r.get("dt_cota_"+suffix),r.get("vr_cota_"+suffix)
        if d and q is not None: result[d[:10]]=Decimal(str(q))
    return result

def audit(prior_path, current_path, asset_raw):
    need(hashlib.sha1(b"blob "+str(len(asset_raw)).encode()+b"\0"+asset_raw).hexdigest()==ASSET_BLOB, "Asset histórico adulterado")
    with archive(prior_path, PRIOR_SHA) as z:
        prior=js(z,"relatorio-v934-5.json"); documents=js(z,"documentos-revisao.json")
    with archive(current_path, CURRENT_SHA) as z:
        raw=js(z,"candidato.json"); rec=js(z,"reconciliacao-cadastral-v932-9-2.json")
        fin=js(z,"validacao-financeira-v932-9-3.json"); prev=js(z,"previa-dinamica-v932-9-5.json")
        need(sha(z.read("candidato.json"))==fin["sha256_candidato"] and
             sha(z.read("reconciliacao-cadastral-v932-9-2.json"))==fin["sha256_reconciliacao"],"Artefatos não vinculados")
    for d in (prior,raw,rec,fin,prev):locked(d)
    need(raw["data_referencia"]==rec["data_referencia"]==fin["data_referencia"]=="2026-12-18", "Referência inesperada")
    old=byid(prior["registros"],"siico"); new=byid(raw["registros"],"codigo_siico")
    re=byid(rec["registros"],"siico"); fv=byid(fin["registros"],"siico")
    pv=byid(prev["registros"],"siico"); assets=byid(json.loads(asset_raw,parse_float=Decimal),"co_siico")
    out=[]
    for sid in sorted(IDS):
        o,n,r,f,p,a=old[sid],new[sid],re[sid],fv[sid],pv[sid],assets[sid]
        for x in (o,n,r,f,p):locked(x)
        c=o["cnpj"]
        need(c==n["cnpj_caixa"]==r["cnpj"]==a["nu_cnpj"] and o["nome"]==n["nome_caixa"]==a["no_fundo"],"Identidade divergente: "+sid)
        need(r["evidencia_revalidada"] is True and stable(r["identidade_anterior"],r["identidade_proposta"]) and
             stable(n["candidato"],r["identidade_proposta"]) and r["identidade_proposta"]["cnpj_financeiro"]==c,"Identidade cadastral: "+sid)
        need(r["ancoras_divergentes"]==0 and r["ancoras_exatas_distintas"]>=2 and all(x["status"]=="exata" for x in n["asset"]["ancoras"]), "Âncora divergente")
        need(f["estado"]=="reproduzido_experimental" and p["estado"]=="avanco_simulado" and p["data_referencia_financeira"]=="2026-12-18" and
             f["rentabilidades"]==n["rentabilidades"] and set(f["rentabilidades"])==PERIODS and
             all(x["status"]=="calculado_preliminar" and x["fim"]=="2026-12-18" for x in f["rentabilidades"].values()),"Retorno não reproduzido")
        need(o["gate_estrito"]=="salto_historico_revisar" and o["referencia_preservada"]=="2026-12-08","Escopo anterior divergente")
        if sid==OBS["siico"]:
            need(c==OBS["cnpj"] and Decimal(f["cota_recalculada"])==Decimal(OBS["cotas"]["2026-12-18"]),"Cota recente ANBIMA divergente")
        av=asset_values(a); pairs=[]
        for x in o["saltos"]:
            b,e=x["base"],x["fim"]; q0,q1=Decimal(x["cota_base"]),Decimal(x["cota_fim"])
            calc=(q1/q0-1)*100
            need(q0>0 and q1>0 and date.fromisoformat(b)<date.fromisoformat(e) and abs(calc)>=10 and abs(calc-Decimal(x["retorno_pct"]))<Decimal("0.0000000001"),"Par histórico inválido")
            a0,a1=av.get(b),av.get(e)
            observed=OBS["cotas"] if sid==OBS["siico"] and c==OBS["cnpj"] else {}
            m0,m1=observed.get(b),observed.get(e)
            if a0 is not None and a1 is not None:
                result="coincide_asset" if (a0,a1)==(q0,q1) else "divergencia_asset"
            elif m0 and m1:
                result="coincide_anbima_observado" if (Decimal(m0),Decimal(m1))==(q0,q1) else "divergencia_anbima_observado"
            else:result="falta_par_na_fonte_complementar"
            event={"base":b,"fim":e,"cota_cvm_base":str(q0),"cota_cvm_fim":str(q1),"variacao_pct":str(calc),
                   "cota_asset_base":str(a0) if a0 is not None else None,"cota_asset_fim":str(a1) if a1 is not None else None,
                   "cota_anbima_base":m0,"cota_anbima_fim":m1,"resultado":result}
            pairs.append(event)
        doc=verify_doc(documents,sid) if sid in DOCS else None
        # Evidência de cota recente não substitui a de salto; nenhuma liberação por esta rotina.
        out.append({"siico":sid,"nome":o["nome"],"cnpj":c,"subclasse":r["identidade_proposta"].get("id_subclasse") or "",
                    "referencia_publicada":"2026-12-08","referencia_experimental":"2026-12-18","cota_candidata":f["cota_recalculada"],
                    "periodos_reproduzidos":sorted(PERIODS),"ancoras_exatas":r["ancoras_exatas_distintas"],
                    "pares":pairs,"documento":doc,"decisao":"preservar_referencia_publicada",**FLAGS})
    counts=Counter(e["resultado"] for r in out for e in r["pares"])
    need(len(out)==8 and sum(counts.values())==13,"Escopo de saltos divergente")
    return {"versao":"935.5","modo":"auditoria_sem_publicacao",**FLAGS,
            "origem":{"historico_artefato":17066264737,"sha256_historico":PRIOR_SHA,"ciclo_artefato":17597213177,"sha256_ciclo":CURRENT_SHA,"asset_commit":ASSET_COMMIT,"asset_blob":ASSET_BLOB},
            "observacao_anbima":OBS,"resumo":{"fundos":len(out),"pares":sum(counts.values()),"resultados":dict(counts),"promocoes":0},
            "registros":out}

def recollect(report):
    # Apenas os arquivos oficiais de janeiro, outubro e novembro, e as 26
    # observações alvo por CNPJ/subclasse/data. Não acessa a ANBIMA por robô.
    sys.path.insert(0,str(ROOT))
    cvm=runpy.run_path(str(ROOT/"conferir-cvm-v933-1-2.py"))
    wanted={}
    for row in report["registros"]:
        for e in row["pares"]:
            for day,key in ((e["base"],"cota_cvm_base"),(e["fim"],"cota_cvm_fim")):
                k=(row["cnpj"],row["subclasse"],day); val=Decimal(e[key])
                need(k not in wanted or wanted[k]==val, "Cota histórica conflitante")
                wanted[k]=val
    found=defaultdict(list); sources=[]
    for month in sorted({k[2][:7].replace("-","") for k in wanted}):
        z,meta=cvm["download"](cvm["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip")
        sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in cvm["rows"](z,member):
                    k=(cvm["digits"](cvm["value"](row,"cnpj_fundo_classe","cnpj_fundo")),
                       cvm["value"](row,"id_subclasse") or "",cvm["value"](row,"dt_comptc"))
                    if k in wanted:found[k].append(cvm["decimal"](cvm["value"](row,"vl_quota")))
    reports=[]
    for k,v in sorted(wanted.items()):
        got=found[k]; status="exata" if got==[v] else "ausente" if not got else "duplicada" if len(got)>1 else "divergente"
        reports.append({"cnpj":k[0],"subclasse":k[1],"data":k[2],"cota_esperada":str(v),"observadas":[str(x) for x in got],"resultado":status})
    report["recoleta_cvm"]={"fontes":sources,"resumo":dict(Counter(x["resultado"] for x in reports)),"observacoes":reports}
    return report

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--historico",type=Path,required=True);p.add_argument("--ciclo",type=Path,required=True)
    p.add_argument("--asset",type=Path);p.add_argument("--recoletar",action="store_true");a=p.parse_args()
    asset=a.asset.read_bytes() if a.asset else subprocess.check_output(["git","show",ASSET_COMMIT+":fundos.json"],cwd=ROOT)
    report=audit(a.historico,a.ciclo,asset)
    if a.recoletar:
        # O coletor existente registra tentativas em stdout; preserve o JSON puro.
        with contextlib.redirect_stdout(sys.stderr):
            recollect(report)
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
