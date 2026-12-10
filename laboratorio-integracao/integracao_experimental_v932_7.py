"""V932.7: suplemento financeiro experimental, sem alterar snapshot nem catálogo."""
import argparse,hashlib,json,urllib.request
from collections import defaultdict
from datetime import date,datetime,timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo
from auditoria_cadastro_cvm_v931_1 import download,read_registry,audit,historical_snapshot,ROOT,digits
from mapa_cadastral_cvm_v931_2 import projection
from coletor_cvm_v926 import download_month,URL
from historico_cvm_v926_1 import month_keys,load_cdi,returns,BCB
from investigar_pendencias_v932_6 import fii_rows,num
from diagnostico_cotas_cvm_v931_3 import inspect

def read(p): return json.loads(p.read_text(encoding="utf-8-sig"))
def digest(b): return hashlib.sha256(b).hexdigest()
def require(v,msg):
    if not v: raise ValueError(msg)
def identity(r,expected):
    c=expected["cnpj"]
    require(r["cnpj_caixa"]==c and not r["cnpj_compartilhado_caixa"],"CNPJ ausente/compartilhado")
    cls=projection([x for x in r["classes_cvm"] if digits(x["CNPJ_Classe"])==c],
        ("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao","Tipo_Classe"))
    active=[x for x in cls if x["Situacao"]=="Em Funcionamento Normal"]
    require(len(active)==1,"Classe ativa não única")
    cl=active[0]
    require(cl["ID_Registro_Classe"]==expected["id_classe"] and cl["ID_Registro_Fundo"]==expected["id_fundo"] and cl["Denominacao_Social"]==expected["nome_cvm"],"Identidade divergiu da evidência V932.6")
    require(cl["Tipo_Classe"]=="Classes de Cotas de Fundos FIF","Tipo da classe mudou")
    require(all(x["Situacao"]=="Cancelado" for x in cls if x!=cl),"Classe concorrente")
    parents=projection(r["fundos_cvm"],("ID_Registro_Fundo","CNPJ_Fundo","Denominacao_Social","Situacao","Tipo_Fundo"))
    parent=[x for x in parents if x["ID_Registro_Fundo"]==cl["ID_Registro_Fundo"]]
    require(len(parent)==1 and parent[0]["Situacao"]=="Em Funcionamento Normal" and parent[0]["Tipo_Fundo"] in ("FI","FIF"),"Fundo pai não validado")
    require(all(x["Situacao"]=="Cancelado" for x in parents if x["ID_Registro_Fundo"]!=cl["ID_Registro_Fundo"]),"Fundo pai concorrente")
    require(not any(x["ID_Registro_Classe"]==cl["ID_Registro_Classe"] for x in r["subclasses_cvm"]),"Subclasse exige revisão")
    return {"cnpj_financeiro":c,"id_registro_fundo":cl["ID_Registro_Fundo"],"id_registro_classe":cl["ID_Registro_Classe"],"id_subclasse":None,"tipo_fundo":parent[0]["Tipo_Fundo"],"tipo_classe":cl["Tipo_Classe"]}
def select_fii(rows,ident):
    # Não usar ordem de arquivo como critério. Selecionar competência e maior versão numérica.
    eligible=[]
    for r in rows:
        ids={digits(r.get(k)) for k in ("CNPJ_Fundo","CNPJ_Classe","CNPJ_Fundo_Classe","CNPJ_FUNDO_CLASSE")}
        require(ident in ids,"CNPJ FII inconsistente")
        d=date.fromisoformat(r["Data_Referencia"]);v=int(r["Versao"])
        eligible.append((d.year,d.month,v,r))
    require(eligible,"Nenhum informe mensal")
    key=max(x[:3] for x in eligible)
    winners=[x[3] for x in eligible if x[:3]==key]
    fields=("Valor_Patrimonial_Cotas","Patrimonio_Liquido","Cotas_Emitidas")
    distinct={tuple(x.get(k) for k in fields) for x in winners}
    require(len(distinct)==1,"Informes FII conflitantes na mesma versão")
    r=winners[0]
    q,pl,n=(num(r.get(k)) for k in fields)
    require(q is not None and pl is not None and n is not None,"Valor patrimonial inválido")
    require(abs(pl/n/q-1)<=Decimal("0.000001"),"Valor patrimonial incompatível com PL/cotas")
    return {"competencia":f"{key[0]:04d}-{key[1]:02d}","data_referencia":r["Data_Referencia"],"versao_informe":key[2],"valor_patrimonial_por_cota":str(q),"patrimonio_liquido":str(pl),"cotas_emitidas":str(n),"informes_localizados":len(rows),"arquivo":r["arquivo"],"metrica":"patrimonial_mensal","homologado":False}
