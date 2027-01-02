"""V939: uma coleta oficial por lote; analise e promocao estritamente nominais."""
import copy, hashlib, json, runpy
from pathlib import Path
from datetime import date
from decimal import Decimal as D, ROUND_HALF_UP
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
G=runpy.run_path(str(ROOT/"politica-giant-v938-2.py"))
need,h,locked,same,iso,FLAGS,ASSET_HASH,FIRST=(G[k] for k in ("need","h","locked","same","iso","FLAGS","ASSET_HASH","FIRST"))
FILA=json.loads((ROOT/"autorizacao-lote-a-v939.json").read_text())
APPROVED={s for s,c in FILA.items() if "anbima" in c}
START=iso("2025-11-04")
def registry(R, ids):
    z,meta=R["download"](R["BASE"]+"CAD/DADOS/registro_fundo_classe.zip")
    by={FILA[s]["cnpj"]:s for s in ids}
    cad={s:{"fundos":[],"classes":[],"subclasses":[],"fonte":meta} for s in ids}
    with z:
        names={Path(n).name.lower():n for n in z.namelist()}
        for kind,col,file in [("fundos","cnpj_fundo","registro_fundo.csv"),("classes","cnpj_classe","registro_classe.csv")]:
            for r in R["rows"](z,names[file]):
                s=by.get(R["digits"](r.get(col)))
                if s:cad[s][kind].append(r)
        class_ids={r["id_registro_classe"]:s for s in ids for r in cad[s]["classes"]}
        for r in R["rows"](z,names["registro_subclasse.csv"]):
            s=class_ids.get(r.get("id_registro_classe"))
            if s:cad[s]["subclasses"].append(r)
    return cad
def identity(cad,R,c):
    need(len(cad["classes"])==len(cad["fundos"])==1 and not cad["subclasses"],"Cadastro ambiguo")
    f=cad["fundos"][0];cl=cad["classes"][0]
    need(R["digits"](f["cnpj_fundo"])==R["digits"](cl["cnpj_classe"])==c["cnpj"] and f["situacao"]==cl["situacao"]=="Em Funcionamento Normal" and f["id_registro_fundo"]==cl["id_registro_fundo"] and f["denominacao_social"]==cl["denominacao_social"]==c["legal"] and f["tipo_fundo"]=="FI" and cl["tipo_classe"]=="Classes de Cotas de Fundos FIF","Identidade divergente")
    return {"cnpj_financeiro":c["cnpj"],"id_registro_fundo":cl["id_registro_fundo"],"id_registro_classe":cl["id_registro_classe"],"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":cl["tipo_classe"]}
def collect(C,ref,ids):
    R=C["R"];end=iso(ref);cad=registry(R,ids)
    rates,bc=R["official_cdi"](START,end);cal=C["cal_check"](rates,START,end)
    obs={s:[] for s in ids};other=defaultdict(int);sources=[]
    by={FILA[s]["cnpj"]:s for s in ids}
    for month in R["months"](START,end):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for r in R["rows"](z,member):
                    s=by.get(R["digits"](R["value"](r,"cnpj_fundo_classe","cnpj_fundo")))
                    if not s:continue
                    d=iso(R["value"](r,"dt_comptc"))
                    if not START<=d<=end:continue
                    if R["value"](r,"id_subclasse"):other[s]+=1
                    v=R["decimal"](R["value"](r,"vl_quota"));obs[s].append([str(d),str(v) if v is not None else None])
        print("V939 CVM",month,flush=True)
    shared={"inicio":str(START),"fim":ref,"calendario":cal,"fonte_cdi":bc,"fontes_cvm":sources,"cdi_diario":[[str(d),str(v)] for d,v in sorted(rates.items())]}
    return {s:{"cadastro":cad[s],"coleta":{**shared,"serie":sorted(obs[s],key=lambda x:x[0]),"outras_identidades":other[s]}} for s in ids}
