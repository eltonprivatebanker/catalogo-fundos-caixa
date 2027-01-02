"""V938.2 — reconciliação nominal de série 6535; dados sempre experimentais."""
import copy,hashlib,json,runpy
from pathlib import Path
from datetime import date
from decimal import Decimal,ROUND_HALF_UP
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
S="6535"; CNPJ="40209061000188"; NAME="CAIXA EXPERT GIANT ZARATHUSTRA FIC FIF MM - RESP LTDA"
LEGAL="CAIXA EXPERT GIANT ZARATHUSTRA FIC DE CLASSE DE FIF MULTIMERCADO - RESPONSABILIDADE LIMITADA"
OLD_HASH="cdcd55b8cd4cf79eea7f1fc2cead78313b98eda50694a7aadfd7696283ce8c55"
ASSET_HASH="62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9"
ANCHORS={"2026-11-17":"1.351681","2026-11-16":"1.355034","2026-10-30":"1.322234","2025-12-31":"1.283496","2025-11-18":"1.291256"}
ASSET_17="1.355006"; PRIOR="1.404315000000"; FIRST="2026-12-30"
ANBIMA={"url":"https://data.anbima.com.br/fundos/C0000576816/indicadores","cnpj":CNPJ,"consulta":"2027-01-02","periodo":["2026-11-16","2026-11-17"],"retorno_pct":"-0.25","retorno_12m_pct":"7.55","observacao":"Corroboracao arredondada, informada pelos responsaveis e nao verificada pela ANBIMA; nao prova causa da divergencia."}
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
D=Decimal; iso=date.fromisoformat
def need(x,msg):
    if not x:raise ValueError(msg)
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def locked(x):return all(x.get(k) is False for k in FLAGS)
def same(a,b):return all(a.get(k)==b.get(k) for k in ("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe"))
def registry(R):
    z,meta=R["download"](R["BASE"]+"CAD/DADOS/registro_fundo_classe.zip")
    funds=[];classes=[];subs=[]
    with z:
        names={Path(n).name.lower():n for n in z.namelist()}
        for r in R["rows"](z,names["registro_fundo.csv"]):
            if R["digits"](r.get("cnpj_fundo"))==CNPJ:funds.append(r)
        for r in R["rows"](z,names["registro_classe.csv"]):
            if R["digits"](r.get("cnpj_classe"))==CNPJ:classes.append(r)
        ids={r["id_registro_classe"] for r in classes}
        for r in R["rows"](z,names["registro_subclasse.csv"]):
            if r.get("id_registro_classe") in ids:subs.append(r)
    return {"fundos":funds,"classes":classes,"subclasses":subs,"fonte":meta}
def identity(cad,R):
    need(len(cad["classes"])==len(cad["fundos"])==1 and not cad["subclasses"],"Cadastro ambiguo")
    f=cad["fundos"][0];cl=cad["classes"][0]
    need(R["digits"](f["cnpj_fundo"])==R["digits"](cl["cnpj_classe"])==CNPJ and f["situacao"]==cl["situacao"]=="Em Funcionamento Normal" and f["id_registro_fundo"]==cl["id_registro_fundo"] and f["denominacao_social"]==cl["denominacao_social"]==LEGAL and f["tipo_fundo"]=="FI" and cl["tipo_classe"]=="Classes de Cotas de Fundos FIF","Identidade divergente")
    return {"cnpj_financeiro":CNPJ,"id_registro_fundo":cl["id_registro_fundo"],"id_registro_classe":cl["id_registro_classe"],"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":cl["tipo_classe"]}
def collect(C,ref):
    R=C["R"];start=iso("2025-11-04");end=iso(ref)
    rates,bc=R["official_cdi"](start,end);cal=C["cal_check"](rates,start,end)
    obs=defaultdict(list);sources=[]
    for month in R["months"](start,end):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for r in R["rows"](z,member):
                    if R["digits"](R["value"](r,"cnpj_fundo_classe","cnpj_fundo"))!=CNPJ:continue
                    d=iso(R["value"](r,"dt_comptc"))
                    if not start<=d<=end:continue
                    need(not R["value"](r,"id_subclasse"),"Outra subclasse no informe")
                    obs[d].append(R["decimal"](R["value"](r,"vl_quota")))
        print("GIANT CVM",month,flush=True)
    need(set(obs)==set(rates) and all(len(v)==1 and v[0] is not None and v[0]>0 for v in obs.values()),"Lacunas/duplicidade/cotas invalidas")
    return {"inicio":str(start),"fim":ref,"calendario":cal,"fonte_cdi":bc,"fontes_cvm":sources,"serie":[[str(d),str(v[0])] for d,v in sorted(obs.items())],"cdi_diario":[[str(d),str(v)] for d,v in sorted(rates.items())]}
