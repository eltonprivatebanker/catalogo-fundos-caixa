"""V931.2: proposta de mapa cadastral CVM-first, sem homologação.
Consome a auditoria V931.1 gerada na mesma execução.
Não calcula cotas, não modifica bases e não publica dados financeiros.
"""
import argparse, csv, hashlib, json, re, unicodedata
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

RULES = [
    ("FUNDO DE INVESTIMENTO EM COTAS DE CLASSE DE FUNDO DE INVESTIMENTO FINANCEIRO","FIC CLASSE FIF"),
    ("FUNDO DE INVESTIMENTO EM COTAS DE CLASSE DE FIF","FIC CLASSE FIF"),
    ("FIC DE CLASSE DE FIF","FIC CLASSE FIF"),
    ("FIC DE CLASSE FIF","FIC CLASSE FIF"),
    ("FUNDO DE INVESTIMENTO FINANCEIRO","FIF"),
    ("FUNDO MUTUO DE PRIVATIZACAO","FMP"),
    ("RESPONSABILIDADE LIMITADA","RL"),("RESP LIMITADA","RL"),("RESP LTDA","RL"),
    ("RENDA FIXA","RF"),("MULTIMERCADO","MM"),("MULT","MM"),
    ("LONGO PRAZO","LP"),("CURTO PRAZO","CP"),
    ("CREDITO PRIVADO","CRED PRIV"),("REFERENCIADO","REF"),
    ("DEBENTURES","DEB"),("INCENTIVADAS","INC"),("INCENTIVADOS","INC"),
    ("INCENTIVADO","INC"),("INCENTIVADA","INC"),("INFRAESTRUTURA","INFRA"),
    ("EM ACOES","ACOES"),("EM INFRA","INFRA"),("INVESTIMENTO NO EXTERIOR","IE"),
]

def norm(value):
    raw="".join(c for c in unicodedata.normalize("NFKD",str(value or "")) if not unicodedata.combining(c)).upper()
    s=" ".join(re.findall("[A-Z0-9]+",raw))
    for old,new in RULES:
        s=re.sub(r"\b"+old+r"\b",new,s)
    return s

def projection(rows, fields):
    # Multiple rows from manager history do not create additional identities.
    # Conflicting identity fields are NOT collapsed.
    return list({tuple(r.get(k,"") for k in fields):{k:r.get(k,"") for k in fields} for r in rows}.values())

def active(r):
    return norm(r.get("Situacao"))=="EM FUNCIONAMENTO NORMAL"

def cancelled(r):
    return norm(r.get("Situacao"))=="CANCELADO"

