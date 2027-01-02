"""V937.9 — auditoria nominal ARX, somente leitura. Nunca publica."""
import json, hashlib, runpy
from collections import defaultdict
from datetime import date,datetime,timezone
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
R=C["R"]
S="7938"; CNPJ="60138811000185"; INVESTIDA="60477852000104"
START=date(2025,11,4); END=date(2026,12,30)
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
def need(ok,msg):
    if not ok:raise ValueError(msg)
def j(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(",",":"))
def h(x):return hashlib.sha256(j(x).encode()).hexdigest()
def main():
    ptr=C["read"](ROOT/"publicacao-v934/atual.json")
    base=C["checked_pointer"](ptr)
    need(ptr["sha256_payload"]=="808758456637879ef3aded71ef70eb732637ea5feeebbb807dd58b7ce5e377c2","Base mudou")
    row=next(x for x in base["registros"] if x["siico"]==S)
    f=row["registro_fonte"]
    need(f["cnpj_caixa"]==CNPJ and not row["data_referencia_financeira"] and not row["identidade_proposta"],"Linha mudou")
    need(base["sha256_asset"]=="62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9","Asset mudou")
    z,regmeta=R["download"](R["BASE"]+"CAD/DADOS/registro_fundo_classe.zip")
    cad={"fundos":[],"classes":[],"subclasses":[]}
    with z:
        for member in z.namelist():
            key=Path(member).name.lower()
            if key not in ("registro_fundo.csv","registro_classe.csv"):continue
            group="fundos" if key=="registro_fundo.csv" else "classes"
            field="cnpj_fundo" if group=="fundos" else "cnpj_classe"
            for a in R["rows"](z,member):
                if R["digits"](a.get(field)) in (CNPJ,INVESTIDA):cad[group].append(a)
        ids={x["id_registro_classe"] for x in cad["classes"]}
        for member in z.namelist():
            if Path(member).name.lower()=="registro_subclasse.csv":
                cad["subclasses"]=[a for a in R["rows"](z,member) if a.get("id_registro_classe") in ids]
    classes=[x for x in cad["classes"] if R["digits"](x.get("cnpj_classe"))==CNPJ]
    parents=[x for x in cad["fundos"] if R["digits"](x.get("cnpj_fundo"))==CNPJ and x.get("situacao")=="Em Funcionamento Normal"]
    cl=classes[0] if len(classes)==1 else {}
    subs=[a for a in cad["subclasses"] if a["id_registro_classe"]==cl.get("id_registro_classe")]
    ident_ok=(len(classes)==len(parents)==1 and not subs and cl.get("situacao")=="Em Funcionamento Normal" and cl.get("id_registro_fundo")==parents[0].get("id_registro_fundo")=="84591" and cl.get("id_registro_classe")=="21704")
    found=defaultdict(lambda:defaultdict(list));sources=[]
    for month in R["months"](START,END):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for a in R["rows"](z,member):
                    c=R["digits"](R["value"](a,"cnpj_fundo_classe","cnpj_fundo"))
                    if c not in (CNPJ,INVESTIDA):continue
                    d=date.fromisoformat(R["value"](a,"dt_comptc"))
                    if START<=d<=END:found[c][d].append(a)
        print("CVM",month,flush=True)
    raw=found[CNPJ]
    conflicts={str(d):v for d,v in raw.items() if len(v)!=1 or (v[0].get("id_subclasse") or "")!="" or not R["decimal"](v[0].get("vl_quota")) or R["decimal"](v[0]["vl_quota"])<=0}
    quotes={d:R["decimal"](v[0]["vl_quota"]) for d,v in raw.items() if str(d) not in conflicts}
    def qc(d):
        return str(quotes[d]) if d in quotes else None
    anchors=[]
    for a in f["asset"]["ancoras"]:
        d=date.fromisoformat(a["data"]);v=Decimal(a["asset"]);q=quotes.get(d)
        anchors.append({"data":a["data"],"asset":str(v),"cvm":str(q) if q is not None else None,
          "coincide":q==v,"diferenca_pct":str((q/v-1)*100) if q else None,
          "asset_outra_data_mesmo_cnpj":[str(k) for k,p in sorted(quotes.items()) if p==v],
          "asset_outra_data_investida":[str(k) for k,b in sorted(found[INVESTIDA].items()) if any(R["decimal"](x.get("vl_quota"))==v for x in b)]})
    jumps=[{"anterior":str(a),"data":str(b),"retorno_pct":str((quotes[b]/quotes[a]-1)*100)} for a,b in zip(sorted(quotes),sorted(quotes)[1:])]
    jumps.sort(key=lambda x:abs(Decimal(x["retorno_pct"])),reverse=True)
    nearby={str(d):{"fundo":raw[d],"investida":found[INVESTIDA].get(d,[])} for d in sorted(raw) if date(2026,11,10)<=d<=date(2026,11,25)}
    rates={};cdimeta=None;calendar=None;error=None;periods={};missing=[];extra=[]
    try:
        rates,cdimeta=R["official_cdi"](START,END);calendar=C["cal_check"](rates,START,END)
        missing=sorted(map(str,set(rates)-set(quotes)));extra=sorted(map(str,set(quotes)-set(rates)))
        if ident_ok and not conflicts and not missing and not extra:
            periods={p:R["compute"](quotes,rates,END,p) for p in C["PERIODS"]}
    except Exception as e:error=str(e)
    outcome="bloqueado_evidencia_independente_ancora_17_11" if ident_ok and sum(a["coincide"] for a in anchors)==4 else "bloqueado_revisao_adicional"
    result={"versao":"937.9","modo":"auditoria_isolada","origem":ptr,"sha256_linha":h(row),"siico":S,"cnpj":CNPJ,"cnpj_investida":INVESTIDA,
      "cadastro":cad,"fonte_cadastro":regmeta,"identidade_cadastral_confirmada":ident_ok,
      "fontes_cvm":sources,"fonte_bcb":cdimeta,"calendario":calendar,"erro_cdi":error,
      "resumo":{"datas":len(quotes),"conflitos":len(conflicts),"lacunas":missing,"datas_extras":extra,"ancoras_exatas":sum(a["coincide"] for a in anchors),"cota_final":qc(END),"maior_movimento_abs":jumps[0] if jumps else None},
      "ancoras":anchors,"conflitos":conflicts,"cotas_cvm_17_11_e_entorno":nearby,"maiores_movimentos":jumps[:10],
      "periodos_preliminares_nao_publicaveis":periods,"decisao":outcome,"documentacao":{"regulamento":"https://www.caixa.gov.br/downloads/aplicacao-financeira-regulamentos/RG_7938.pdf","sumario":"https://www.caixa.gov.br/Downloads/aplicacao-financeira-inf-com/FIC_7938.pdf","escopo":"CNPJ, classe e estrutura; nao comprovam revisao de cota"},"coletado_em":datetime.now(timezone.utc).isoformat(),**FLAGS}
    Path("auditoria-arx-v937-9.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({"resumo":result["resumo"],"identidade":ident_ok,"ancoras":anchors,"periodos":periods,"decisao":outcome,"erro_cdi":error},ensure_ascii=False),flush=True)
    need(outcome.startswith("bloqueado") and all(result[k] is False for k in FLAGS),"Gate de auditoria incorreto")
if __name__=="__main__":main()
