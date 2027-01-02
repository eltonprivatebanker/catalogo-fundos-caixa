"""V937.8 — ingresso nominal isolado de 5053; nenhuma escrita em base publicada."""
import copy, hashlib, json, runpy
from pathlib import Path
from datetime import date
from decimal import Decimal
ROOT=Path(__file__).resolve().parent
S="5053"; CNPJ="03737227000102"; NAME="CAIXA FIF SEBRAE RF LP - RESP LTDA"
LEGAL="CAIXA SEBRAE FUNDO DE INVESTIMENTO FINANCEIRO RENDA FIXA LONGO PRAZO - RESPONSABILIDADE LIMITADA"
OLD_HASH="43598815f77ae4ac2092c2770838ed58c99a87a6affe3e8c0d336442085dfa7d"
ASSET_HASH="62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9"
ANCHORS={"2026-11-17":"18.996399","2026-11-16":"18.986052","2026-10-30":"18.890128","2025-12-31":"16.929985","2025-11-18":"16.666219"}
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
def need(ok,msg):
    if not ok:raise ValueError(msg)
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
def locked(x):return all(x.get(k) is False for k in FLAGS)
def registry(R):
    z,meta=R["download"](R["BASE"]+"CAD/DADOS/registro_fundo_classe.zip")
    funds=[];classes=[];subs=[]
    with z:
        names={Path(n).name.lower():n for n in z.namelist() if n.lower().endswith(".csv")}
        need(all(k in names for k in ("registro_fundo.csv","registro_classe.csv","registro_subclasse.csv")),"Registro incompleto")
        for r in R["rows"](z,names["registro_fundo.csv"]):
            if R["digits"](r.get("cnpj_fundo"))==CNPJ:funds.append(r)
        for r in R["rows"](z,names["registro_classe.csv"]):
            if R["digits"](r.get("cnpj_classe"))==CNPJ:classes.append(r)
        ids={r["id_registro_classe"] for r in classes}
        for r in R["rows"](z,names["registro_subclasse.csv"]):
            if r.get("id_registro_classe") in ids:subs.append(r)
    return {"fundos":funds,"classes":classes,"subclasses":subs,"fonte":meta}
def identity(cad):
    classes=cad["classes"];funds=cad["fundos"]
    need(len(classes)==1 and not cad["subclasses"],"Classe ou subclasse ambigua")
    cl=classes[0]
    active=[x for x in funds if x.get("situacao")=="Em Funcionamento Normal"]
    inactive=[x for x in funds if x.get("situacao")!="Em Funcionamento Normal"]
    need(len(active)==1 and all(x.get("situacao")=="Cancelado" and x.get("data_cancelamento") for x in inactive),"Pais concorrentes")
    f=active[0]
    need(cl["situacao"]=="Em Funcionamento Normal" and cl["cnpj_classe"]==f["cnpj_fundo"]==CNPJ and cl["id_registro_fundo"]==f["id_registro_fundo"],"Vinculo cadastral divergente")
    need(cl["denominacao_social"]==f["denominacao_social"]==LEGAL and f["tipo_fundo"]=="FI" and cl["tipo_classe"]=="Classes de Cotas de Fundos FIF","Natureza ou nome divergente")
    need(all(str(x).isdigit() and int(x)>0 for x in (cl["id_registro_fundo"],cl["id_registro_classe"])),"ID invalido")
    return {"cnpj_financeiro":CNPJ,"id_registro_fundo":cl["id_registro_fundo"],"id_registro_classe":cl["id_registro_classe"],"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":cl["tipo_classe"]}