def evaluate(r):
    c=r["cnpj_caixa"]
    names={norm(r.get("razao_social_caixa")),norm(r.get("nome_caixa"))}-{""}
    classes=projection(r["classes_cvm"],("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao","Tipo_Classe"))
    funds=projection(r["fundos_cvm"],("ID_Registro_Fundo","CNPJ_Fundo","Denominacao_Social","Situacao","Tipo_Fundo"))
    subs=projection(r["subclasses_cvm"],("ID_Registro_Classe","ID_Subclasse","Denominacao_Social","Situacao"))
    out={"codigo_siico":r["codigo_siico"],"nome_caixa":r["nome_caixa"],"cnpj_caixa":c,
         "status_anterior":r["status_identidade"],"status_financeiro":"nao_validado",
         "historico_auditoria_anterior":r.get("historico_auditoria_anterior",{}),
         "status":"revisao_manual","candidato":None,"evidencias":{},
         "homologado":False,"aplicar":False,"publicar":False}
    def pending(reason):
        out["status"]=reason
        return out
    if r["status_identidade"]=="cnpj_invalido":
        return pending("cnpj_invalido")
    same=[x for x in classes if x["CNPJ_Classe"]==c]
    current=[x for x in same if active(x)]
    if len(current)!=1:
        if len(same)==1 and norm(same[0]["Situacao"])=="FASE PRE OPERACIONAL":
            return pending("classe_pre_operacional")
        return pending("classe_ativa_ambigua_ou_ausente")
    cl=current[0]
    if not cl["ID_Registro_Classe"] or not cl["ID_Registro_Fundo"]:
        return pending("identificador_classe_ausente")
    if any(x!=cl and not cancelled(x) for x in same):
        return pending("classe_concorrente_nao_cancelada")
    parents=[x for x in funds if x["ID_Registro_Fundo"]==cl["ID_Registro_Fundo"]]
    if len(parents)!=1 or not active(parents[0]):
        return pending("fundo_pai_ambiguo_ou_inativo")
    # Historical registrations with same CNPJ may be discarded only if explicitly cancelled.
    competing=[x for x in funds if x["CNPJ_Fundo"]==c and x["ID_Registro_Fundo"]!=cl["ID_Registro_Fundo"]]
    if any(not cancelled(x) for x in competing):
        return pending("fundo_concorrente_nao_cancelado")
    cls_subs=[x for x in subs if x["ID_Registro_Classe"]==cl["ID_Registro_Classe"]]
    sub=None
    if cls_subs:
        # Match the complete legal designation, not just a segment label.
        legal=norm(r.get("razao_social_caixa"))
        matched=[x for x in cls_subs if active(x) and legal.startswith("SUBCLASSE ") and norm(x["Denominacao_Social"])==legal]
        if len(matched)!=1 or not matched[0]["ID_Subclasse"]:
            return pending("subclasse_identidade_revisar")
        sub=matched[0]
        target=sub
    else:
        if r.get("cnpj_compartilhado_caixa"):
            return pending("cnpj_compartilhado_sem_subclasse")
        target=cl
        if norm(cl["Denominacao_Social"]) not in names:
            return pending("nome_cadastral_residual")
    out["status"]="candidato_subclasse_nome_normalizado" if sub else "candidato_classe_nome_normalizado"
    out["candidato"]={"cnpj_financeiro":c,"id_registro_fundo":cl["ID_Registro_Fundo"],
                      "id_registro_classe":cl["ID_Registro_Classe"],"id_subclasse":sub["ID_Subclasse"] if sub else None,
                      "tipo_fundo":parents[0]["Tipo_Fundo"],"tipo_classe":cl["Tipo_Classe"]}
    out["evidencias"]={"nome_cvm":target["Denominacao_Social"],"nome_normalizado":norm(target["Denominacao_Social"]),
                       "razao_social_caixa":r.get("razao_social_caixa"),"situacao_classe":cl["Situacao"],
                       "fundos_historicos_cancelados":[x["ID_Registro_Fundo"] for x in competing],
                       "regra":"igualdade apos abreviacoes explicitas; classe ativa e pai unico; sem fuzzy matching"}
    return out

def build(a):
    if a.get("versao")!="931.1" or any(a.get(k) is not False for k in ("homologado","publicar","aplicar")):
        raise ValueError("Auditoria de origem incompatível")
    records=a["registros"]
    if len(records)!=a["total_catalogo"] or len({r["codigo_siico"] for r in records})!=len(records):
        raise ValueError("Inventário inconsistente")
    rows=[evaluate(r) for r in records]
    # No two products may automatically claim the same CVM class/subclass identity.
    def key(r):
        c=r["candidato"]
        return (c["cnpj_financeiro"],c["id_registro_classe"],c["id_subclasse"])
    counts=Counter(key(r) for r in rows if r["candidato"])
    for r in rows:
        if r["candidato"] and counts[key(r)]>1:
            r["status"]="identidade_financeira_duplicada"
            r["candidato"]=None
    return rows