def valid(n,c):
    try:
        z=n["registro_fonte"];p=n["reconciliacao_v939"]
        return n["siico"]==z["codigo_siico"]==p["siico"] and z["cnpj_caixa"]==c["cnpj"] and z["nome_caixa"]==c["nome"] and all(locked(x) for x in (n,z,p)) and n["estado"]=="avanco_simulado" and n["motivo"] is None and n["cota_publica_reproduzida"]==c["prior"] and n["identidade_proposta"]==z["candidato"]==p["identidade"] and same(z["candidato"],{"cnpj_financeiro":c["cnpj"],"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":"Classes de Cotas de Fundos FIF"}) and p["anbima"]==c["anbima"] and p["ancoras"]==c["ancoras"] and p["referencia"]==n["data_referencia_financeira"]==n["data_snapshot_origem"]==z["financeiro"]["ultima_cota"]["data"] and D(z["cota_data_comum"])==D(z["financeiro"]["ultima_cota"]["cota"])>0
    except (KeyError,TypeError,ValueError,ArithmeticError):return False
def audit(old,base,e,C,ref):
    s=old["siico"];c=FILA[s];R=C["R"];first=h(old)==c["sha256_anterior"]
    need((first or (s in APPROVED and valid(old,c))) and all(locked(x) for x in (old,old["registro_fonte"])) and (not first or ref==FIRST) and ref>old["data_referencia_financeira"],"Entrada/referencia invalida")
    need(base["sha256_asset"]==ASSET_HASH and sum(x["registro_fonte"]["cnpj_caixa"]==c["cnpj"] for x in base["registros"])==1,"Base divergente")
    cad=e["cadastro"];ev=e["coleta"];ident=identity(cad,R,c);z=copy.deepcopy(old["registro_fonte"]);need(same(ident,z["candidato"]),"Identidade alterada")
    q={iso(d):D(v) for d,v in ev["serie"]};rates={iso(d):D(v) for d,v in ev["cdi_diario"]};end=iso(ref)
    need(ev["inicio"]==str(START) and ev["fim"]==ref and ev["outras_identidades"]==0 and q and len(q)==len(ev["serie"]) and len(rates)==len(ev["cdi_diario"]) and set(q)=={d for d in rates if d>=min(q)} and end in q and all(v>0 for v in q.values()) and all(0<=v<1 for v in rates.values()),"Serie invalida")
    need(C["cal_check"](rates,START,end)==ev["calendario"] and ev["fonte_cdi"]["sha256"] and len(ev["fontes_cvm"])==len(list(R["months"](START,end))),"Calendario/fontes divergentes")
    need(all(q.get(iso(a["data"]))==D(a["cvm"]) for a in c["ancoras"]) and all(abs(q[b]/q[a]-1)<D(".10") for a,b in zip(sorted(q),sorted(q)[1:])),"Ancora/salto divergente")
    need({a["data"]:D(a["asset"]) for a in z["asset"]["ancoras"]}=={a["data"]:D(a["asset"]) for a in c["ancoras"]} and D(z["asset"]["cota"])==D(c["ancoras"][0]["asset"]),"Asset alterada")
    before=iso(old["data_referencia_financeira"]);need(q.get(before)==D(z["cota_data_comum"]),"Cota anterior divergente")
    for p in C["PERIODS"]:
        a=z["rentabilidades"][p];b=R["compute"](q,rates,before,p)
        need(a["status"]==b["status"],"Status anterior "+p)
        if a["status"]=="historico_insuficiente":
            need(all(a.get(k) is None and b.get(k) is None for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Historico anterior "+p)
        else:
            need(a["status"]=="calculado_preliminar" and all(a[k]==b[k] for k in ("base","fim","dias_cdi")) and all(abs(D(a[k])-D(b[k]))<=D(".0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Reproducao anterior "+p)
    ret={p:R["compute"](q,rates,end,p) for p in C["PERIODS"]}
    return z,ident,q,ret
def build(old,base,e,C,ref,cohort):
    s=old["siico"];c=FILA[s];need(s in APPROVED,"Sem autorizacao nominal")
    z,ident,q,ret=audit(old,base,e,C,ref);ev=e["coleta"];end=iso(ref)
    need(min(q)==START and [a["data"] for a in c["ancoras"] if a["status"]=="divergente"]==["2026-11-17"],"Excecao fora da politica")
    anb=c["anbima"];rounded=lambda v:D(v).quantize(D(".01"),rounding=ROUND_HALF_UP)
    need(rounded(100*(q[iso("2026-11-17")]/q[iso("2026-11-16")]-1))==D(anb["retorno_pct"]),"Corroboracao diaria divergente")
    # Reproduce the independent 12m observation on every run, even after the reference advances.
    rates={iso(d):D(v) for d,v in ev["cdi_diario"]}
    need(rounded(C["R"]["compute"](q,rates,iso(anb["data_retorno_12m"]),"12m")["retorno_pct"])==D(anb["retorno_12m_pct"]),"Corroboracao 12m divergente")
    z["candidato"]=ident;z["evidencias"]={**z["evidencias"],"nome_cvm":c["legal"],"situacao_classe":"Em Funcionamento Normal","regra":"V939 lote nominal; identidade, serie integral, ancora corroborada"}
    z["asset"]["ancoras"]=[{**a,"cvm":str(q[iso(a["data"])])} for a in c["ancoras"]]
    z["financeiro"]={"status":"cotas_localizadas_experimental","ultima_cota":{"data":ref,"cota":str(q[end]),"fonte":next(x["url"] for x in ev["fontes_cvm"] if x["url"].endswith(ref[:7].replace("-","")+".zip"))},"observacoes":[],"dias_cota_valida":len(q),"datas_conflitantes":[],"datas_com_outra_identidade":0,"primeira_cota_janela":str(min(q))}
    z["cota_data_comum"]=str(q[end]);z["rentabilidades"]={}
    for p,got in ret.items():
        need(got["status"]=="calculado_preliminar","Periodo indisponivel")
        peers=[g for g in cohort["grupos_comparaveis"] if g["periodo"]==p and g["fim"]==ref and any(t not in APPROVED for t in g["siicos"])]
        need(len(peers)==1,"Grupo comparavel ausente "+p);g=peers[0]
        need(g["base"]==got["base"] and g["dias_cdi"]==got["dias_cdi"] and abs(D(g["cdi_pct"])-D(got["cdi_pct"]))<D(".0000001"),"Grupo CDI divergente")
        got["cdi_pct"]=g["cdi_pct"];got["percentual_cdi"]=str(D(got["retorno_pct"])/D(got["cdi_pct"])*100);z["rentabilidades"][p]=got
    proof={"versao":"939","siico":s,"sha256_anterior":h(old),"identidade":ident,"sha256_cadastro":h(e["cadastro"]),"sha256_coleta":h(ev),"ancoras":c["ancoras"],"anbima":anb,"referencia":ref,**FLAGS}
    n={**old,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"cota_publica_reproduzida":c["prior"],"identidade_proposta":ident,"registro_fonte":z,"reconciliacao_v939":proof}
    need(valid(n,c),"Candidato invalido")
    return n
def prepare(oi,base,src,raw,C):
    ref=raw["data_referencia"];due={s for s in APPROVED if ref>oi[s]["data_referencia_financeira"]}
    if not due:return {},{}
    need(raw["sha256_asset"]==ASSET_HASH and locked(raw),"Origem divergente")
    ev=collect(C,ref,due);results={};errors={}
    for s in sorted(due):
        try:results[s]=(build(oi[s],base,ev[s],C,ref,src),ev[s])
        except Exception as ex:errors[s]=type(ex).__name__+": "+str(ex)[:250]
    return results,errors
def verify_transition(old,new,proof,e,base,cohort,C):
    s=old["siico"];need(s in APPROVED and valid(new,FILA[s]) and new["reconciliacao_v939"]==proof,"Prova divergente")
    need(build(old,base,e,C,new["data_referencia_financeira"],cohort)==new,"Candidato nao reproduzido")
    return True
def main():
    C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
    ptr=C["read"](ROOT/"publicacao-v934/atual.json");base=C["checked_pointer"](ptr)
    oi={x["siico"]:x for x in base["registros"]};ev=collect(C,FIRST,FILA);results={};report={}
    for s in FILA:
        try:
            z,ident,q,ret=audit(oi[s],base,ev[s],C,FIRST)
            report[s]={"serie":len(q),"inicio":str(min(q)),"cota":str(q[iso(FIRST)]),"retornos":ret,"estado":"aguarda_corroboracao_nominal"}
            if s in APPROVED:
                results[s]=build(oi[s],base,ev[s],C,FIRST,base);report[s]["estado"]="aprovado"
        except Exception as ex:report.setdefault(s,{})["estado"]="bloqueado: "+type(ex).__name__+": "+str(ex)
        print(s,report[s],flush=True)
    rows=[results.get(x["siico"],x) for x in base["registros"]]
    cohort={**base,"registros":rows,"grupos_comparaveis":C["M"]["groups"](rows)}
    need({a["siico"] for a,b in zip(rows,base["registros"]) if a!=b}==set(results) and set(results)<=APPROVED and len({(g["periodo"],g["fim"]) for g in cohort["grupos_comparaveis"]})==len(cohort["grupos_comparaveis"]),"Escopo/grupos divergentes")
    for s,n in results.items():
        verify_transition(oi[s],n,n["reconciliacao_v939"],ev[s],base,cohort,C)
        def rejects(a=oi[s],e=ev[s],z=n):
            try:verify_transition(a,z,z["reconciliacao_v939"],e,base,cohort,C)
            except (ValueError,TypeError,KeyError,ArithmeticError):return
            raise AssertionError("Controle negativo falhou")
        t=copy.deepcopy(oi[s]);t["registro_fonte"]["cnpj_caixa"]="00000000000000";rejects(a=t)
        t=copy.deepcopy(ev[s]);t["cadastro"]["subclasses"]=[{}];rejects(e=t)
        t=copy.deepcopy(ev[s]);t["coleta"]["serie"].pop();rejects(e=t)
        t=copy.deepcopy(ev[s]);t["coleta"]["serie"].append(t["coleta"]["serie"][0]);rejects(e=t)
        t=copy.deepcopy(ev[s]);t["coleta"]["serie"]=[[d,"999" if d=="2026-11-17" else v] for d,v in t["coleta"]["serie"]];rejects(e=t)
        t=copy.deepcopy(n);t["registro_fonte"]["rentabilidades"]["12m"]["retorno_pct"]="999";rejects(z=t)
        t=copy.deepcopy(ev[s]);t["coleta"]["cdi_diario"].pop();rejects(e=t)
        t=copy.deepcopy(n);t["reconciliacao_v939"]["sha256_anterior"]="0";rejects(z=t)
    for s in set(FILA)-APPROVED:
        try:build(oi[s],base,ev[s],C,FIRST,base)
        except ValueError:continue
        raise AssertionError("Promocao sem autorizacao")
    Path("prova-v939.json").write_text(json.dumps({"diagnostico":report,"candidatos":results,"evidencias":ev,**FLAGS},ensure_ascii=False,indent=2))
    print("V939 aprovados",sorted(results),"pendentes",sorted(set(FILA)-set(results)),"controles negativos",8*len(results)+len(FILA)-len(APPROVED),flush=True)
    need(set(results)==APPROVED,"Nem toda autorizacao passou; nao implantar")
if __name__=="__main__":main()
