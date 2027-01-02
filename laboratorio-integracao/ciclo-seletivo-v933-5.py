"""V933.5: recurring selective preview, no production writes or PDF downloads."""
import argparse,copy,hashlib,json,runpy
from collections import Counter,defaultdict
from datetime import date,datetime,timezone
from decimal import Decimal,localcontext
from pathlib import Path
ROOT=Path(__file__).resolve().parent
BASE=ROOT/"previa-seletiva-v933-4"
PUB=ROOT/"publicacao-v934"
M=runpy.run_path(str(ROOT/"motor-seletivo-v933-4.py"))
R=runpy.run_path(str(ROOT/"reconstruir-financeiro-v933-2.py"))
H=runpy.run_path(str(ROOT/"homologar-v933-3.py"))
Q=runpy.run_path(str(ROOT/"fila-homologacao-v933-3-1.py"))
P2=runpy.run_path(str(ROOT/"politica-p2-v934-4.py"))
P1=runpy.run_path(str(ROOT/"politica-saltos-v934-6.py"))
P7=runpy.run_path(str(ROOT/"politica-saltos-v934-7.py"))
P8=runpy.run_path(str(ROOT/"politica-estruturado-v934-8.py"))
P9=runpy.run_path(str(ROOT/"politica-ancoras-v934-9.py"))
P10=runpy.run_path(str(ROOT/"politica-ancoras-v935.py"))
P4=runpy.run_path(str(ROOT/"politica-p4-v937-3.py"))
REV=runpy.run_path(str(ROOT/"politica-revisao-v937-6.py"))
ING=runpy.run_path(str(ROOT/"politica-ingresso-v937-8.py"))
ARX=runpy.run_path(str(ROOT/"politica-ingresso-v937-9.py"))
GIANT=runpy.run_path(str(ROOT/"politica-giant-v938-2.py"))
V939=runpy.run_path(str(ROOT/"politica-lote-a-v939.py"))
def historical_policy(s):return P4 if s in P4["ROWS"] else P7 if s in P7["ROWS"] else P1
FLAGS=M["FLAGS"]; PERIODS=M["PERIODS"]; need=M["need"]
PUBLIC="2026-12-08"
PN="previa-dinamica-v932-9-5.json";MN="manifesto-dinamico-v932-9-5.json"
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def write(p,x):M["write"](p,x)
def iso(s):return date.fromisoformat(s)
def checked_pointer(p):
    M["locked"](p)
    need(p["pasta"]==f"run-{int(p['run_id'])}-{int(p['tentativa'])}" and p["modo"]=="previa_experimental","Ponteiro invalido")
    folder=BASE/p["pasta"]
    m=read(folder/MN);d=read(folder/PN)
    need(sha(folder/MN)==p["sha256_manifesto"] and sha(folder/PN)==p["sha256_payload"]==m["sha256"] and p["resumo"]==m["resumo"]==d["resumo"],"Snapshot anterior divergente")
    M["locked"](m);M["locked"](d)
    return d
def run_key(p):
    return (int(p["run_id"]),int(p["tentativa"]))
def select_base(active,public,run,attempt):
    """A recurring cycle starts from the authenticated public snapshot, never a divergent preview."""
    if public is None:public=active  # Bootstrap before first public pointer exists.
    for k in ("referencia_publica","sha256_referencia_publica","sha256_asset"):
        need(active[k]==public[k],"Base comercial publica/previa divergente")
    need((run,attempt)>=max(run_key(active),run_key(public)),"Execucao anterior a base vigente")
    if active!=public:
        need((run,attempt)>max(run_key(active),run_key(public)),
             "V937.1: nova execucao CVM necessaria para reconciliar previa e publicacao; snapshots anteriores intactos")
    return public
def test_public_base():
    common={"referencia_publica":"2026-12-08","sha256_referencia_publica":"r","sha256_asset":"a","tentativa":1}
    public={**common,"run_id":10,"sha256_payload":"public"}
    active={**common,"run_id":20,"sha256_payload":"preview"}
    need(select_base(active,public,21,1)==public,"Teste base publicada prevalece")
    need(select_base(public,public,10,1)==public,"Teste repeticao idempotente")
    need(select_base(active,None,21,1)==active,"Teste inicializacao")
    for a,p,r,t in ((active,public,20,1),(active,public,19,1),(public,active,19,1),
                    (active,{**public,"sha256_asset":"outro"},21,1)):
        try:select_base(a,p,r,t)
        except ValueError:continue
        raise AssertionError("Base divergente ou execucao antiga aceita")