def candidate(old,base,cad,obs,rates,ev,C,ref,cohort=None):
    first=h(old)==OLD_HASH
    need((first or valid(old)) and old["siico"]==S and locked(old) and locked(old["registro_fonte"]),"Linha anterior divergente")
    need((first and ref=="2026-12-30") or (not first and ref>old["data_referencia_financeira"]),"Ingresso ou recorrencia fora da referencia autorizada")
    need(base["sha256_asset"]==ASSET_HASH and len([r for r in base["registros"] if r["registro_fonte"]["cnpj_caixa"]==CNPJ])==1,"Asset/identidade duplicada")
    ident=identity(cad)
    end=date.fromisoformat(ref);start=date(2025,11,4)
    need(ev.get("fonte_cdi",{}).get("sha256") and len(ev["fontes_cvm"])>=14,"Fontes incompletas")
    C["cal_check"](rates,start,end)
    need(set(obs)==set(rates) and all(len(v)==1 and v[0] is not None and v[0]>0 for v in obs.values()),"Lacunas ou cotas invalidas")
    q={d:v[0] for d,v in obs.items()}
    need(all(q.get(date.fromisoformat(d))==Decimal(v) for d,v in ANCHORS.items()),"Ancora divergente")
    need(all(abs(q[b]/q[a]-1)<Decimal("0.10") for a,b in zip(sorted(q),sorted(q)[1:])),"Salto historico")
    if ref=="2026-12-30":need(q[end]==Decimal("19.282342"),"Cota de ingresso divergente")
    z=copy.deepcopy(old["registro_fonte"])
    z["status"]="candidato_alias_explicito";z["candidato"]=ident
    z["evidencias"]={"nome_cvm":LEGAL,"razao_social_caixa":"SEBRAE CLASSE DE FUNDO DE INVESTIMENTO FINANCEIRO RENDA FIXA LONGO PRAZO - RESPONSABILIDADE LIMITADA","regra":"ingresso nominal V937.8, cinco ancoras, CNPJ e classe ativa unica","alias_motivo":"estrutura e denominacao SEBRAE/CAIXA"}
    z["asset"]["ancoras"]=[{**a,"cvm":str(q[date.fromisoformat(a["data"])]),"status":"exata"} for a in z["asset"]["ancoras"]]
    z["asset"]["cvm_mesma_data"]=str(q[date.fromisoformat(z["asset"]["data"])]);z["asset"]["diferenca_pct"]="0"
    z["financeiro"]={"status":"cotas_localizadas_experimental","ultima_cota":{"data":ref,"cota":str(q[end]),"fonte":next(a["url"] for a in ev["fontes_cvm"] if a["url"].endswith(ref[:7].replace("-","")+".zip"))},"observacoes":[],"dias_cota_valida":len(q),"datas_conflitantes":[],"datas_com_outra_identidade":0,"primeira_cota_janela":str(min(q))}
    z["cota_data_comum"]=str(q[end])
    z["rentabilidades"]={}
    for p in C["PERIODS"]:
        got=C["R"]["compute"](q,rates,end,p);need(got["status"]=="calculado_preliminar","Periodo indisponivel "+p)
        peers=[g for g in (cohort or base)["grupos_comparaveis"] if g["periodo"]==p and g["fim"]==ref]
        need(len(peers)==1,"Sem grupo de comparacao "+p);g=peers[0]
        need(g["base"]==got["base"] and g["dias_cdi"]==got["dias_cdi"] and abs(Decimal(g["cdi_pct"])-Decimal(got["cdi_pct"]))<Decimal("0.0000001"),"CDI/intervalo divergente "+p)
        got["cdi_pct"]=g["cdi_pct"];got["percentual_cdi"]=str(Decimal(got["retorno_pct"])/Decimal(got["cdi_pct"])*100)
        z["rentabilidades"][p]=got
    proof={"versao":"937.8","siico":S,"sha256_anterior":h(old),"identidade":ident,"sha256_cadastro":cad["fonte"]["sha256"],"sha256_cdi":ev["fonte_cdi"]["sha256"],"ancoras":ANCHORS,"dias":len(q),"referencia":ref,"sem_cota_anterior":first,**FLAGS}
    return {**old,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"identidade_proposta":ident,"registro_fonte":z,"ingresso_v937_8":proof}
APPROVED="1ec59d12a0087d9d828e6f2fb2d2978333ecac1c7140c14229d47186d5e43f37"
def valid(n):
    try:
        f=n["registro_fonte"];p=n["ingresso_v937_8"];i=p["identidade"]
        return (n["siico"]==S and f["codigo_siico"]==S and f["cnpj_caixa"]==CNPJ and f["nome_caixa"]==NAME and locked(n) and locked(f) and locked(p)
          and n["estado"]=="avanco_simulado" and n["motivo"] is None and n["cota_publica_reproduzida"] is None and p["versao"]=="937.8" and p["siico"]==S and p["ancoras"]==ANCHORS
          and p["referencia"]==n["data_referencia_financeira"]==n["data_snapshot_origem"]==f["financeiro"]["ultima_cota"]["data"] and Decimal(f["cota_data_comum"])==Decimal(f["financeiro"]["ultima_cota"]["cota"])>0
          and f["candidato"]==n["identidade_proposta"]==i and i["cnpj_financeiro"]==CNPJ and i["id_subclasse"] is None and i["tipo_fundo"]=="FI" and i["tipo_classe"]=="Classes de Cotas de Fundos FIF"
          and all(f["rentabilidades"][k]["status"]=="calculado_preliminar" and f["rentabilidades"][k]["fim"]==p["referencia"] for k in ("dia","mes","ano","12m")))
    except (KeyError,TypeError,ValueError,ArithmeticError):return False
