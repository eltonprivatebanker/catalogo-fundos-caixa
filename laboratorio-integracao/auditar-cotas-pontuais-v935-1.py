"""Conferência pontual, independente, sem alterar rentabilidades ou ponteiros."""
import collections, hashlib, json, runpy
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def checked(path,h):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=h: raise ValueError("Hash divergente: "+str(path))
    return json.loads(raw)
def need(ok,msg):
    if not ok: raise ValueError(msg)
def locked(x):
    need(all(x.get(k) is False for k in ("publicar","aplicar","homologado")),"Flags invalidas")
def targets(snap,pub):
    for doc in (snap,pub):locked(doc)
    a={r["siico"]:r for r in pub["registros"]}; b={r["siico"]:r for r in snap["rows"]}
    need(len(a)==len(b)==210 and a.keys()==b.keys(),"Universo divergente")
    wanted={}
    for sid,r in b.items():
        old=a[sid];src=old["registro_fonte"];c=src.get("candidato") or {}
        if not r["cota"] or not old["data_referencia_financeira"] or r["data"]<=old["data_referencia_financeira"]:continue
        need(r["cnpj"]==r["cnpj_cvm"]==src["cnpj_caixa"]==c.get("cnpj_financeiro") and c.get("tipo_fundo")=="FI","Identidade divergente "+sid)
        key=(r["cnpj"],c.get("id_subclasse") or "",r["data"])
        need(key not in wanted,"Identidade duplicada "+sid)
        wanted[key]=(sid,Decimal(r["cota"]))
    return wanted
def verify(wanted,observed):
    for key,(sid,v) in wanted.items():
        need(v.is_finite() and v>0 and observed[key]==[v],"Cota pontual divergente, ausente ou duplicada: "+sid)
def main():
    # Audit snapshot used in the V935.1 decision; future snapshots are not silently substituted.
    snap=checked(ROOT.parent/"conferencia-cvm-dados/run-49970603736-1.json","d14b2dfcc661ed033877ecff4b93b59b6065e375c259d78e0cede26fa1f40d98")
    pub=checked(ROOT/"previa-seletiva-v933-4/run-49970603736-1/previa-dinamica-v932-9-5.json","af0de3cc6dd0d37971d7e593946b8ccfe857e393735e3f7faf4f74bd35638b2f")
    wanted=targets(snap,pub);need(len(wanted)==31,"Lote diferente de 31")
    need(sum(bool(k[1]) for k in wanted)==1,"Subclasse esperada ausente")
    # Teste negativo: duplicidade, ausencia e valor divergente nao passam.
    fixture=collections.defaultdict(list,{k:[v] for k,(_,v) in wanted.items()});verify(wanted,fixture)
    k=next(iter(wanted))
    for bad in ([],[wanted[k][1],wanted[k][1]],[Decimal("999999")]):
        wrong=fixture.copy();wrong[k]=bad
        try:verify(wanted,wrong)
        except ValueError:pass
        else:raise AssertionError("Validacao indevidamente permissiva")
    R=runpy.run_path(str(ROOT/"conferir-cvm-v933-1-2.py"))
    observed=collections.defaultdict(list);sources=[]
    for month in sorted({k[2].replace("-","")[:6] for k in wanted}):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in R["rows"](z,member):
                    key=(R["digits"](R["value"](row,"cnpj_fundo_classe","cnpj_fundo")),R["value"](row,"id_subclasse") or "",R["value"](row,"dt_comptc"))
                    if key in wanted:observed[key].append(R["decimal"](R["value"](row,"vl_quota")))
    verify(wanted,observed)
    print(json.dumps({"cotas_pontuais_reproduzidas":len(wanted),"fontes":sources,"registros":[{"siico":sid,"cnpj":k[0],"subclasse":k[1],"data":k[2],"cota":str(val)} for k,(sid,val) in wanted.items()],"homologado":False,"publicar":False,"aplicar":False},ensure_ascii=False))
if __name__=="__main__":main()
