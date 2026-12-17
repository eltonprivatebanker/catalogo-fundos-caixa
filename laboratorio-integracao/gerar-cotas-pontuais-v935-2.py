"""Cotas pontuais CVM, independentes da serie historica; sem homologacao."""
import argparse, collections, hashlib, json, re, runpy, zipfile
from decimal import Decimal
from pathlib import Path
from datetime import date
ROOT=Path(__file__).resolve().parent
FLAGS={k:False for k in ("homologado","publicar","aplicar")}
MODE="cotas_pontuais_experimentais"
def need(ok,msg):
    if not ok:raise ValueError(msg)
def sha(raw):return hashlib.sha256(raw).hexdigest()
def encode(d):return (json.dumps(d,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode()
def checked(path,digest):
    data=path.read_bytes();need(sha(data)==digest,"Hash divergente: "+str(path));return json.loads(data)
def locked(d):need(all(d.get(k) is False for k in FLAGS),"Flags invalidas")
def date_ok(d):return isinstance(d,str) and date.fromisoformat(d).isoformat()==d
def identity(c):return (c.get("cnpj_financeiro"),c.get("id_subclasse") or "",c.get("tipo_fundo"))
def targets(snap,raw,rec):
    for d in (snap,raw,rec):locked(d)
    a={r["codigo_siico"]:r for r in raw["registros"]};b={r["siico"]:r for r in rec["registros"]};c={r["siico"]:r for r in snap["rows"]}
    need(len(a)==len(b)==len(c)==210 and a.keys()==b.keys()==c.keys(),"Universo divergente")
    need(raw["data_referencia"]==rec["data_referencia"]==snap["referencia"] and raw["sha256_asset"]==rec["sha256_asset"],"Referencias divergentes")
    out={}
    for sid,s in c.items():
        x,y=a[sid],b[sid]
        for d in (x,y):locked(d)
        need(x["cnpj_caixa"]==s["cnpj"]==y["cnpj"],"CNPJ divergente "+sid)
        if not s["cota"]:continue
        f=x["financeiro"]; q=f["ultima_cota"]; ident=identity(x["candidato"])
        need(ident==identity(y["identidade_proposta"]) and y["evidencia_revalidada"] is True and ident[0]==s["cnpj"]==s["cnpj_cvm"] and ident[2]=="FI","Identidade nao reproduzida "+sid)
        need(re.fullmatch(r"\d{14}",ident[0]) and (not ident[1] or re.fullmatch(r"[A-Za-z0-9_-]{1,80}",ident[1])),"Chave CVM invalida "+sid)
        need(f["status"]=="cotas_localizadas_experimental" and q["data"]==s["data"] and date_ok(s["data"]) and s["data"]<=snap["referencia"] and Decimal(q["cota"])==Decimal(s["cota"])>0,"Cota fonte divergente "+sid)
        need(q["fonte"]=="https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_"+s["data"][:7].replace("-","")+".zip","Origem CVM inesperada "+sid)
        key=(ident[0],ident[1],s["data"]);need(key not in out,"Identidade duplicada")
        out[key]={"siico":sid,"cnpj":ident[0],"subclasse":ident[1],"data":s["data"],"cota":s["cota"]}
    need(len(out)==snap["cotas"] and len(out)>0,"Cobertura divergente")
    return out
def reproduce(wanted,download,rows,digits,value,decimal,base):
    obs=collections.defaultdict(list);sources=[]
    for month in sorted({k[2][:7].replace("-","") for k in wanted}):
        z,meta=download(base+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in rows(z,member):
                    key=(digits(value(row,"cnpj_fundo_classe","cnpj_fundo")),value(row,"id_subclasse") or "",value(row,"dt_comptc"))
                    if key in wanted:obs[key].append(decimal(value(row,"vl_quota")))
    for k,x in wanted.items():need(obs[k]==[Decimal(x["cota"])],"Cota ausente, duplicada ou divergente: "+x["siico"])
    return sources
def publish(out,report):
    path=out/"cotas-pontuais-atual.json"
    name=f"cotas-pontuais-run-{report['run_id']}-{report['tentativa']}.json"
    if path.exists():
        oldp=json.loads(path.read_bytes());locked(oldp)
        need(oldp["arquivo"]==f"cotas-pontuais-run-{oldp['run_id']}-{oldp['tentativa']}.json","Ponteiro anterior invalido")
        old=checked(out/oldp["arquivo"],oldp["sha256"]);locked(old)
        if (report["referencia"],report["run_id"],report["tentativa"])<=(old["referencia"],old["run_id"],old["tentativa"]):
            print("Cotas pontuais: referencia anterior preservada");return False
        new={r["siico"]:r for r in report["registros"]}
        for r in old["registros"]:
            n=new.get(r["siico"]);need(n and n["cnpj"]==r["cnpj"] and n["subclasse"]==r["subclasse"] and n["data"]>=r["data"],"Retrocesso ou identidade revista "+r["siico"])
            need(n["data"]!=r["data"] or Decimal(n["cota"])==Decimal(r["cota"]),"Revisao mesma data: "+r["siico"])
    data=encode(report);dst=out/name
    need(not dst.exists() or dst.read_bytes()==data,"Relatorio imutavel divergente")
    ptr={k:report[k] for k in ("versao","modo","homologado","publicar","aplicar","run_id","tentativa","referencia")};ptr.update(arquivo=name,sha256=sha(data))
    dst.write_bytes(data);tmp=path.with_suffix(".tmp");tmp.write_bytes(encode(ptr));tmp.replace(path)
    print("Cotas pontuais reproduzidas:",len(report["registros"]),report["referencia"]);return True
def main():
    p=argparse.ArgumentParser()
    for k in ("archive","sha256","queue","output"):p.add_argument("--"+k,required=True)
    for k in ("run","attempt","artifact"):p.add_argument("--"+k,required=True,type=int)
    a=p.parse_args();out=Path(a.output)
    idx=json.loads((out/"indice.json").read_bytes());name=f"run-{a.run}-{a.attempt}.json"
    e=next(x for x in idx["snapshots"] if x["arquivo"]==name)
    snap=checked(out/name,e["sha256"])
    need(snap["run_id"]==a.run and snap["tentativa"]==a.attempt and snap["artefato"]==a.artifact and snap["sha256_artefato"]==a.sha256,"Vinculo do artefato invalido")
    # Snapshot e artefato sao reproduzidos antes de acessar a CVM.
    G=runpy.run_path(str(ROOT/"gerar-conferencia-cvm.py"))
    again=G["rows_from_archive"](a.archive,a.run,a.attempt,a.artifact,a.sha256,json.loads(Path(a.queue).read_bytes()))
    need(G["encode"](again)==(out/name).read_bytes(),"Coleta central nao reproduzida")
    with zipfile.ZipFile(a.archive) as z:
        raw=json.loads(z.read("candidato.json"));rec=json.loads(z.read("reconciliacao-cadastral-v932-9-2.json"))
    wanted=targets(snap,raw,rec)
    R=runpy.run_path(str(ROOT/"conferir-cvm-v933-1-2.py"))
    sources=reproduce(wanted,*(R[k] for k in ("download","rows","digits","value","decimal","BASE")))
    report=dict(versao=1,modo=MODE,**FLAGS,run_id=a.run,tentativa=a.attempt,referencia=snap["referencia"],sha256_snapshot=e["sha256"],sha256_asset=raw["sha256_asset"],sha256_artefato=a.sha256,fontes=sources,registros=list(wanted.values()))
    publish(out,report)
if __name__=="__main__":main()
