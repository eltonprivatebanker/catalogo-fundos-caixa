"""V937.4: read-only individual audit; never creates a candidate for publication."""
import argparse, copy, hashlib, json, runpy, csv, io, subprocess, re
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M,R=C["M"],C["R"]
FLAGS={"homologado":False,"publicar":False,"aplicar":False}
P=("dia","mes","ano","12m")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def read(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def iso(s):return date.fromisoformat(s)
def index(rows,key):
    m={r[key]:r for r in rows};need(len(m)==len(rows)==210,"Inventario divergente");return m
def decimal(v):return Decimal(str(v)) if v is not None else None
def valid_quote(z):return z.get("cota_data_comum") is not None and decimal(z["cota_data_comum"])>0
def stable(a,b):return M["same_identity"](a,b)
def reproduce(z,quotes,rates,ref):
    failures=[];computed={}
    for p in P:
        expected=z["rentabilidades"][p]
        got=R["compute"](quotes,rates,iso(ref),p);computed[p]=got
        if expected["status"]!=got["status"]:failures.append(p+":status");continue
        if expected["status"]=="calculado_preliminar":
            if any(expected[k]!=got[k] for k in ("base","fim","dias_cdi")) or any(abs(decimal(expected[k])-decimal(got[k]))>Decimal("0.0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")):failures.append(p+":valor")
    return failures,computed
def git(*args):return subprocess.check_output(["git",*args],cwd=ROOT.parent)
def blob_sha(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def load_sipii():
    # Known archived snapshot of the 17/11 reference, previously verified for 5490.
    commit="6ad58294c98574796b9b9e5b3d9b631020bfd851";path="sipii_caixa_20261118.csv"
    b=git("show",commit+":"+path);need(blob_sha(b)=="61a7fd8f17c2a428b66d6fd10d71e1a9d9402a5a","Arquivo SIPII historico divergente")
    return [(commit,path,blob_sha(b),list(csv.DictReader(io.StringIO(b.decode("utf-8-sig")))))]
def sip_matches(s,cnpj,v,sip):
    results=[]
    if v.get("cvm") is None:return results
    dt=iso(v["data"]).strftime("%d/%m/%Y")
    for commit,path,h,rows in sip:
        ms=[r for r in rows if r.get("codfundo")==s and re.sub(r"\D","",r.get("CNPJ",""))==cnpj]
        if len(ms)!=1:continue
        r=ms[0]
        if r.get("Data Base Consulta")!=dt or r.get("Data Rentabilidade Ref")!=dt or r.get("Fallback Rentabilidade")!="Não" or r.get("Alerta Rentabilidade Defasada")!="Não" or r.get("Dias Úteis Fallback")!="0":continue
        val=r.get("Cota (R$)")
        if not val:continue
        d=Decimal(val.replace(".","").replace(",","."))
        results.append({"commit":commit,"blob":h,"arquivo":path,"cota":str(d),"coincide_cvm":d==decimal(v["cvm"])})
    return results
def load_assets():
    # Known archival Asset capture used by existing nominal policies; also search
    # nearby archived captures for the other independently observed event dates.
    known="42795cdaefb6e254ec088eff9fb9161c29f0f0e4"
    b=git("show",known+":fundos.json");need(blob_sha(b)=="de8e54839d7d3626777c372166a0f10931da1a6d","Asset arquivado divergente")
    candidates=[(known,b)];seen={blob_sha(b)}
    for begin,end in (("2026-02-05","2026-02-10"),("2026-10-05","2026-10-09"),("2026-10-26","2026-10-30"),("2026-11-26","2026-12-01")):
        commits=git("log","--all","--format=%H","--since="+begin,"--until="+end,"--","fundos.json").decode().splitlines()
        for c in commits:
            try:b=git("show",c+":fundos.json")
            except subprocess.CalledProcessError:continue
            h=blob_sha(b)
            if h in seen:continue
            seen.add(h);candidates.append((c,b))
    return [(c,blob_sha(b),json.loads(b,parse_float=Decimal)) for c,b in candidates]
def event_matches(s,cnpj,e,assets):
    out=[]
    for commit,h,rows in assets:
        if not isinstance(rows,list):continue
        found=[r for r in rows if str(r.get("co_siico"))==s and re.sub(r"\D","",str(r.get("nu_cnpj","")))==cnpj]
        if len(found)!=1:continue
        r=found[0]
        if str(r.get("dt_cota_atual",""))[:10]!=e["fim"] or str(r.get("dt_cota_dia_anterior",""))[:10]!=e["base"]:continue
        a,b=decimal(r.get("vr_cota_dia_anterior")),decimal(r.get("vr_cota_atual"))
        out.append({"commit":commit,"blob":h,"cota_base":str(a),"cota_fim":str(b),"coincide_cvm":a==decimal(e["cota_base"]) and b==decimal(e["cota_fim"])})
    return out
def main():
    a=argparse.ArgumentParser();a.add_argument("source",type=Path);a.add_argument("output",type=Path);args=a.parse_args()
    ptr=read(ROOT/"publicacao-v934/atual.json")
    need(ptr["run_id"]==53245626900 and ptr["sha256_payload"]=="6dcec17b77343ef1b4a5366440ae4cee9a93a28f86d98bff004442c6f3d9dc02","Publicacao mudou; nao reutilizar este diagnostico")
    pub=C["checked_pointer"](ptr)
    srcp=args.source/"previa-dinamica-v932-9-5.json"
    manifest=read(args.source/"manifesto-dinamico-v932-9-5.json")
    need(sha(srcp)==manifest["sha256"],"Fonte experimental divergente")
    M["locked"](manifest)
    src=read(srcp);raw=read(args.source/"candidato.json");reg=read(args.source/"registro-v932-5.json")
    need(reg["run_id"]==ptr["run_id"] and reg["tentativa"]==1 and reg["rotina"]=="cvm" and reg["resultado_tecnico"]=="success" and reg["publicou"] is False and reg["publicacao_autorizada"] is False and reg["homologado"] is False,"Origem nao autenticada")
    for d in (src,raw):M["locked"](d)
    need(src["sha256_asset"]==pub["sha256_asset"] and src["sha256_referencia_publica"]==pub["sha256_referencia_publica"],"Base comercial divergente")
    old=index(pub["registros"],"siico");candidate=index(src["registros"],"siico");base=index(raw["registros"],"codigo_siico")
    need(old.keys()==candidate.keys()==base.keys(),"Inventarios diferentes")
    report=read(ROOT/"previa-seletiva-v933-4/ultimo-ciclo-v933-5.json")
    need(report["sha256_payload_candidato"]==ptr["sha256_payload"],"Relatorio nao corresponde")
    decisions=index(report["registros"],"siico")
    queue=index(read(ROOT/"fila-homologacao-v933-3-1.json")["fila"],"siico")
    p4=read(ROOT/"previa-seletiva-v933-4/run-52666826247-1/auditoria-p4-seis.json")
    M["locked"](p4)
    p4ids={x["siart"] for x in p4["registros"]}
    need(p4ids=={"5902","5563","5567","5397","6160","6530"},"Auditoria P4 divergente")
    ref=raw["data_referencia"];need(ref=="2026-12-30","Referencia raw divergente")
    pending=[s for s,o in old.items() if o["data_referencia_financeira"] and o["data_referencia_financeira"]!=ref]
    need(len(pending)==28,"Pendencias diferentes do escopo")
    need(sum(not o["data_referencia_financeira"] for o in old.values())==6,"Inventario sem cota divergente")
    rec=index(read(args.source/"reconciliacao-cadastral-v932-9-2.json")["registros"],"siico")
    sip=load_sipii()
    assets=load_assets()
    rows={};targets={};keys=defaultdict(list)
    for s in pending:
        o,n,z=old[s],candidate[s],base[s];x=o["registro_fonte"];q=queue[s]
        for v in (o,n,z,x):M["locked"](v)
        info={"siico":s,"nome":x["nome_caixa"],"cnpj":x["cnpj_caixa"],"data_publicada":o["data_referencia_financeira"],"data_candidata":n["data_referencia_financeira"],"bloqueio_ciclo":decisions[s]["resultado"],"pendencias_historicas":q["pendencias"],"situacao_cadastral":z["status"],"ancoras_fonte":z["asset"]["ancoras"],"p4_anterior":s in p4ids,"ultimo_informe_cvm":z["financeiro"].get("ultima_cota"),"estado":"sem_serie_auditavel"}
        rows[s]=info
        info["reconciliacao_atual"]={k:rec[s].get(k) for k in ("status","evidencia_revalidada","ancoras_exatas_distintas","ancoras_divergentes","identidade_anterior","identidade_proposta","alias_original_reproduzido")}
        info["identidade_publicada"]=x["candidato"]
        info["identidade_raw"]=z["candidato"]
        if s in ("5490","7877"):
            policy=C["P9"] if s=="5490" else C["P10"]
            trial=policy["candidate"](o,n,args.source,ptr["run_id"],1,sha(srcp))
            info["politica_existente"]={"candidato_reconstruido":trial is not None,"ancoras_iguais":z["asset"]["ancoras"]==policy["POLICY"]["ancoras"],"ancoras_raw":z["asset"]["ancoras"],"ancoras_politica":policy["POLICY"]["ancoras"],"preservada_hash_confere":policy["h"](n)==policy["POLICY"]["sha256_preservada"]}
        if not o["data_referencia_financeira"] or not valid_quote(z) or not stable(x["candidato"],z["candidato"]) or x["cnpj_caixa"]!=z["cnpj_caixa"] or x["nome_caixa"]!=z["nome_caixa"]:
            info["estado"]="sem_serie_ou_identidade_incompativel";continue
        # Diagnostic wrapper only, no publication record is ever emitted.
        probe={**n,"data_referencia_financeira":ref,"registro_fonte":z}
        c=z["candidato"];key=(c["cnpj_financeiro"],c.get("id_subclasse") or "")
        keys[key].append(s);targets[s]=(o,probe)
    for key,ids in keys.items():
        if len(ids)>1:
            for s in ids:rows[s]["estado"]="identidade_financeira_duplicada";targets.pop(s)
    need(bool(targets),"Nenhuma serie auditavel")
    obs,rates,evidence=C["collect"](list(targets.values()))
    for s,(o,n) in targets.items():
        info=rows[s];x=o["registro_fonte"];z=n["registro_fonte"]
        series=obs.get(s,{})
        invalid=[str(d) for d,v in series.items() if len(v)!=1 or v[0] is None or v[0]<=0]
        info["datas_invalidas"]=invalid
        if not series or invalid:
            info["estado"]="serie_ausente_ou_duplicada";continue
        quotes={d:v[0] for d,v in series.items() if d<=iso(ref)}
        if not quotes:info["estado"]="serie_ausente";continue
        prior=iso(o["data_referencia_financeira"]);end=iso(ref)
        prior_match=quotes.get(prior)==decimal(x["cota_data_comum"]);new_match=quotes.get(end)==decimal(z["cota_data_comum"])
        missing=sorted(str(d) for d in rates if min(quotes)<=d<=end and d not in quotes)
        extra=sorted(str(d) for d in quotes if d not in rates)
        info.update(cota_publicada_valor=x["cota_data_comum"],cota_publicada_recoletada=str(quotes[prior]) if prior in quotes else None,cota_candidata_valor=z["cota_data_comum"],cota_candidata_recoletada=str(quotes[end]) if end in quotes else None,cota_anterior_confere=prior_match,cota_nova_confere=new_match,lacunas=missing,datas_extras=extra)
        events=[]
        for d,e in zip(sorted(quotes),sorted(quotes)[1:]):
            change=(quotes[e]/quotes[d]-1)*100
            if abs(change)>=10:events.append({"base":str(d),"fim":str(e),"cota_base":str(quotes[d]),"cota_fim":str(quotes[e]),"retorno_pct":str(change)})
        info["saltos_recoletados"]=events
        info["ancoras_recoletadas"]=[{"data":v["data"],"status_origem":v["status"],"asset":v["asset"],"cvm":str(quotes[iso(v["data"])]) if iso(v["data"]) in quotes else None} for v in z["asset"]["ancoras"]]
        for v in info["ancoras_recoletadas"]:
            v["datas_proximas_cota_asset"]=[str(d) for d,w in quotes.items() if abs((d-iso(v["data"])).days)<=7 and w==decimal(v["asset"])]
            v["sipii"]=sip_matches(s,x["cnpj_caixa"],v,sip)
        for e in events:e["asset_arquivado"]=event_matches(s,x["cnpj_caixa"],e,assets)
        info["cotas_publicadas_e_recoletadas_nos_periodos"]={p:{"publicado":x["rentabilidades"][p],"recoletado":R["compute"](quotes,rates,prior,p)} for p in P}
        info["rentabilidades_candidatas_e_recoletadas"]={p:{"candidata":z["rentabilidades"][p],"recoletada":R["compute"](quotes,rates,end,p)} for p in P}
        info["datas_proximas_cota_publicada"]=[str(d) for d,w in quotes.items() if abs((d-prior).days)<=7 and w==decimal(x["cota_data_comum"])]
        info["revisao_cota_publicada_sipii"]=sip_matches(s,x["cnpj_caixa"],{"data":str(prior),"cvm":info["cota_publicada_recoletada"]},sip)
        if not prior_match or not new_match or missing or extra:
            info["estado"]="cotas_ou_calendario_divergentes";continue
        f0,_=reproduce(x,{d:v for d,v in quotes.items() if d<=prior},rates,str(prior))
        f1,_=reproduce(z,quotes,rates,ref)
        info["divergencias_reproducao_anterior"]=f0;info["divergencias_reproducao_candidata"]=f1
        info["estado"]="rentabilidades_reproduzidas_pendentes_de_politica" if not f0 and not f1 else "rentabilidade_divergente"
        # Existing recurring verifier used unchanged, no authorization conferred.
        info["resultado_verificador_v933_5"]=C["verify_series"](o,n,series,rates) or "ok"
    out={"versao":"937.4","modo":"diagnostico_isolado","run_origem":ptr["run_id"],"sha256_publicacao":ptr["sha256_payload"],"sha256_candidato_raw":sha(args.source/"candidato.json"),"referencia":ref,"gerado_em":datetime.now(timezone.utc).isoformat(),"total":len(rows),"resumo":dict(Counter(v["estado"] for v in rows.values())),"evidencias":evidence,"registros":list(rows.values()),**FLAGS}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    for s,info in rows.items():
        print("PENDENCIA",s,info["estado"],"ciclo",info["bloqueio_ciclo"],"cota_anterior",info.get("cota_anterior_confere"),"cota_nova",info.get("cota_nova_confere"),"saltos",len(info.get("saltos_recoletados",[])),"verificador",info.get("resultado_verificador_v933_5"),flush=True)
    print("RESUMO",json.dumps(out["resumo"],ensure_ascii=False),flush=True)
if __name__=="__main__":main()