def finance(row):
    x=row["registro_fonte"]
    return x["cota_data_comum"],x["rentabilidades"]
def screen(old,new,allowed):
    if not allowed:return "fora_lote_P3"
    if not new or new["estado"]!="avanco_simulado" or not new["data_referencia_financeira"]:return "candidato_indisponivel"
    o,n=old["registro_fonte"],new["registro_fonte"]
    if old["siico"]!=new["siico"] or o["cnpj_caixa"]!=n["cnpj_caixa"] or o["nome_caixa"]!=n["nome_caixa"]:return "cadastro_divergente"
    if M["reconcile_identity"](old,new) is None:return "identidade_ou_ids_alterados"
    d0,d1=old["data_referencia_financeira"],new["data_referencia_financeira"]
    if not d0 or d1<d0:return "retrocesso"
    if d1==d0:return "sem_avanco" if finance(old)==finance(new) else "revisao_na_mesma_data"
    if not n["cota_data_comum"] or Decimal(n["cota_data_comum"])<=0:return "cota_invalida"
    for k in PERIODS:
        a,b=o["rentabilidades"][k],n["rentabilidades"][k]
        if a["status"]=="calculado_preliminar" and b["status"]!="calculado_preliminar":return "regressao_periodo:"+k
        if b["status"]!="calculado_preliminar" and (k in ("dia","mes") or any(b.get(i) is not None for i in ("retorno_pct","cdi_pct","percentual_cdi"))):return "periodo_invalido:"+k
    return None
# B3 Ofício Circular 057/2026-VNC, 17/11/2026, Anexo 1.
# Calendar of negotiation, not an independent certification of DI values.
CLOSED_2027={iso(d) for d in ("2027-01-01","2027-02-08","2027-02-09","2027-03-26","2027-04-21","2027-05-27","2027-09-07","2027-10-12","2027-11-02","2027-11-15","2027-12-24","2027-12-31")}
CAL_2027_SOURCE="https://www.b3.com.br/data/files/30/44/54/98/ECAE1A108E6A2C1AAC094EA8/OC%20057-2026-VNC%20CALENDARIO%20DE%20FERIADOS%20EM%202027%20E%20FUNCIONAMENTO%20DA%20B3%20EM%2010022027%20QUARTAFEIRA%20DE%20CINZAS_PT.pdf"
def calendar_reference(rates,start,end):
    from datetime import timedelta
    need(start<=end and start.year>=2025 and end.year<=2027,"Calendario fora da cobertura revisada")
    closed=set(H["CLOSED"])|CLOSED_2027
    expected={start+timedelta(days=i) for i in range((end-start).days+1) if (start+timedelta(days=i)).weekday()<5 and start+timedelta(days=i) not in closed}
    actual=set(rates)
    return {"esperadas":len(expected),"ausentes":sorted(map(str,expected-actual)),"extras":sorted(map(str,actual-expected))}
def test_calendar_2027():
    # Carnival closed, Ash Wednesday and local Sao Paulo holiday open.
    from datetime import timedelta
    start,end=iso("2027-02-05"),iso("2027-02-11")
    rates={iso(d):Decimal("0.05") for d in ("2027-02-05","2027-02-10","2027-02-11")}
    need(calendar_reference(rates,start,end)=={"esperadas":3,"ausentes":[],"extras":[]},"Teste Carnaval 2027")
    need(calendar_reference({},iso("2027-01-25"),iso("2027-01-25"))["ausentes"]==["2027-01-25"],"Feriado local incorreto")
    need(calendar_reference({},iso("2027-12-24"),iso("2027-12-24"))["esperadas"]==0,"Vespera Natal")
    need(calendar_reference({},iso("2027-12-31"),iso("2027-12-31"))["esperadas"]==0,"Vespera Ano Novo")
    # Preserve previous calendar results exactly.
    start,end=iso("2025-11-04"),iso("2026-12-10")
    old=H["calendar_check"]({"inicio_janela":str(start),"referencia_comum":str(end),"cdi_diario":[]})
    need(calendar_reference({},start,end)["ausentes"]==old["ausentes"],"Regressao calendario 2025/26")