def verify_transition(old,new,proof,cad,ev):
    need(valid(new) and new["ingresso_v937_8"]==proof and proof["sha256_anterior"]==h(old),"Prova nominal divergente")
    need(identity(cad)==new["identidade_proposta"] and proof["sha256_cadastro"]==cad["fonte"]["sha256"] and proof["sha256_cdi"]==ev["fonte_cdi"]["sha256"] and bool(ev["fontes_cvm"]),"Fonte da prova divergente")
    if h(old)==OLD_HASH:
        need(proof["sem_cota_anterior"] is True and h(new)==APPROVED,"Ingresso diferente do teste integral autorizado")
    else:
        need(valid(old) and proof["sem_cota_anterior"] is False and new["data_referencia_financeira"]>old["data_referencia_financeira"],"Recorrencia invalida")
    return True
def prepare(old,base,src,raw,C):
    ref=raw["data_referencia"]
    if old["data_referencia_financeira"] and ref<=old["data_referencia_financeira"]:return None
    need(raw["sha256_asset"]==ASSET_HASH and locked(raw),"Origem comercial divergente")
    cad=registry(C["R"]);ident=identity(cad)
    target={"siico":S,"data_referencia_financeira":ref,"registro_fonte":{"candidato":ident,"rentabilidades":{}}}
    obs,rates,ev=C["collect"]([(old,target)])
    n=candidate(old,base,cad,obs[S],rates,ev,C,ref,cohort=src)
    if old["data_referencia_financeira"]:
        need(C["screen"](old,n,True) is None and C["verify_series"](old,n,obs[S],rates) is None,"Recorrencia nao reproduzida")
    verify_transition(old,n,n["ingresso_v937_8"],cad,ev)
    return n,{"cadastro":cad,"coleta":ev}

def main():
    C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
    ptr=C["read"](ROOT/"publicacao-v934/atual.json");base=C["checked_pointer"](ptr)
    old=next(x for x in base["registros"] if x["siico"]==S)
    ref=max(r["data_referencia_financeira"] or "" for r in base["registros"]);need(ref=="2026-12-30","Requer nova analise da data-base")
    cad=registry(C["R"]);ident=identity(cad)
    print("Identidade nominal confirmada",ident,flush=True)
    target={"siico":S,"data_referencia_financeira":ref,"registro_fonte":{"candidato":ident,"rentabilidades":{}}}
    obs,rates,ev=C["collect"]([(old,target)])
    n=candidate(old,base,cad,obs[S],rates,ev,C,ref)
    def rejected(o=old,b=base,c=cad,q=obs[S],r=rates):
        try:candidate(o,b,c,q,r,ev,C,ref)
        except ValueError:return
        raise AssertionError("Entrada invalida aceita")
    t=copy.deepcopy(old);t["registro_fonte"]["cnpj_caixa"]="00000000000000";rejected(o=t)
    t=copy.deepcopy(cad);t["subclasses"]=[{"id_subclasse":"X"}];rejected(c=t)
    t=copy.deepcopy(cad);next(f for f in t["fundos"] if f["situacao"]=="Cancelado")["situacao"]="Em Funcionamento Normal";rejected(c=t)
    t=copy.deepcopy(obs[S]);t.pop(date(2026,11,17));rejected(q=t)
    t=copy.deepcopy(obs[S]);t[date(2026,11,17)]=[Decimal("18.996400")];rejected(q=t)
    t=copy.deepcopy(obs[S]);t[date(2026,12,30)]=[Decimal("19.282342"),Decimal("19.282342")];rejected(q=t)
    t=copy.deepcopy(rates);t.pop(date(2026,12,30));rejected(r=t)
    rows=[n if x["siico"]==S else x for x in base["registros"]]
    need(sum(a!=b for a,b in zip(rows,base["registros"]))==1,"Alteracao fora do escopo")
    groups=C["M"]["groups"](rows);need(len(groups)==len(base["grupos_comparaveis"]),"Grupos incompatíveis")
    result={"versao":"937.8","modo":"teste_isolado","sha256_base":ptr["sha256_payload"],"candidato":n,"evidencias":ev,"teste_controles_negativos":7,**FLAGS}
    Path("ingresso-sebrae-v937-8.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print("V937.8 candidato aprovado; 7 controles negativos; serie",n["registro_fonte"]["cota_data_comum"],n["registro_fonte"]["rentabilidades"],flush=True)
if __name__=="__main__":main()
