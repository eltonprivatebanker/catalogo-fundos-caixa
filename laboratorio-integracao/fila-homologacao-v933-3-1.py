"""V933.3.1 — fila de revisão individual, sem homologação automática."""
import json,sys,hashlib,runpy
from pathlib import Path
from datetime import date,timedelta
from decimal import Decimal,localcontext
from collections import Counter
ROOT=Path(__file__).parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
DI_EVIDENCE={d:{"url":f"https://arquivos.b3.com.br/bdi/download/bdi/{d}/BDI_02_{d.replace('-','')}.pdf","pagina":1,"taxa_aa":"14.90","fator_diario_publicado":"1.000551"} for d in ("2025-12-24","2025-12-31")}
def require(ok,msg):
    if not ok:raise ValueError(msg)
def load(path,digest):
    raw=Path(path).read_bytes()
    require(hashlib.sha256(raw).hexdigest()==digest,"Hash divergente: "+str(path))
    return json.loads(raw)
def di_check(r,h):
    m=runpy.run_path(str(ROOT/"homologar-v933-3.py"))
    original=m["calendar_check"](r)
    require(original==h["calendario"],"Calendário original divergente")
    rates={d:Decimal(v) for d,v in r["cdi_diario"]}
    evidence=[]
    for d in original["extras"]:
        if d not in DI_EVIDENCE:continue
        e=DI_EVIDENCE[d]
        with localcontext() as ctx:
            ctx.prec=40
            converted=((1+Decimal(e["taxa_aa"])/100)**(Decimal(1)/252)-1)*100
        valid=abs(converted-rates[d])<=Decimal("0.0000005")
        evidence.append({"data":d,**e,"sgs_pct_ad":str(rates[d]),"convertido_pct_ad":str(converted),"concorda_na_precisao_sgs":valid})
    residual=sorted(set(original["extras"])-{e["data"] for e in evidence if e["concorda_na_precisao_sgs"]})
    return {"status":"conciliado_na_janela" if not residual and not original["ausentes"] else "pendente","observadas":original["observadas"],"esperadas_ajustadas":original["esperadas"]+sum(e["concorda_na_precisao_sgs"] for e in evidence),"ausentes":original["ausentes"],"extras_nao_explicadas":residual,"evidencias_transcritas_de_boletins_b3":evidence,"limite":"Confronto calendário de negociação com exceções DI documentadas; não auditoria independente de todas as taxas diárias nem calendário futuro."}
def digits(s):return "".join(c for c in str(s or "") if c.isdigit())
def doc_scope(x,d):
    sub=(x["identidade"] or ["",""])[1]
    docsub=d.get("id_subclasse") or ""
    if digits(d.get("cnpj_fundo_classe"))!=digits(x["cnpj"]):return "cnpj_relacionado_revisar"
    if docsub and sub!=docsub:return "outra_subclasse" if sub else "subclasse_nao_confirmada"
    if docsub:return "subclasse_exata"
    return "classe_ou_fundo_escopo_a_confirmar"
def classify(x,entry,start,end):
    d=entry["metadados"];typ=d.get("tp_doc","");scope=doc_scope(x,d)
    try:dt=date.fromisoformat(d["dt_comptc"])
    except (KeyError,ValueError,TypeError):dt=None
    inwindow=dt is not None and start<=dt<=end
    near=dt is not None and any(date.fromisoformat(j["base"])-timedelta(days=7)<=dt<=date.fromisoformat(j["fim"])+timedelta(days=7) for j in x["saltos_triagem_10pct"])
    if scope=="outra_subclasse":rank="separado_outra_subclasse"
    elif scope in ("cnpj_relacionado_revisar","subclasse_nao_confirmada"):rank="escopo_pendente"
    elif typ=="FATO RELEV":rank="alta_fato_relevante" if inwindow or dt is None else "fora_janela_revisar"
    elif typ in ("REGUL FDO","SGF ANEXO","SGF APENDICE"):rank="alta_estrutura_proxima_salto" if near else "estrutura_cadastral"
    elif typ in ("AGO","EDITAL AGO"):rank="alta_assembleia_proxima_salto" if near else "assembleia"
    elif typ in ("DEMONST CONTAB","DF ANUAL FII"):rank="alta_contabil_ressalva" if d.get("resultado_auditoria") not in ("","Sem Ressalva",None) else "contabil"
    elif typ=="RELAT GERENCIAL":rank="gerencial"
    else:rank="tipo_nao_classificado"
    return {"tipo":typ,"escopo":scope,"prioridade":rank,"na_janela":inwindow,"proximo_salto":near,"competencia":d.get("dt_comptc"),"recebimento":d.get("dt_receb"),"id_doc":d.get("id_doc"),"arquivo":d.get("nm_arq"),"link":d.get("link_arq"),"conteudo_revisado":False}
