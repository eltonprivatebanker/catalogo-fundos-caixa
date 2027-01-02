"""V937.9 — ingresso nominal ARX de 7938; nenhuma escrita em base publicada."""
import copy, hashlib, json, runpy
from pathlib import Path
from datetime import date
from decimal import Decimal,ROUND_HALF_UP
ROOT=Path(__file__).resolve().parent
S="7938"; CNPJ="60138811000185"; NAME="CAIXA EXPERT ARX IPCA DEB INCENT FIC FIF RF CRED PRIV - RESP LTDA"
LEGAL="CAIXA EXPERT ARX IPCA"
OLD_ROW=json.loads("{\"siico\":\"7938\",\"estado\":\"referencia_publica_preservada\",\"motivo\":\"fora_do_lote_financeiro_p3\",\"data_snapshot_origem\":\"2026-12-08\",\"data_referencia_financeira\":null,\"cota_publica_reproduzida\":null,\"identidade_proposta\":null,\"registro_fonte\":{\"codigo_siico\":\"7938\",\"nome_caixa\":\"CAIXA EXPERT ARX IPCA DEB INCENT FIC FIF RF CRED PRIV - RESP LTDA\",\"cnpj_caixa\":\"60138811000185\",\"status_anterior\":\"cnpj_classe_exato_nome_revisar\",\"status_financeiro\":\"nao_validado\",\"historico_auditoria_anterior\":{\"status\":\"divergencia_historica_revisar\",\"ancoras_exatas\":4,\"cnpj\":\"60138811000185\"},\"status\":\"nome_cadastral_residual\",\"candidato\":null,\"evidencias\":{},\"homologado\":false,\"aplicar\":false,\"publicar\":false,\"financeiro\":{\"status\":\"identidade_pendente\",\"ultima_cota\":null,\"observacoes\":[],\"dias_cota_valida\":0},\"asset\":{\"data\":\"2026-11-17\",\"cota\":\"1.14053452\",\"cvm_mesma_data\":null,\"diferenca_pct\":null,\"ancoras\":[{\"data\":\"2026-11-17\",\"asset\":\"1.14053452\",\"cvm\":null,\"status\":\"sem_cvm_mesma_data\"},{\"data\":\"2026-11-16\",\"asset\":\"1.14054977\",\"cvm\":null,\"status\":\"sem_cvm_mesma_data\"},{\"data\":\"2026-10-30\",\"asset\":\"1.145117\",\"cvm\":null,\"status\":\"sem_cvm_mesma_data\"},{\"data\":\"2025-12-31\",\"asset\":\"1.07869757\",\"cvm\":null,\"status\":\"sem_cvm_mesma_data\"},{\"data\":\"2025-11-18\",\"asset\":\"1.07056012\",\"cvm\":null,\"status\":\"sem_cvm_mesma_data\"}],\"retornos_asset\":{\"dia\":\"-0.001337074488209313\",\"mes\":\"-0.4001757025701304\",\"ano\":\"5.732556716522501\",\"12m\":\"6.5362419814405195\"}},\"categoria_caixa\":\"Renda Fixa\",\"benchmark_caixa\":\"IMA-B5\",\"rentabilidades\":{\"dia\":{\"status\":\"nao_calculado\",\"fim\":\"2026-12-08\",\"base\":null,\"retorno_pct\":null,\"cdi_pct\":null,\"percentual_cdi\":null},\"mes\":{\"status\":\"nao_calculado\",\"fim\":\"2026-12-08\",\"base\":null,\"retorno_pct\":null,\"cdi_pct\":null,\"percentual_cdi\":null},\"ano\":{\"status\":\"nao_calculado\",\"fim\":\"2026-12-08\",\"base\":null,\"retorno_pct\":null,\"cdi_pct\":null,\"percentual_cdi\":null},\"12m\":{\"status\":\"nao_calculado\",\"fim\":\"2026-12-08\",\"base\":null,\"retorno_pct\":null,\"cdi_pct\":null,\"percentual_cdi\":null}},\"cota_data_comum\":null},\"homologado\":false,\"publicar\":false,\"aplicar\":false}")
ASSET_HASH="62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9"
ANCHORS={"2026-11-17":"1.14399658","2026-11-16":"1.14054977","2026-10-30":"1.145117","2025-12-31":"1.07869757","2025-11-18":"1.07056012"}
ASSET_17="1.14053452"
ANBIMA={"url_indicadores":"https://data.anbima.com.br/fundos/C0001255002/indicadores","url_cotas":"https://data.anbima.com.br/fundos/C0001255002/dados-periodicos","classe":"C0001255002","cnpj":CNPJ,"consulta":"2027-01-02","atualizado":"2026-12-31 13:21","periodo":["2026-11-16","2026-11-17"],"retorno_pct":"0.30","retorno_12m_pct":"8.67","cotas_6_decimais":{"2026-11-30":"1.152773","2026-12-29":"1.168614","2026-12-30":"1.171636"},"observacao":"Valores informados pelos responsaveis, nao verificados pela ANBIMA; corroboracao arredondada, nao substitui CVM nem prova a causa da divergencia."}
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
def need(ok,msg):
    if not ok:raise ValueError(msg)
