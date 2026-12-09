"""V931.1 — inventário cadastral CVM-first, sem alterar a base publicada.
Identidade e divergência financeira são registradas separadamente.
Somente candidatos; nenhuma associação é homologada automaticamente.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import unicodedata
import urllib.request
import zipfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / "laboratorio-integracao"
REGISTRY_URL = "https://dados.cvm.gov.br/dados/FI/CAD/DADOS/registro_fundo_classe.zip"

def digits(value):
    return re.sub(r"\D", "", str(value or ""))

def code(value):
    return str(value or "").strip().lstrip("0")

def normalized(value):
    s = unicodedata.normalize("NFKD", str(value or ""))
    return re.sub(r"[^A-Z0-9]", "", "".join(c for c in s if not unicodedata.combining(c)).upper())

def text(value):
    return str(value or "").strip()

def valid_cnpj(value):
    c = digits(value)
    if len(c) != 14 or len(set(c)) == 1:
        return False
    def check(s, weights):
        n = sum(int(a)*b for a,b in zip(s,weights)) % 11
        return str(0 if n < 2 else 11-n)
    return c[-2:] == check(c[:12],[5,4,3,2,9,8,7,6,5,4,3,2])+check(c[:13],[6,5,4,3,2,9,8,7,6,5,4,3,2])

def download():
    req = urllib.request.Request(REGISTRY_URL, headers={"User-Agent":"catalogo-fundos-caixa-lab/931.1"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read(60*1024*1024+1)
    if len(data)>60*1024*1024:
        raise ValueError("Cadastro CVM excede limite")
    return data

def read_registry(data):
    definitions = {
        "registro_fundo.csv": ("ID_Registro_Fundo","CNPJ_Fundo","Denominacao_Social","Situacao"),
        "registro_classe.csv": ("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao"),
        "registro_subclasse.csv": ("ID_Registro_Classe","ID_Subclasse","Denominacao_Social","Situacao"),
    }
    result = {}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for filename, fields in definitions.items():
            matches = [m for m in z.infolist() if m.filename.rsplit("/",1)[-1].lower()==filename]
            if len(matches)!=1 or matches[0].file_size>150*1024*1024:
                raise ValueError("Arquivo cadastral ausente, duplicado ou grande: "+filename)
            raw = z.read(matches[0])
            try:
                decoded = raw.decode("utf-8-sig")
            except UnicodeDecodeError:
                decoded = raw.decode("latin-1")
            rd = csv.DictReader(io.StringIO(decoded), delimiter=";")
            if not set(fields)<=set(rd.fieldnames or []):
                raise ValueError("Esquema CVM mudou: "+filename+" "+str(rd.fieldnames))
            rows = []
            for row in rd:
                if None in row or any(row.get(k) is None for k in fields):
                    raise ValueError("Linha cadastral malformada em "+filename+" linha "+str(rd.line_num))
                # Exporta apenas identificadores e dados cadastrais necessários; nunca CPF de gestor.
                keys = fields + tuple(k for k in ("Codigo_CVM","Data_Inicio","Data_Registro","Data_Cancelamento","Tipo_Fundo","Tipo_Classe","Classificacao","Administrador","Gestor") if k in row)
                rows.append({k:text(row[k]) for k in keys})
            if not rows:
                raise ValueError("Cadastro vazio: "+filename)
            result[filename] = rows
    return result

def unique_rows(rows):
    return list({json.dumps(r,sort_keys=True,ensure_ascii=False):r for r in rows}.values())

def index_registry(reg):
    funds_by_cnpj = defaultdict(list)
    funds_by_id = defaultdict(list)
    classes_by_cnpj = defaultdict(list)
    classes_by_parent = defaultdict(list)
    subs_by_class = defaultdict(list)
    for r in unique_rows(reg["registro_fundo.csv"]):
        funds_by_cnpj[digits(r["CNPJ_Fundo"])].append(r)
        funds_by_id[r["ID_Registro_Fundo"]].append(r)
    for r in unique_rows(reg["registro_classe.csv"]):
        classes_by_cnpj[digits(r["CNPJ_Classe"])].append(r)
        classes_by_parent[r["ID_Registro_Fundo"]].append(r)
    for r in unique_rows(reg["registro_subclasse.csv"]):
        subs_by_class[r["ID_Registro_Classe"]].append(r)
    return funds_by_cnpj, funds_by_id, classes_by_cnpj, classes_by_parent, subs_by_class

def status_inactive(row):
    s = normalized(row.get("Situacao"))
    return "CANCEL" in s or "LIQUID" in s or "ENCERR" in s

def evaluate(m, shared, idx, financial):
    fcn, fid, ccn, cparent, subidx = idx
    c = digits(m.get("nu_cnpj"))
    names = {normalized(m.get(k)) for k in ("no_fundo","no_razao_social")} - {""}
    fs = fcn.get(c, [])
    cs = ccn.get(c, [])
    # CNPJ do fundo-mãe não identifica, sozinho, uma classe com outro CNPJ.
    related = unique_rows([x for f in fs for x in cparent.get(f["ID_Registro_Fundo"],[])])
    all_classes = unique_rows(cs + related)
    subs = unique_rows([s for cl in all_classes for s in subidx.get(cl["ID_Registro_Classe"],[])])
    parents = unique_rows(fs+[f for cl in all_classes for f in fid.get(cl["ID_Registro_Fundo"],[])])
    ev = financial or {}
    out = {
        "codigo_siico":code(m.get("co_siico00") or m.get("co_siico")),
        "nome_caixa":text(m.get("no_fundo")),
        "razao_social_caixa":text(m.get("no_razao_social")),
        "cnpj_caixa":c,
        "cnpj_compartilhado_caixa":shared,
        "fundos_cvm":parents, "classes_cvm":all_classes, "subclasses_cvm":subs,
        "historico_auditoria_anterior":ev,
        "status_financeiro":"nao_reavaliado_nesta_etapa",
        "status_identidade":"sem_registro_cvm",
        "candidato":None, "homologado":False, "aplicar":False, "publicar":False,
    }
    if not valid_cnpj(c):
        out["status_identidade"]="cnpj_invalido"
        return out
    if shared:
        out["status_identidade"]="cnpj_compartilhado_revisar_subclasse"
        return out
    if len(cs)>1 or len(fs)>1:
        out["status_identidade"]="registro_ambiguo"
        return out
    if len(cs)==1:
        cl=cs[0]
        pa=fid.get(cl["ID_Registro_Fundo"],[])
        if len(pa)!=1 or not cl["ID_Registro_Classe"]:
            out["status_identidade"]="hierarquia_incompleta"
            return out
        if status_inactive(cl) or status_inactive(pa[0]):
            out["status_identidade"]="registro_inativo_revisar"
            return out
        cls_subs=subidx.get(cl["ID_Registro_Classe"],[])
        if cls_subs:
            out["status_identidade"]="subclasse_exige_evidencia"
            return out
        # Evidência de nome exato é independente da divergência de cotas.
        if normalized(cl["Denominacao_Social"]) not in names:
            out["status_identidade"]="cnpj_classe_exato_nome_revisar"
            return out
        out["status_identidade"]="candidato_classe_cnpj_nome_exatos"
        out["candidato"]={"cnpj_financeiro":c,"id_registro_classe":cl["ID_Registro_Classe"],"id_subclasse":None,"id_registro_fundo":cl["ID_Registro_Fundo"]}
    elif len(fs)==1:
        f=fs[0]
        if status_inactive(f):
            out["status_identidade"]="registro_inativo_revisar"
        elif related:
            out["status_identidade"]="cnpj_fundo_mae_classe_revisar"
        elif normalized(f["Denominacao_Social"]) in names:
            out["status_identidade"]="candidato_fundo_sem_classe_registrada"
            out["candidato"]={"cnpj_financeiro":c,"id_registro_fundo":f["ID_Registro_Fundo"],"id_registro_classe":None,"id_subclasse":None}
        else:
            out["status_identidade"]="cnpj_fundo_exato_nome_revisar"
    return out

def historical_snapshot():
    # Informação auxiliar: não é usada como autorização de vínculo.
    raw=(LAB/"auditoria_asset_cvm_v927_1_snapshot.json").read_bytes()
    previous=json.loads(raw)
    return {code(r["codigo"]):{"status":r["status"],"ancoras_exatas":r.get("ancoras_exatas"),"cnpj":r.get("cnpj")} for r in previous["registros"]},hashlib.sha256(raw).hexdigest()

def audit(asset, reg, previous):
    visible=[m for m in asset if m.get("ic_flag_exibir_portfolio") not in (False,0)]
    codes=[code(m.get("co_siico00") or m.get("co_siico")) for m in visible]
    if not visible or not all(codes) or len(set(codes))!=len(codes):
        raise ValueError("Inventário CAIXA vazio ou SIICO ausente/duplicado")
    counts=Counter(digits(m.get("nu_cnpj")) for m in asset)
    idx=index_registry(reg)
    rows=[]
    for m in visible:
        c=digits(m.get("nu_cnpj"))
        ev=previous.get(code(m.get("co_siico00") or m.get("co_siico")))
        if ev and digits(ev.get("cnpj"))!=c:
            ev={"status":"identidade_snapshot_divergente"}
        rows.append(evaluate(m,counts[c]>1,idx,ev))
    return rows

def self_test():
    c="16916060000199"
    f={"ID_Registro_Fundo":"1","CNPJ_Fundo":c,"Denominacao_Social":"CAIXA OURO","Situacao":"Em Funcionamento Normal"}
    cl={"ID_Registro_Fundo":"1","ID_Registro_Classe":"2","CNPJ_Classe":c,"Denominacao_Social":"CAIXA OURO","Situacao":"Em Funcionamento Normal"}
    reg={"registro_fundo.csv":[f],"registro_classe.csv":[cl],"registro_subclasse.csv":[]}
    m={"co_siico00":"5902","nu_cnpj":c,"no_fundo":"Caixa Ouro"}
    assert valid_cnpj(c) and not valid_cnpj("11111111111111")
    prior={"status":"divergencia_historica_revisar","ancoras_exatas":4,"cnpj":c}
    a=audit([m],reg,{"5902":prior})[0]
    assert a["status_identidade"]=="candidato_classe_cnpj_nome_exatos" and a["historico_auditoria_anterior"]==prior
    assert not a["homologado"] and not a["aplicar"] and not a["publicar"]
    assert audit([m,{**m,"co_siico00":"5903"}],reg,{})[0]["status_identidade"]=="cnpj_compartilhado_revisar_subclasse"
    assert audit([{**m,"no_fundo":"Outro"}],reg,{})[0]["status_identidade"]=="cnpj_classe_exato_nome_revisar"
    assert audit([m],{**reg,"registro_subclasse.csv":[{"ID_Registro_Classe":"2","ID_Subclasse":"S1","Denominacao_Social":"Sub","Situacao":"Normal"}]}, {})[0]["status_identidade"]=="subclasse_exige_evidencia"
    assert audit([m],{**reg,"registro_classe.csv":[{**cl,"CNPJ_Classe":"17502937000168"}]}, {})[0]["status_identidade"]=="cnpj_fundo_mae_classe_revisar"
    assert audit([m],{**reg,"registro_classe.csv":[{**cl,"Situacao":"Cancelada"}]}, {})[0]["status_identidade"]=="registro_inativo_revisar"
    assert audit([m],{**reg,"registro_fundo.csv":[]}, {})[0]["status_identidade"]=="hierarquia_incompleta"
    assert audit([m],{**reg,"registro_classe.csv":[cl,{**cl,"ID_Registro_Classe":"3"}]}, {})[0]["status_identidade"]=="registro_ambiguo"
    print("Autotestes V931.1: OK",flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--registry",type=Path,help="ZIP oficial local, para reprodução")
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    raw=(ROOT/"fundos.json").read_bytes()
    asset=json.loads(raw)
    prior,prior_hash=historical_snapshot()
    data=args.registry.read_bytes() if args.registry else download()
    reg=read_registry(data)
    records=audit(asset,reg,prior)
    counts=Counter(r["status_identidade"] for r in records)
    payload={"versao":"931.1","gerado_em":datetime.now(timezone.utc).isoformat(),
             "homologado":False,"publicar":False,"aplicar":False,
             "fonte_cadastro":REGISTRY_URL,"registro_local_fornecido":bool(args.registry),
             "sha256_cadastro_cvm":hashlib.sha256(data).hexdigest(),
             "sha256_asset":hashlib.sha256(raw).hexdigest(),"sha256_auditoria_anterior":prior_hash,
             "total_catalogo":len(records),"resumo_identidade":dict(counts),
             "candidatos_cadastrais":sum(r["candidato"] is not None for r in records),
             "registros":records}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    tmp.replace(args.output)
    with args.output.with_suffix(".csv").open("w",encoding="utf-8-sig",newline="") as f:
        fields=["codigo_siico","nome_caixa","cnpj_caixa","status_identidade","status_financeiro","cnpj_compartilhado_caixa","status_auditoria_anterior","ancoras_exatas","cnpj_financeiro_candidato","id_registro_classe","id_subclasse"]
        w=csv.DictWriter(f,fieldnames=fields,delimiter=";")
        w.writeheader()
        for r in records:
            ev=r["historico_auditoria_anterior"]
            cand=r["candidato"] or {}
            w.writerow({**{k:r.get(k,"") for k in fields},"status_auditoria_anterior":ev.get("status",""),"ancoras_exatas":ev.get("ancoras_exatas",""),"cnpj_financeiro_candidato":cand.get("cnpj_financeiro",""),"id_registro_classe":cand.get("id_registro_classe",""),"id_subclasse":cand.get("id_subclasse","")})
    print(json.dumps({"total_catalogo":len(records),"resumo_identidade":dict(counts),"candidatos_cadastrais":payload["candidatos_cadastrais"]},ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