def valid(n):
    try:
        z=n["registro_fonte"];p=n["reconciliacao_v938_2"]
        return n["siico"]==S and z["cnpj_caixa"]==CNPJ and z["nome_caixa"]==NAME and z["codigo_siico"]==S and all(locked(x) for x in (n,z,p)) and n["estado"]=="avanco_simulado" and n["motivo"] is None and n["cota_publica_reproduzida"]==PRIOR and n["identidade_proposta"]==z["candidato"]==p["identidade"] and same(z["candidato"],{"cnpj_financeiro":CNPJ,"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":"Classes de Cotas de Fundos FIF"}) and p["anbima"]==ANBIMA and p["ancoras"]==ANCHORS and p["referencia"]==n["data_referencia_financeira"]==n["data_snapshot_origem"]==z["financeiro"]["ultima_cota"]["data"] and D(z["cota_data_comum"])==D(z["financeiro"]["ultima_cota"]["cota"])>0
    except (KeyError,TypeError,ValueError,ArithmeticError):return False
def build(old,base,cad,ev,C,ref,cohort):
    R=C["R"];first=h(old)==OLD_HASH
    need((first or valid(old)) and all(locked(x) for x in (old,old["registro_fonte"])) and old["siico"]==S and (not first or ref==FIRST) and ref>old["data_referencia_financeira"],"Entrada ou referencia invalida")
    need(base["sha256_asset"]==ASSET_HASH and sum(x["registro_fonte"]["cnpj_caixa"]==CNPJ for x in base["registros"])==1,"Base divergente")
    ident=identity(cad,R);z=copy.deepcopy(old["registro_fonte"]);need(same(ident,z["candidato"]),"Identidade alterada")
    q={iso(d):D(v) for d,v in ev["serie"]};rates={iso(d):D(v) for d,v in ev["cdi_diario"]};end=iso(ref);start=iso("2025-11-04")
    need(ev["inicio"]==str(start) and ev["fim"]==ref and len(q)==len(ev["serie"])==len(rates)==len(ev["cdi_diario"]) and set(q)==set(rates) and all(v>0 for v in q.values()) and all(0<=v<1 for v in rates.values()),"Serie invalida")
    need(C["cal_check"](rates,start,end)==ev["calendario"] and ev["fonte_cdi"]["sha256"] and len(ev["fontes_cvm"])==len(list(R["months"](start,end))),"Calendario/fontes divergentes")
    need(all(q.get(iso(d))==D(v) for d,v in ANCHORS.items()) and all(abs(q[b]/q[a]-1)<D(".10") for a,b in zip(sorted(q),sorted(q)[1:])),"Ancora/salto divergente")
    need((100*(q[iso("2026-11-17")]/q[iso("2026-11-16")]-1)).quantize(D(".01"),rounding=ROUND_HALF_UP)==D(ANBIMA["retorno_pct"]),"Corroboracao divergente")
    need(D(z["asset"]["cota"])==D(ASSET_17) and len(z["asset"]["ancoras"])==5 and {a["data"]:D(a["asset"]) for a in z["asset"]["ancoras"]}=={d:D(ASSET_17 if d=="2026-11-17" else v) for d,v in ANCHORS.items()},"Asset alterada")
    if first:
        need(q[end]==D("1.380451") and len(q)==288 and D(R["compute"](q,rates,end,"12m")["retorno_pct"]).quantize(D(".01"),rounding=ROUND_HALF_UP)==D(ANBIMA["retorno_12m_pct"]),"Primeira entrada divergente")
    before=iso(old["data_referencia_financeira"])
    need(q.get(before)==D(z["cota_data_comum"]),"Cota anterior divergente")
    for p in C["PERIODS"]:
        a=z["rentabilidades"][p];b=R["compute"](q,rates,before,p)
        need(a["status"]==b["status"]=="calculado_preliminar" and all(a[k]==b[k] for k in ("base","fim","dias_cdi")) and all(abs(D(a[k])-D(b[k]))<=D(".0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Reproducao anterior "+p)
    z["candidato"]=ident;z["evidencias"]={**z["evidencias"],"nome_cvm":LEGAL,"situacao_classe":"Em Funcionamento Normal","regra":"V938.2 CNPJ, classe e pai ativos, serie integral e ancora nominal corroborada"}
    z["asset"]["ancoras"]=[{**a,"cvm":str(q[iso(a["data"])]),"status":"divergente" if a["data"]=="2026-11-17" else "exata"} for a in z["asset"]["ancoras"]]
    z["financeiro"]={"status":"cotas_localizadas_experimental","ultima_cota":{"data":ref,"cota":str(q[end]),"fonte":next(x["url"] for x in ev["fontes_cvm"] if x["url"].endswith(ref[:7].replace("-","")+".zip"))},"observacoes":[],"dias_cota_valida":len(q),"datas_conflitantes":[],"datas_com_outra_identidade":0,"primeira_cota_janela":str(start)}
    z["cota_data_comum"]=str(q[end]);z["rentabilidades"]={}
    for p in C["PERIODS"]:
        got=R["compute"](q,rates,end,p);need(got["status"]=="calculado_preliminar","Periodo indisponivel")
        peers=[g for g in cohort["grupos_comparaveis"] if g["periodo"]==p and g["fim"]==ref and any(s!=S for s in g["siicos"])]
        need(len(peers)==1,"Grupo comparavel ausente "+p);g=peers[0]
        need(g["base"]==got["base"] and g["dias_cdi"]==got["dias_cdi"] and abs(D(g["cdi_pct"])-D(got["cdi_pct"]))<D(".0000001"),"Grupo CDI divergente")
        got["cdi_pct"]=g["cdi_pct"];got["percentual_cdi"]=str(D(got["retorno_pct"])/D(got["cdi_pct"])*100);z["rentabilidades"][p]=got
    proof={"versao":"938.2","siico":S,"sha256_anterior":h(old),"identidade":ident,"sha256_cadastro":h(cad),"sha256_coleta":h(ev),"ancoras":ANCHORS,"anbima":ANBIMA,"referencia":ref,**FLAGS}
    n={**old,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"cota_publica_reproduzida":PRIOR,"identidade_proposta":ident,"registro_fonte":z,"reconciliacao_v938_2":proof}
    need(valid(n),"Candidato invalido")
    return n
def prepare(old,base,src,raw,C):
    ref=raw["data_referencia"]
    if ref<=old["data_referencia_financeira"]:return None
    need(raw["sha256_asset"]==ASSET_HASH and locked(raw),"Origem divergente")
    cad=registry(C["R"]);ev=collect(C,ref)
    n=build(old,base,cad,ev,C,ref,src)
    return n,{"cadastro":cad,"coleta":ev}
def verify_transition(old,new,proof,e,base,cohort,C):
    need(valid(new) and new["reconciliacao_v938_2"]==proof,"Prova divergente")
    need(build(old,base,e["cadastro"],e["coleta"],C,new["data_referencia_financeira"],cohort)==new,"Candidato nao reproduzido")
    return True
def main():
    C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
    ptr=C["read"](ROOT/"publicacao-v934/atual.json");base=C["checked_pointer"](ptr)
    old=next(x for x in base["registros"] if x["siico"]==S)
    cad=registry(C["R"]);ev=collect(C,FIRST);n=build(old,base,cad,ev,C,FIRST,base)
    rows=[n if x["siico"]==S else x for x in base["registros"]]
    cohort={**base,"registros":rows,"grupos_comparaveis":C["M"]["groups"](rows)}
    need(sum(a!=b for a,b in zip(rows,base["registros"]))==1 and len(cohort["grupos_comparaveis"])==len(base["grupos_comparaveis"]),"Escopo/grupos divergentes")
    need(verify_transition(old,n,n["reconciliacao_v938_2"],{"cadastro":cad,"coleta":ev},base,cohort,C),"Publicacao nao reproduzida")
    def rejects(a=old,c=cad,e=ev,z=n):
        try:verify_transition(a,z,z["reconciliacao_v938_2"],{"cadastro":c,"coleta":e},base,cohort,C)
        except (ValueError,KeyError,ArithmeticError):return
        raise AssertionError("Controle negativo falhou")
    t=copy.deepcopy(old);t["registro_fonte"]["cnpj_caixa"]="00000000000000";rejects(a=t)
    t=copy.deepcopy(cad);t["subclasses"]=[{}];rejects(c=t)
    t=copy.deepcopy(ev);t["serie"].pop();rejects(e=t)
    t=copy.deepcopy(ev);t["serie"]=[[d,"1.355006" if d=="2026-11-17" else v] for d,v in t["serie"]];rejects(e=t)
    t=copy.deepcopy(n);t["registro_fonte"]["rentabilidades"]["12m"]["retorno_pct"]="999";rejects(z=t)
    t=copy.deepcopy(ev);t["cdi_diario"].pop();rejects(e=t)
    t=copy.deepcopy(n);t["reconciliacao_v938_2"]["sha256_anterior"]="0";rejects(z=t)
    Path("prova-v938-2.json").write_text(json.dumps({"candidato":n,"evidencia":{"cadastro":cad,"coleta":ev},**FLAGS},ensure_ascii=False,indent=2))
    print("V938.2 aprovado; 7 controles negativos; apenas 6535 alterado; grupos preservados",h(n),n["registro_fonte"]["rentabilidades"],flush=True)
if __name__=="__main__":main()