def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
OLD_HASH=h(OLD_ROW)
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
    need(LEGAL in cl["denominacao_social"] and LEGAL in f["denominacao_social"] and f["tipo_fundo"]=="FI" and cl["tipo_classe"]=="Classes de Cotas de Fundos FIF","Natureza ou nome divergente")
    need(cl["id_registro_fundo"]=="84591" and cl["id_registro_classe"]=="21704","ID nominal alterado")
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
    need((q[date(2026,11,17)]/q[date(2026,11,16)]*100-100).quantize(Decimal(".01"),rounding=ROUND_HALF_UP)==Decimal(ANBIMA["retorno_pct"]),"Retorno ANBIMA 17/11 divergente")
    need(all(q[date.fromisoformat(d)].quantize(Decimal(".000001"),rounding=ROUND_HALF_UP)==Decimal(v) for d,v in ANBIMA["cotas_6_decimais"].items()),"Cotas ANBIMA divergentes")
    need(C["R"]["compute"](q,rates,date(2026,12,30),"12m")["status"]=="calculado_preliminar" and Decimal(C["R"]["compute"](q,rates,date(2026,12,30),"12m")["retorno_pct"]).quantize(Decimal(".01"),rounding=ROUND_HALF_UP)==Decimal(ANBIMA["retorno_12m_pct"]),"12m ANBIMA divergente")
    if ref=="2026-12-30":need(q[end]==Decimal("1.17163567"),"Cota de ingresso divergente")
    z=copy.deepcopy(old["registro_fonte"])
    z["status"]="candidato_alias_explicito";z["candidato"]=ident
    z["evidencias"]={"nome_cvm":cad["classes"][0]["denominacao_social"],"razao_social_caixa":NAME,"regra":"ingresso nominal V937.9, quatro ancoras exatas e divergencia datada corroborada por retorno ANBIMA, CNPJ e classe ativa unica","alias_motivo":"denominacao abreviada ARX CAIXA"}
    z["asset"]["ancoras"]=[{**a,"cvm":str(q[date.fromisoformat(a["data"])]),"status":"exata" if Decimal(a["asset"])==q[date.fromisoformat(a["data"])] else "divergente"} for a in z["asset"]["ancoras"]]
    need([a["data"] for a in z["asset"]["ancoras"] if a["status"]=="divergente"]==["2026-11-17"] and z["asset"]["cota"]==ASSET_17,"Divergencia fora da data nominal")
    z["asset"]["cvm_mesma_data"]=str(q[date.fromisoformat(z["asset"]["data"])]);z["asset"]["diferenca_pct"]=str((q[date(2026,11,17)]/Decimal(ASSET_17)-1)*100)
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
    proof={"versao":"937.9","siico":S,"sha256_anterior":h(old),"identidade":ident,"sha256_cadastro":cad["fonte"]["sha256"],"sha256_cdi":ev["fonte_cdi"]["sha256"],"ancoras":ANCHORS,"divergencia_nominal":{"data":"2026-11-17","asset":ASSET_17,"cvm":ANCHORS["2026-11-17"]},"anbima":ANBIMA,"dias":len(q),"referencia":ref,"sem_cota_anterior":first,**FLAGS}
    return {**old,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":ref,"data_referencia_financeira":ref,"identidade_proposta":ident,"registro_fonte":z,"ingresso_v937_9":proof}
APPROVED=None  # apenas teste isolado; fixar hash antes de integrar
def valid(n):
    try:
        f=n["registro_fonte"];p=n["ingresso_v937_9"];i=p["identidade"]
        return (n["siico"]==S and f["codigo_siico"]==S and f["cnpj_caixa"]==CNPJ and f["nome_caixa"]==NAME and locked(n) and locked(f) and locked(p)
          and n["estado"]=="avanco_simulado" and n["motivo"] is None and n["cota_publica_reproduzida"] is None and p["versao"]=="937.9" and p["siico"]==S and p["ancoras"]==ANCHORS and p["anbima"]==ANBIMA and p["divergencia_nominal"]=={"data":"2026-11-17","asset":ASSET_17,"cvm":ANCHORS["2026-11-17"]}
          and p["referencia"]==n["data_referencia_financeira"]==n["data_snapshot_origem"]==f["financeiro"]["ultima_cota"]["data"] and Decimal(f["cota_data_comum"])==Decimal(f["financeiro"]["ultima_cota"]["cota"])>0
          and f["candidato"]==n["identidade_proposta"]==i and i["cnpj_financeiro"]==CNPJ and i["id_registro_fundo"]=="84591" and i["id_registro_classe"]=="21704" and i["id_subclasse"] is None and i["tipo_fundo"]=="FI" and i["tipo_classe"]=="Classes de Cotas de Fundos FIF"
          and all(f["rentabilidades"][k]["status"]=="calculado_preliminar" and f["rentabilidades"][k]["fim"]==p["referencia"] for k in ("dia","mes","ano","12m")))
    except (KeyError,TypeError,ValueError,ArithmeticError):return False
def verify_transition(old,new,proof,cad,ev):
    need(valid(new) and new["ingresso_v937_9"]==proof and proof["sha256_anterior"]==h(old),"Prova nominal divergente")
    need(identity(cad)==new["identidade_proposta"] and proof["sha256_cadastro"]==cad["fonte"]["sha256"] and proof["sha256_cdi"]==ev["fonte_cdi"]["sha256"] and bool(ev["fontes_cvm"]),"Fonte da prova divergente")
    if h(old)==OLD_HASH:
        need(proof["sem_cota_anterior"] is True and APPROVED is not None and h(new)==APPROVED,"Ingresso diferente do teste integral autorizado")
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
        need(C["screen"](old,n,True) is None,"Recorrencia cadastral divergente")
        q={d:v[0] for d,v in obs[S].items()}
        before=date.fromisoformat(old["data_referencia_financeira"])
        need(q[before]==Decimal(old["registro_fonte"]["cota_data_comum"]),"Cota anterior divergente")
        for p in C["PERIODS"]:
            given=old["registro_fonte"]["rentabilidades"][p];calc=C["R"]["compute"](q,rates,before,p)
            need(calc["status"]==given["status"]=="calculado_preliminar" and all(calc[k]==given[k] for k in ("base","fim","dias_cdi")) and all(abs(Decimal(given[k])-Decimal(calc[k]))<=Decimal("0.0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")),"Retorno anterior divergente "+p)
    verify_transition(old,n,n["ingresso_v937_9"],cad,ev)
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
    t=copy.deepcopy(cad);t["fundos"].append(copy.deepcopy(t["fundos"][0]));rejected(c=t)
    t=copy.deepcopy(obs[S]);t.pop(date(2026,11,17));rejected(q=t)
    t=copy.deepcopy(obs[S]);t[date(2026,11,17)]=[Decimal("1.14053452")];rejected(q=t)
    t=copy.deepcopy(obs[S]);t[date(2026,12,30)]=[Decimal("1.17163567"),Decimal("1.17163567")];rejected(q=t)
    t=copy.deepcopy(rates);t.pop(date(2026,12,30));rejected(r=t)
    rows=[n if x["siico"]==S else x for x in base["registros"]]
    need(sum(a!=b for a,b in zip(rows,base["registros"]))==1,"Alteracao fora do escopo")
    groups=C["M"]["groups"](rows);need(len(groups)==len(base["grupos_comparaveis"]),"Grupos incompatíveis")
    result={"versao":"937.9","modo":"teste_isolado","sha256_base":ptr["sha256_payload"],"candidato":n,"evidencias":ev,"teste_controles_negativos":7,**FLAGS}
    Path("ingresso-arx-v937-9.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    print("SHA256_LINHA_ANTERIOR",h(old),"SHA256_CANDIDATO",h(n),flush=True)
    print("V937.9 candidato aprovado; 7 controles negativos; serie",n["registro_fonte"]["cota_data_comum"],n["registro_fonte"]["rentabilidades"],flush=True)
if __name__=="__main__":main()