def self_test():
    f={"ID_Registro_Fundo":"1","CNPJ_Fundo":"123","Denominacao_Social":"CAIXA TESTE","Situacao":"Em Funcionamento Normal","Tipo_Fundo":"FI"}
    cl={"ID_Registro_Fundo":"1","ID_Registro_Classe":"2","CNPJ_Classe":"123","Denominacao_Social":"CAIXA TESTE FIF RF LP - RL","Situacao":"Em Funcionamento Normal"}
    r={"codigo_siico":"1","nome_caixa":"CAIXA TESTE","razao_social_caixa":"CAIXA TESTE FUNDO DE INVESTIMENTO FINANCEIRO RENDA FIXA LONGO PRAZO RESPONSABILIDADE LIMITADA",
       "cnpj_caixa":"123","status_identidade":"registro_ambiguo","fundos_cvm":[f,{**f,"Gestor":"OUTRO"},{**f,"ID_Registro_Fundo":"0","Situacao":"Cancelado"}],"classes_cvm":[cl],"subclasses_cvm":[]}
    assert evaluate(r)["candidato"]["id_registro_classe"]=="2"
    assert evaluate({**r,"razao_social_caixa":"CAIXA OUTRO"})["candidato"] is None
    assert evaluate({**r,"fundos_cvm":[f,{**f,"ID_Registro_Fundo":"0"}]})["candidato"] is None
    assert evaluate({**r,"cnpj_compartilhado_caixa":True})["candidato"] is None
    sub={"ID_Registro_Classe":"2","ID_Subclasse":"S1","Denominacao_Social":"SUBCLASSE GERAL DA CAIXA TESTE FIF RF LP RL","Situacao":"Em Funcionamento Normal"}
    sr={**r,"cnpj_compartilhado_caixa":True,"subclasses_cvm":[sub,{**sub,"ID_Subclasse":"S2","Denominacao_Social":sub["Denominacao_Social"].replace("GERAL","SINGULAR")}],"razao_social_caixa":"SUBCLASSE GERAL DA CAIXA TESTE FUNDO DE INVESTIMENTO FINANCEIRO RENDA FIXA LONGO PRAZO RESPONSABILIDADE LIMITADA"}
    assert evaluate(sr)["candidato"]["id_subclasse"]=="S1"
    assert evaluate({**sr,"razao_social_caixa":sr["razao_social_caixa"].replace("GERAL","PRIVATE")})["candidato"] is None
    a={"versao":"931.1","homologado":False,"publicar":False,"aplicar":False,"total_catalogo":2,"registros":[r,{**r,"codigo_siico":"2"}]}
    assert all(x["candidato"] is None for x in build(a))
    print("Autotestes V931.2 OK")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--input",type=Path)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.input:
        p.error("--input obrigatório")
    raw=args.input.read_bytes()
    a=json.loads(raw)
    rows=build(a)
    summary=dict(Counter(r["status"] for r in rows))
    candidates=[r for r in rows if r["candidato"]]
    payload={"versao":"931.2","gerado_em":datetime.now(timezone.utc).isoformat(),"homologado":False,"aplicar":False,"publicar":False,
             "sha256_auditoria_v931_1":hashlib.sha256(raw).hexdigest(),"sha256_cadastro_cvm":a["sha256_cadastro_cvm"],
             "sha256_asset":a["sha256_asset"],"total_catalogo":len(rows),"candidatos_cadastrais":len(candidates),
             "resumo":summary,"registros":rows}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    fields=["codigo_siico","nome_caixa","cnpj_caixa","status_anterior","status","status_financeiro","id_registro_fundo","id_registro_classe","id_subclasse","tipo_fundo","nome_cvm"]
    with args.output.with_suffix(".csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.DictWriter(f,fieldnames=fields,delimiter=";")
        w.writeheader()
        for r in rows:
            joined={**r,**(r["candidato"] or {}),**r["evidencias"]}
            w.writerow({k:joined.get(k,"") for k in fields})
    print(json.dumps({"total":len(rows),"candidatos":len(candidates),"pendentes":len(rows)-len(candidates),"resumo":summary,
                      "subclasses":[{"siico":r["codigo_siico"],"id":r["candidato"]["id_subclasse"]} for r in candidates if r["candidato"]["id_subclasse"]]},ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