def test():
    r={"arquivo":"x.csv","CNPJ_Fundo_Classe":"12.345.678/0001-90","Data_Referencia":"2026-10-01","Versao":"1","Valor_Patrimonial_Cotas":"10","Patrimonio_Liquido":"100","Cotas_Emitidas":"10"}
    assert select_fii([r,{**r,"Data_Referencia":"2026-09-01","Versao":"9"}],"12345678000190")["competencia"]=="2026-10"
    try: select_fii([r,{**r,"Valor_Patrimonial_Cotas":"11"}],"12345678000190")
    except ValueError: pass
    else: raise AssertionError("Conflito mensal não bloqueado")
    print("Autotestes V932.7 OK")
def main():
    p=argparse.ArgumentParser();p.add_argument("--seed",type=Path);p.add_argument("--base",type=Path);p.add_argument("--output",type=Path);p.add_argument("--monitor-only",action="store_true");p.add_argument("--self-test",action="store_true")
    a=p.parse_args()
    if a.self_test: test();return
    seed=read(a.seed);raw=a.base.read_bytes();base=json.loads(raw)
    require(digest(raw)==seed["sha256_base"],"Snapshot de referência mudou; atualizar evidências antes de simular")
    require(all(base.get(k) is False for k in ("homologado","publicar","aplicar")),"Snapshot incompatível")
    asset=(ROOT/"fundos.json").read_bytes()
    require(digest(asset)==base["sha256_asset"]==seed["sha256_asset"],"Asset comercial incompatível")
    old={r["codigo_siico"]:r for r in base["registros"]}
    prior,_=historical_snapshot(); registry=download()
    cad={r["codigo_siico"]:r for r in audit(json.loads(asset),read_registry(registry),prior)}
    stamp=datetime.now(timezone.utc).isoformat()
    pre=seed["pre_operacional"]; pr=cad[pre["siico"]]
    require(pr["cnpj_caixa"]==pre["cnpj"],"CNPJ pré-operacional mudou")
    precls=projection([x for x in pr["classes_cvm"] if digits(x["CNPJ_Classe"])==pre["cnpj"]],("ID_Registro_Fundo","ID_Registro_Classe","Denominacao_Social","Situacao"))
    out={"versao":"932.7","gerado_em":stamp,"homologado":False,"publicar":False,"sha256_base":digest(raw),"sha256_cadastro_cvm":digest(registry),"data_base":base["data_referencia"],"pre_operacional":{"siico":pre["siico"],"cnpj":pre["cnpj"],"classes":precls,"situacao_alterada":len(precls)!=1 or precls[0]["Situacao"]!="Fase Pré-Operacional" or precls[0]["ID_Registro_Classe"]!=pre["id_classe"],"integracao_automatica":False}}
    if not a.monitor_only:
        today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
        end=date.fromisoformat(base["data_referencia"])
        months=month_keys(end,14)
        rates=load_cdi(date(int(months[0][:4]),int(months[0][4:]),1),end)
        ids={x["cnpj"] for x in seed["candidatos_diarios"]}
        series=defaultdict(lambda:defaultdict(set))
        for month in months:
            print("CVM",month,flush=True)
            for c,ds in download_month(month,ids).items():
                for d,vs in ds.items(): series[c][d].update(vs)
        recs=[]
        for exp in seed["candidatos_diarios"]:
            sid=exp["siico"];c=exp["cnpj"];r=old[sid]
            require(r["cnpj_caixa"]==c and r["candidato"] is None and r["cota_data_comum"] is None,"Candidato mudou na base")
            x={"siico":sid,"nome":r["nome_caixa"],"cnpj":c,"homologado":False,"publicar":False}
            try:
                cand=identity(cad[sid],exp)
                s=series[c]; fin=inspect({"candidato":cand},s,end.isoformat())
                require(fin["status"]=="cotas_localizadas_experimental","Cotas conflitantes ou ausentes")
                require(not any(sub for vals in s.values() for sub,q in vals),"Série contém subclasse não prevista")
                pts=[{"data":d,"cota":str(q[0])} for d,vals in sorted(s.items()) if d<=end.isoformat() and len(q:=[v for sub,v in vals if not sub])==1 and q[0] is not None and q[0]>0]
                by={z["data"]:Decimal(z["cota"]) for z in pts};anchors=[]
                for z in r["asset"]["ancoras"]:
                    val=by.get(z["data"]);av=num(z["asset"])
                    anchors.append({"data":z["data"],"asset":z["asset"],"cvm":str(val) if val is not None else None,"status":"exata" if val is not None and val==av else "divergente" if val is not None and av is not None else "ausente"})
                exact=sum(z["status"]=="exata" for z in anchors);div=sum(z["status"]=="divergente" for z in anchors)
                require(len(anchors)==5 and exact==exp["exatas"] and div==exp["divergentes"],"Âncoras mudaram; revisar")
                if div: require(sid=="7938" and [z["data"] for z in anchors if z["status"]=="divergente"]==["2026-11-17"],"Divergência inesperada")
                require(by.get(end.isoformat())==Decimal(exp["cota"]),"Cota da data-base mudou ou ausente")
                ret=returns(pts,rates,end)
                require(ret and all(ret[k]["status"]=="calculado_preliminar" for k in ("dia","mes","ano","12m")),"Histórico incompleto")
                for k in ("dia","mes","ano","12m"):
                    reference=next(z["rentabilidades"][k] for z in old.values() if z["rentabilidades"][k]["status"]=="calculado_preliminar")
                    require((ret[k]["base"],ret[k]["fim"],ret[k]["dias_cdi"],Decimal(ret[k]["cdi_pct"]))==(reference["base"],reference["fim"],reference["dias_cdi"],Decimal(reference["cdi_pct"])),"Período/CDI incompatível com base")
                x.update({"estado":"candidato_com_ressalva" if div else "candidato_prioritario","candidato":cand,"cota":str(by[end.isoformat()]),"data_cota":end.isoformat(),"ancoras":anchors,"rentabilidades":ret})
            except ValueError as e:
                x.update({"estado":"bloqueado_revisao","motivo":str(e)})
            recs.append(x)
        out["candidatos_diarios"]=recs
        out["fonte_diaria"]=URL;out["fonte_cdi"]=BCB
        fsource="https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_"+str(today.year)+".zip"
        try:
            with urllib.request.urlopen(urllib.request.Request(fsource,headers={"User-Agent":"catalogo-fundos-caixa-lab/932.7"}),timeout=120) as response: b=response.read(30*1024*1024+1)
            require(len(b)<=30*1024*1024,"Arquivo FII excessivo")
            fs,_=fii_rows(b,{x["cnpj"] for x in seed["fii"]["registros"]})
            fr=[]
            for exp in seed["fii"]["registros"]:
                sid=exp["siico"];c=exp["cnpj"]
                x={"siico":sid,"cnpj":c,"nome":old[sid]["nome_caixa"],"homologado":False}
                try:
                    require(old[sid]["cnpj_caixa"]==c and old[sid]["candidato"]["tipo_fundo"]=="FII","Identidade FII mudou")
                    cr=cad[sid];cl=projection([z for z in cr["classes_cvm"] if digits(z["CNPJ_Classe"])==c and z["Situacao"]=="Em Funcionamento Normal"],("ID_Registro_Classe","ID_Registro_Fundo","Denominacao_Social","Situacao","Tipo_Classe"))
                    require(len(cl)==1 and cl[0]["Tipo_Classe"]=="Classes de Cotas de Fundos FII" and cl[0]["Denominacao_Social"]==old[sid]["evidencias"]["nome_cvm"],"Classe FII não confirmada")
                    x.update(select_fii(fs[c],c));x["estado"]="patrimonial_experimental"
                except ValueError as e: x.update({"estado":"bloqueado_revisao","motivo":str(e)})
                fr.append(x)
            out["fii"]={"fonte":fsource,"sha256":digest(b),"registros":fr,"status":"coleta_experimental"}
        except Exception as e: out["fii"]={"status":"falha_coleta_fii","fonte":fsource,"erro":str(e),"registros":[]}
        out["resumo"]={"cotas_base_preservadas":base["resumo"]["data_comum"],"candidatos_com_calculo":sum(x["estado"] in ("candidato_prioritario","candidato_com_ressalva") for x in recs),"fii_com_patrimonial":sum(x["estado"]=="patrimonial_experimental" for x in out["fii"]["registros"])}
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"monitor_only":a.monitor_only,"pre_operacional":out["pre_operacional"],"resumo":out.get("resumo"),"fii_status":out.get("fii",{}).get("status"),"publicar":False},ensure_ascii=False))
if __name__=="__main__":main()