# Excecao nominal: painel oficial B3, Taxa DI 24/12, 13,65% a.a.
# Consulta indexada em 29/12/2026; nao se presume valor em outras datas.
DI_EXCECOES_PUBLICADAS={"2026-12-24":{"url":"https://www.b3.com.br/?trk=test","taxa_aa":"13.65","origem":"painel oficial Taxa DI B3 (consulta indexada em 29/12/2026)"}}
def cal_check(rates,start,end):
    c=calendar_reference(rates,start,end)
    extras=[]
    for d in c["extras"]:
        e=Q["DI_EVIDENCE"].get(d) or DI_EXCECOES_PUBLICADAS.get(d)
        if not e:continue
        with localcontext() as ctx:
            ctx.prec=40
            value=((1+Decimal(e["taxa_aa"])/100)**(Decimal(1)/252)-1)*100
        if abs(value-rates[iso(d)])<=Decimal("0.0000005"):extras.append(d)
    need(not c["ausentes"] and set(c["extras"])==set(extras) and end in rates,
         "Calendario DI nao conciliado: ausentes="+str(c["ausentes"])+", extras_sem_evidencia="+str(sorted(set(c["extras"])-set(extras)))+", referencia_sem_cdi="+str(end not in rates))
    return {"observadas":len(rates),"esperadas_ajustadas":c["esperadas"]+len(extras),"extras_documentadas":extras,"evidencias_extras":{d:Q["DI_EVIDENCE"].get(d) or DI_EXCECOES_PUBLICADAS.get(d) for d in extras},"fonte":"SGS 12 + calendario B3 de referencia","fonte_calendario_2027":CAL_2027_SOURCE}
def test_di_excecao_natal_2026():
    d=iso("2026-12-24")
    need(cal_check({d:Decimal("0.050788")},d,d)["extras_documentadas"]==["2026-12-24"],"DI 24/12/2026")
    for day,rates in ((d,{d:Decimal("0.050789")}),(d,{}),(iso("2026-12-31"),{iso("2026-12-31"):Decimal("0.050788")})):
        try:cal_check(rates,day,day)
        except ValueError:continue
        raise AssertionError("Calendario aceitou DI sem evidencia exata")
def collect(targets):
    # Reuse the daily candidate; only a genuinely newer quote requires independent raw checks.
    end=max(iso(n["data_referencia_financeira"]) for o,n in targets)
    start=min([date(2025,11,4)]+[iso(v["base"]) for o,n in targets for x in (o,n) for v in x["registro_fonte"]["rentabilidades"].values() if v.get("base")])
    need(start.year>=2025 and end.year<=2027,"Calendario de referencia precisa ser estendido para novo ano")
    rates,bc=R["official_cdi"](start,end); cal=cal_check(rates,start,end)
    keys={(n["registro_fonte"]["candidato"]["cnpj_financeiro"],n["registro_fonte"]["candidato"].get("id_subclasse") or ""):n["siico"] for o,n in targets}
    need(len(keys)==len(targets),"Identidade duplicada")
    obs=defaultdict(lambda:defaultdict(list));sources=[];cnpjs={k[0] for k in keys}
    for month in R["months"](start,end):
        z,meta=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in R["rows"](z,member):
                    c=R["digits"](R["value"](row,"cnpj_fundo_classe","cnpj_fundo"))
                    if c not in cnpjs:continue
                    k=(c,R["value"](row,"id_subclasse") or "")
                    if k not in keys:continue
                    d=iso(R["value"](row,"dt_comptc"))
                    if start<=d<=end:obs[keys[k]][d].append(R["decimal"](R["value"](row,"vl_quota")))
        print("CVM",month,flush=True)
    return obs,rates,{"calendario":cal,"fonte_cdi":bc,"fontes_cvm":sources,"inicio":start.isoformat(),"fim":end.isoformat()}