def queue(h,r):
    start=date.fromisoformat(r["inicio_janela"]);end=date.fromisoformat(r["referencia_comum"])
    out=[]
    for x in h["registros"]:
        docs=[classify(x,e,start,end) for e in x["documentos_eventuais"]]
        high=[d for d in docs if d["prioridade"].startswith("alta_")]
        reasons=["continuidade_historica_e_vinculo_comercial","documentos_comerciais"]
        if not x["identidade"]:reasons.append(x["cadastro"])
        if x["saltos_triagem_10pct"]:reasons.append("variacao_atipica")
        if x["ancoras_asset"]:reasons.append("ancora_asset")
        if x["divergencias_previa"]:reasons.append("divergencia_previa")
        if high:reasons.append("documento_prioritario")
        if not x["identidade"]:level="P0_sem_serie"
        elif x["saltos_triagem_10pct"] or x["ancoras_asset"] or x["divergencias_previa"]:level="P1_excecao_financeira"
        elif high:level="P2_documento_prioritario"
        else:level="P3_revisao_regular"
        out.append({"siico":x["siico"],"nome":x["nome_caixa"],"cnpj":x["cnpj"],"identidade":x["identidade"],"prioridade":level,"pendencias":reasons,"periodos_disponiveis":x["periodos_disponiveis"],"saltos":x["saltos_triagem_10pct"],"ancoras":x["ancoras_asset"],"divergencias":x["divergencias_previa"],"documentos":docs,"status":"aguardando_evidencia_e_aprovacao",**FLAGS})
    return sorted(out,key=lambda x:(x["prioridade"],x["siico"]))
def main():
    h=load(sys.argv[1],"ca2e7aa76cfb94271db0d6dbd62a7e70a6b00ed5ce47659871085b5054c4dc2c")
    r=load(sys.argv[2],"ec6054b6b4524b3bc121cba468acc6e395a038239868945b459c6ca7e69300fc")
    require(h["versao"]=="933.3" and r["versao"]=="933.2" and h["origem"]==r["origem"],"Origem divergente")
    require(all(x[k] is False for x in [h,r,*h["registros"],*r["registros"]] for k in FLAGS),"Autorização indevida")
    require(len(h["registros"])==len(r["registros"])==210 and len({x["siico"] for x in h["registros"]})==210 and {x["siico"] for x in h["registros"]}=={x["siico"] for x in r["registros"]},"Universo divergente")
    cal=di_check(r,h);q=queue(h,r)
    counts=Counter(d["prioridade"] for x in q for d in x["documentos"])
    summary={"total":len(q),"fila":dict(Counter(x["prioridade"] for x in q)),"documentos_associados":sum(counts.values()),"classificacao_documental":dict(counts),"documentos_prioritarios":sum(v for k,v in counts.items() if k.startswith("alta_")),"documentos_unicos":len({d["arquivo"] for x in q for d in x["documentos"] if d["arquivo"]}),"produtos_com_documentos_prioritarios":sum(any(d["prioridade"].startswith("alta_") for d in x["documentos"]) for x in q)}
    print(json.dumps({"versao":"933.3.1","origem":h["origem"],"calendario":cal,"resumo":summary,"fila":q,"gate":{"liberar":False,"motivos":["Conteúdo documental não revisado","Continuidade e vínculo comercial pendentes","Exceções e aprovação financeira pendentes","Regressão e rollback pendentes"]},**FLAGS},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