def verify_series(old,new,series,rates):
    end=iso(new["data_referencia_financeira"]); prior=iso(old["data_referencia_financeira"])
    obs={d:v for d,v in series.items() if d<=end}
    if not obs or any(len(v)!=1 or v[0] is None or v[0]<=0 for v in obs.values()):return "duplicidade_ou_cota_invalida"
    quotes={d:v[0] for d,v in obs.items()}
    if prior not in quotes or end not in quotes:return "cota_anterior_ou_nova_ausente"
    if quotes[prior]!=Decimal(old["registro_fonte"]["cota_data_comum"]) or quotes[end]!=Decimal(new["registro_fonte"]["cota_data_comum"]):return "cota_anterior_ou_nova_divergente"
    if any(d not in quotes for d in rates if min(quotes)<=d<=end) or any(d not in rates for d in quotes):return "lacuna_ou_data_extra"
    why,_=historical_policy(old["siico"])["historical_check"](old,new,quotes)
    if why:return why
    if old["siico"] in P9["ROWS"] and not P9["verify_pinned_anchors"](new,quotes):return "ancora_nominal_recoleta_divergente"
    if old["siico"] in P10["ROWS"] and not P10["verify_pinned_anchors"](new,quotes):return "ancora_nominal_recoleta_divergente"
    if not REV["verify_evidence"](old,new,quotes):return "revisao_nominal_cvm_divergente"
    anchors=new["registro_fonte"]["asset"]["ancoras"]
    exact={x["data"] for x in anchors if x["status"]=="exata" and iso(x["data"]) in quotes and quotes[iso(x["data"])]==Decimal(x["asset"])}
    if len(exact)<2 or any((x["status"]=="divergente" and not (P9["anchor_allowed"](old,new,x,quotes) or P10["anchor_allowed"](old,new,x,quotes))) or (x["status"]=="exata" and x["data"] not in exact) for x in anchors):return "ancoras_asset_divergentes"
    for x,ref in ((old,prior),(new,end)):
        for p in PERIODS:
            v=x["registro_fonte"]["rentabilidades"][p]
            calc=R["compute"](quotes,rates,ref,p)
            if v["status"]=="calculado_preliminar":
                if calc["status"]!="calculado_preliminar" or any(v[k]!=calc[k] for k in ("base","fim","dias_cdi")) or any(abs(Decimal(v[k])-Decimal(calc[k]))>Decimal("0.0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")):return "reproducao_divergente:"+p
            elif x is new and (p in ("dia","mes") or calc["status"]!="historico_insuficiente" or not v.get("base") or iso(v["base"])>=min(quotes)):return "ausencia_nao_justificada:"+p
    return None
def choose(old,new,allowed,verify):
    why=screen(old,new,allowed)
    if why is None:why=verify(old,new)
    return (copy.deepcopy(new),"atualizado") if why is None else (copy.deepcopy(old),why)
def selftest(old):
    # Synthetic dates only in memory, never serialized into a preview.
    n=copy.deepcopy(old);n["data_referencia_financeira"]=(iso(old["data_referencia_financeira"])+__import__("datetime").timedelta(days=1)).isoformat()
    picked,why=choose(old,n,True,lambda a,b:None);need(picked==n and why=="atualizado","Teste avanco")
    for bad,allow,ver in [(None,True,lambda a,b:None),(n,False,lambda a,b:None),(n,True,lambda a,b:"lacuna"),(old,True,lambda a,b:None)]:
        picked,why=choose(old,bad,allow,ver);need(picked==old and why!="atualizado","Teste preservacao")
    renumber=copy.deepcopy(n)
    renumber["identidade_proposta"]["id_registro_fundo"]=str(int(n["identidade_proposta"]["id_registro_fundo"])+1)
    renumber["identidade_proposta"]["id_registro_classe"]=str(int(n["identidade_proposta"]["id_registro_classe"])+1)
    need(M["reconcile_identity"](old,renumber)=={"identidade_proposta":{k:{"anterior":old["identidade_proposta"][k],"atual":renumber["identidade_proposta"][k]} for k in M["VOLATILE"]}},"Teste trilha cadastral")
    need(choose(old,renumber,True,lambda a,b:None)[1]=="atualizado","Teste IDs reconciliados")
    need(choose(old,renumber,True,lambda a,b:"ancoras_asset_divergentes")[0]==old,"Teste IDs nao dispensam serie")
    for k in M["STABLE"]:
        invalid=copy.deepcopy(renumber);invalid["identidade_proposta"][k]="invalid"
        need(screen(old,invalid,True)=="identidade_ou_ids_alterados","Teste identidade estavel "+k)
    invalid=copy.deepcopy(renumber);invalid["identidade_proposta"]["campo_novo"]="x"
    need(screen(old,invalid,True)=="identidade_ou_ids_alterados","Teste campo desconhecido")
    tampered=copy.deepcopy(n);tampered["identidade_proposta"]["cnpj_financeiro"]="0"
    need(choose(old,tampered,True,lambda a,b:None)[0]==old,"Teste identidade")
    tampered=copy.deepcopy(old);tampered["registro_fonte"]["cota_data_comum"]="999"
    need(choose(old,tampered,True,lambda a,b:None)[1]=="revisao_na_mesma_data","Teste mesma data")
    tampered=copy.deepcopy(n);tampered["registro_fonte"]["rentabilidades"]["dia"]["status"]="historico_insuficiente"
    need(choose(old,tampered,True,lambda a,b:None)[0]==old,"Teste perda periodo")
    first=iso(old["data_referencia_financeira"])
    need(verify_series(old,n,{first:[Decimal(1),Decimal(2)]},{first:Decimal(".05")})=="duplicidade_ou_cota_invalida","Teste duplicidade")
def main():
    p=argparse.ArgumentParser();p.add_argument("source",type=Path);p.add_argument("out",type=Path);p.add_argument("run",type=int);p.add_argument("attempt",type=int);a=p.parse_args()
    test_calendar_2027()
    test_di_excecao_natal_2026()
    test_public_base()
    active=read(BASE/"atual.json");active_data=checked_pointer(active)
    public=read(PUB/"atual.json") if (PUB/"atual.json").exists() else None
    ptr=select_base(active,public,a.run,a.attempt)
    prior=active_data if ptr==active else checked_pointer(ptr)
    recovering=ptr!=active
    if recovering:
        print("V937.1: revalidar a partir da base publicada",ptr["pasta"],"previa anterior",active["pasta"],flush=True)
    # Immutable initial P3 audit plus the 11 separately reviewed and authorized P2 rows.
    audit=M["read"](ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
    allowed={x["siico"] for x in audit["registros"] if x["estado_financeiro"]=="evidencias_financeiras_conferidas"}
    need(len(allowed)==136 and not allowed.intersection(P2["ROWS"]),"Lote inicial divergente")
    p3=allowed.copy();allowed.update(P2["ROWS"]);need(len(allowed)==147 and not allowed.intersection(P1["ROWS"]),"Lote anterior divergente")
    allowed.update(P1["ROWS"]);need(len(allowed)==153 and not allowed.intersection(P7["ROWS"]),"Lote autorizado anterior divergente")
    allowed.update(P7["ROWS"]);need(len(allowed)==170 and not allowed.intersection(P8["ROWS"]),"Lote V934.7 divergente")
    allowed.update(P8["ROWS"]);need(len(allowed)==171 and not allowed.intersection(P9["ROWS"]),"Lote V934.8 divergente")
    allowed.update(P9["ROWS"]);need(len(allowed)==172 and not allowed.intersection(P10["ROWS"]),"Lote V934.9 divergente")
    allowed.update(P10["ROWS"]);need(len(allowed)==173 and not allowed.intersection(P4["ROWS"]),"Lote V935 divergente")
    allowed.update(P4["ROWS"]);need(len(allowed)==179,"Lote V937.3 divergente")
    src=read(a.source/PN);sm=read(a.source/MN);reg=read(a.source/"registro-v932-5.json")
    for x in (src,sm):M["locked"](x)
    need(reg["run_id"]==a.run and reg["tentativa"]==a.attempt and reg["rotina"]=="cvm" and reg["resultado_tecnico"]=="success" and reg["publicou"] is False and reg["publicacao_autorizada"] is False and reg["homologado"] is False,"Origem nao autorizada")
    source_hash=sha(a.source/PN)
    need(source_hash==sm["sha256"] and sm["resumo"]==src["resumo"],"Manifesto origem divergente")
    for k in ("referencia_publica","sha256_referencia_publica","sha256_asset"):need(prior[k]==src[k]==ptr[k], "Base comercial divergente")
    oi=M["index"](prior["registros"],"siico");ni=M["index"](src["registros"],"siico")
    need(oi.keys()==ni.keys() and allowed<=oi.keys(),"Inventario divergente")
    need((a.run,a.attempt)>=(ptr["run_id"],ptr["tentativa"]),"Execucao anterior a base vigente")
    for x in list(oi.values())+list(ni.values()):M["locked"](x);M["locked"](x["registro_fonte"])
    selftest(next(oi[s] for s in p3 if oi[s]["data_referencia_financeira"]=="2026-12-10") if any(oi[s]["data_referencia_financeira"]=="2026-12-10" for s in p3) else next(oi[s] for s in p3))
    gate={};p4proofs={};revproofs={}
    for s,o in oi.items():
        if s in (P9["ROWS"].keys()|P10["ROWS"].keys()):
            reconstructed=(P9 if s in P9["ROWS"] else P10)["candidate"](o,ni[s],a.source,a.run,a.attempt,source_hash)
            if reconstructed is not None:ni[s]=reconstructed
        effective,proof=P2["effective_old"](o,ni[s],a.run,a.attempt,source_hash)
        p1proof=None;p7proof=None;p8proof=None;p9proof=None;p10proof=None
        if effective is not None:effective,p1proof=P1["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        if effective is not None:effective,p7proof=P7["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        if effective is not None:effective,p8proof=P8["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        if effective is not None:effective,p9proof=P9["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        if effective is not None:effective,p10proof=P10["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        p4proofs[s]=None
        if effective is not None:effective,p4proofs[s]=P4["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        revproofs[s]=None
        if effective is not None:effective,revproofs[s]=REV["effective_old"](effective,ni[s],a.run,a.attempt,source_hash)
        screened="autorizacao_individual_incompativel" if effective is None else screen(effective,ni[s],s in allowed)
        if screened is None and (a.run,a.attempt)==(ptr["run_id"],ptr["tentativa"]):screened="aguardar_nova_execucao_cvm"
        gate[s]=(effective,proof,p1proof,p7proof,p8proof,p9proof,p10proof,screened)
    targets=[(effective,ni[s]) for s,(effective,_,_,_,_,_,_,screened) in gate.items() if screened is None]
    evidence={};obs={};rates={};error=None
    if targets:
        try:obs,rates,evidence=collect(targets)
        except Exception as e:error=type(e).__name__+": "+str(e)[:250]
    def verify(o,n):
        if error:return "fonte_ou_calendario_indisponivel"
        return verify_series(o,n,obs.get(o["siico"],{}),rates)
    ingress=None;ingress_error=None
    if not error and (a.run,a.attempt)>max(run_key(ptr),run_key(active)):
        try:ingress=ING["prepare"](oi[ING["S"]],prior,src,read(a.source/"candidato.json"),globals())
        except Exception as e:ingress_error=type(e).__name__+": "+str(e)[:250]
    arx=None;arx_error=None
    if not error and (a.run,a.attempt)>max(run_key(ptr),run_key(active)):
        try:arx=ARX["prepare"](oi[ARX["S"]],prior,src,read(a.source/"candidato.json"),globals())
        except Exception as e:arx_error=type(e).__name__+": "+str(e)[:250]
    giant=None;giant_error=None
    if not error and (a.run,a.attempt)>max(run_key(ptr),run_key(active)):
        try:giant=GIANT["prepare"](oi[GIANT["S"]],prior,src,read(a.source/"candidato.json"),globals())
        except Exception as e:giant_error=type(e).__name__+": "+str(e)[:250]
    if giant and not targets and not ingress and not arx:evidence=giant[1]["coleta"]
    if ingress and not targets:evidence=ingress[1]["coleta"]
    if arx and not targets and not ingress:evidence=arx[1]["coleta"]
    lote={};lote_errors={}
    if not error and (a.run,a.attempt)>max(run_key(ptr),run_key(active)):
        try:lote,lote_errors=V939["prepare"](oi,prior,src,read(a.source/"candidato.json"),globals())
        except Exception as e:lote_errors={s:type(e).__name__+": "+str(e)[:250] for s in V939["APPROVED"]}
    if lote and not targets and not ingress and not arx and not giant:evidence=next(iter(lote.values()))[1]["coleta"]
    rows=[];decisions=[]
    for s,o in oi.items():
        if s in V939["APPROVED"]:
            if s in lote:
                n=lote[s][0];rows.append(n);decisions.append({"siico":s,"resultado":"atualizado","referencia":n["data_referencia_financeira"],"candidata":n["data_referencia_financeira"],"alias":False,"autorizacao_v939":n["reconciliacao_v939"],"verificacao_serie":{"executada":True,"aprovada":True,"resultado":"ok"}})
            else:
                err=lote_errors.get(s);rows.append(copy.deepcopy(o));decisions.append({"siico":s,"resultado":"reconciliacao_nominal_pendente" if err else "sem_avanco","referencia":o["data_referencia_financeira"],"candidata":None,"alias":False,"verificacao_serie":{"executada":bool(err),"aprovada":False,"resultado":err or "nao_executada"}})
            continue
        if s==GIANT["S"]:
            if giant:
                n=giant[0];rows.append(n);decisions.append({"siico":s,"resultado":"atualizado","referencia":n["data_referencia_financeira"],"candidata":n["data_referencia_financeira"],"alias":False,"autorizacao_v938_2":n["reconciliacao_v938_2"],"verificacao_serie":{"executada":True,"aprovada":True,"resultado":"ok"}})
            else:
                rows.append(copy.deepcopy(o));decisions.append({"siico":s,"resultado":"reconciliacao_nominal_pendente" if giant_error else "sem_avanco","referencia":o["data_referencia_financeira"],"candidata":None,"alias":False,"verificacao_serie":{"executada":bool(giant_error),"aprovada":False,"resultado":giant_error or "nao_executada"}})
            continue
        if s==ING["S"]:
            if ingress:
                n=ingress[0];rows.append(n);decisions.append({"siico":s,"resultado":"atualizado","referencia":n["data_referencia_financeira"],"candidata":n["data_referencia_financeira"],"alias":False,"autorizacao_v937_8":n["ingresso_v937_8"],"verificacao_serie":{"executada":True,"aprovada":True,"resultado":"ok"}})
            else:
                rows.append(copy.deepcopy(o));decisions.append({"siico":s,"resultado":"ingresso_nominal_pendente" if ingress_error or not o["data_referencia_financeira"] else "sem_avanco","referencia":o["data_referencia_financeira"],"candidata":None,"alias":False,"verificacao_serie":{"executada":bool(ingress_error),"aprovada":False,"resultado":ingress_error or "nao_executada"}})
            continue
        if s==ARX["S"]:
            if arx:
                n=arx[0];rows.append(n);decisions.append({"siico":s,"resultado":"atualizado","referencia":n["data_referencia_financeira"],"candidata":n["data_referencia_financeira"],"alias":False,"autorizacao_v937_9":n["ingresso_v937_9"],"verificacao_serie":{"executada":True,"aprovada":True,"resultado":"ok"}})
            else:
                rows.append(copy.deepcopy(o));decisions.append({"siico":s,"resultado":"ingresso_nominal_pendente" if arx_error or not o["data_referencia_financeira"] else "sem_avanco","referencia":o["data_referencia_financeira"],"candidata":None,"alias":False,"verificacao_serie":{"executada":bool(arx_error),"aprovada":False,"resultado":arx_error or "nao_executada"}})
            continue
        effective,proof,p1proof,p7proof,p8proof,p9proof,p10proof,screened=gate[s]
        why=screened if screened is not None else verify(effective,ni[s])
        why=why or "atualizado"
        # Preserve the actual prior row byte-for-byte on any failed test, never the temporary effective row.
        n=copy.deepcopy(ni[s] if why=="atualizado" else o)
        checked=screened is None and error is None
        transition=M["reconcile_identity"](effective,ni[s]) if screened is None else None
        confirmed=[]
        if why=="atualizado" and s in (P1["ROWS"].keys()|P7["ROWS"].keys()|P4["ROWS"].keys()):
            sz={d:v[0] for d,v in obs[s].items() if d<=iso(ni[s]["data_referencia_financeira"])}
            w,confirmed=historical_policy(s)["historical_check"](effective,ni[s],sz);need(w is None,"Prova de salto divergente")
        rows.append(n);decisions.append({"siico":s,"resultado":why,"referencia":n["data_referencia_financeira"],"candidata":ni[s]["data_referencia_financeira"],
            "alias":o["registro_fonte"]["status"]=="candidato_alias_explicito",
            "reconciliacao_cadastral":transition,"autorizacao_v934_4":proof if why=="atualizado" else None,
            "autorizacao_v934_6":p1proof if why=="atualizado" else None,"autorizacao_v934_7":p7proof if why=="atualizado" else None,"autorizacao_v934_8":p8proof if why=="atualizado" else None,"autorizacao_v934_9":p9proof if why=="atualizado" else None,"autorizacao_v935":p10proof if why=="atualizado" else None,"autorizacao_v937_3":p4proofs[s] if why=="atualizado" else None,"autorizacao_v937_6":revproofs[s] if why=="atualizado" else None,"saltos_reconciliados":confirmed,
            "verificacao_serie":{"executada":checked,"aprovada":checked and why=="atualizado","resultado":("ok" if why=="atualizado" else why) if checked else "nao_executada"}})
        need(why=="atualizado" or n==o,"Preservacao alterada")
        need(not o["data_referencia_financeira"] or n["data_referencia_financeira"]>=o["data_referencia_financeira"],"Retrocesso")
    # A partial update must not introduce distinct intervals for the same period and date in the legacy UI.
    gs=M["groups"](rows)
    need(len({(g["periodo"],g["fim"]) for g in gs})==len(gs),"Intervalos incompatíveis na mesma data; preservar base")
    counts=Counter(x["resultado"] for x in decisions);updated=counts["atualizado"]
    out=a.out/"laboratorio-integracao/previa-seletiva-v933-4";out.mkdir(parents=True,exist_ok=True)
    reserve=BASE/"reserva.json"
    if updated:
        need((a.run,a.attempt)>max(run_key(ptr),run_key(active)),"Mesmo run nao pode mudar dados")
        need(not (BASE/f"run-{a.run}-{a.attempt}").exists(),"Snapshot imutavel ja existe")
        data=M["payload"]({"data_referencia":PUBLIC},src,audit,rows)
        data["politica_seletiva"]="935.0+P4-seis" if prior.get("politica_seletiva")=="935.0+P4-seis" else "935.0"
        folder=out/f"run-{a.run}-{a.attempt}"
        write(folder/PN,data)
        manifest={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*FLAGS)}
        manifest.update({"arquivo":PN,"sha256":sha(folder/PN)})
        write(folder/MN,manifest)
        nextptr={**ptr,"run_id":a.run,"tentativa":a.attempt,"pasta":folder.name,"validado_em":datetime.now(timezone.utc).isoformat(),"sha256_manifesto":sha(folder/MN),"sha256_payload":sha(folder/PN),"resumo":data["resumo"]}
        write(out/"reserva.json",ptr);write(out/"atual.json",nextptr)
    else:
        need(not recovering,"V937.1: nenhuma nova linha validada contra a base publica; preservar previa e publicacao")
        data=prior;nextptr=ptr
        if not reserve.exists():write(out/"reserva.json",ptr)
        else:checked_pointer(read(reserve))
    checks=[r for r in decisions if r["verificacao_serie"]["executada"]]
    alias_checks=[r for r in checks if r["alias"]]
    summary={"executados":len(checks),"aprovados":sum(r["verificacao_serie"]["aprovada"] for r in checks),
             "aliases_elegiveis":sum(r["alias"] and r["siico"] in allowed for r in decisions),
             "aliases_executados":len(alias_checks),"aliases_aprovados":sum(r["verificacao_serie"]["aprovada"] for r in alias_checks)}
    report={"base_ciclo":"publicacao_vigente" if public is not None else "previa_inicial","sha256_previa_anterior":active["sha256_payload"],"reconciliacao_publicacao":recovering,"sha256_payload_origem":source_hash,"sha256_payload_anterior":ptr["sha256_payload"],"sha256_payload_candidato":nextptr["sha256_payload"],"verificacao_series":summary,"versao":"933.5","run_origem":a.run,"tentativa":a.attempt,"verificado_em":datetime.now(timezone.utc).isoformat(),"atualizados":updated,"preservados":210-updated,"lote_elegivel":len(allowed)+3+len(V939["APPROVED"]),"datas_financeiras":data["resumo"]["datas_financeiras"],"decisoes":dict(counts),"erro_fonte":error,"evidencias":evidence,"evidencias_ingresso_v937_8":ingress[1] if ingress else None,"erro_ingresso_v937_8":ingress_error,"evidencias_ingresso_v937_9":arx[1] if arx else None,"erro_ingresso_v937_9":arx_error,"evidencias_v938_2":giant[1] if giant else None,"erro_v938_2":giant_error,"evidencias_v939":{s:v[1] for s,v in lote.items()},"erros_v939":lote_errors,"registros":decisions,"ponteiro_ativo":nextptr["pasta"],"gate":{"liberar":False},**FLAGS}
    write(out/"ultimo-ciclo-v933-5.json",report)
    print("V933.5",json.dumps({k:v for k,v in report.items() if k not in ("registros","evidencias","evidencias_v938_2","evidencias_v939")},ensure_ascii=False),flush=True)
if __name__=="__main__":main()

