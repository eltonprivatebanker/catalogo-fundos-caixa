"""V938.0: auditoria somente leitura de series preservadas; sem promocao."""
import json, runpy
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
R=C["R"]; need=C["need"]; iso=date.fromisoformat
out=Path("auditoria-v938-0");out.mkdir(exist_ok=True)
ptr=C["read"](C["PUB"]/"atual.json");data=C["checked_pointer"](ptr)
end=iso(max(x["data_referencia_financeira"] for x in data["registros"] if x["data_referencia_financeira"]))
targets=[x for x in data["registros"] if x["data_referencia_financeira"] and iso(x["data_referencia_financeira"])<end]
need(len(targets)==25 and end==iso("2026-12-30"),"Escopo diferente: recalcular fila")
start=iso("2025-11-04")
ident={x["siico"]:x["registro_fonte"]["candidato"] for x in targets}
keys={(v["cnpj_financeiro"],v.get("id_subclasse") or ""):s for s,v in ident.items()}
need(len(keys)==len(targets),"Identidades duplicadas")
ids={k[0] for k in keys}; V=R["value"]; D=R["digits"]; dec=R["decimal"]
rates,bc=R["official_cdi"](start,end);cal=C["cal_check"](rates,start,end)
obs=defaultdict(lambda:defaultdict(list)); other=defaultdict(set);sources=[]
for month in R["months"](start,end):
    z,m=R["download"](R["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(m)
    with z:
        for member in z.namelist():
            if not member.lower().endswith(".csv"):continue
            for row in R["rows"](z,member):
                c=D(V(row,"cnpj_fundo_classe","cnpj_fundo"))
                if c not in ids:continue
                d=iso(V(row,"dt_comptc"))
                if not start<=d<=end:continue
                k=(c,V(row,"id_subclasse") or "")
                if k in keys:obs[keys[k]][d].append({a:V(row,a) for a in ("vl_quota","vl_patrim_liq","captc_dia","resg_dia","nr_cotst")})
                else:other[c].add(str(d))
    print("CVM",month,flush=True)
classes=defaultdict(list);subs=defaultdict(list);parents=defaultdict(list)
z,regmeta=R["download"](R["BASE"]+"CAD/DADOS/registro_fundo_classe.zip")
with z:
    for member in z.namelist():
        if Path(member).name.lower()=="registro_classe.csv":
            for row in R["rows"](z,member):
                c=D(V(row,"cnpj_classe"))
                if c in ids:classes[c].append(row)
    cids={V(r,"id_registro_classe") for rr in classes.values() for r in rr}
    fids={V(r,"id_registro_fundo") for rr in classes.values() for r in rr}
    for member in z.namelist():
        name=Path(member).name.lower()
        if name=="registro_fundo.csv":
            for row in R["rows"](z,member):
                k=V(row,"id_registro_fundo")
                if k in fids:parents[k].append(row)
        if name=="registro_subclasse.csv":
            for row in R["rows"](z,member):
                k=V(row,"id_registro_classe")
                if k in cids:subs[k].append(row)
result=[]
for old in targets:
    s=old["siico"];src=old["registro_fonte"];i=ident[s];c=i["cnpj_financeiro"];sub=i.get("id_subclasse") or ""
    cl=[r for r in classes[c] if V(r,"situacao")=="Em Funcionamento Normal"]
    pr=parents[V(cl[0],"id_registro_fundo")] if len(cl)==1 else []
    ss=subs[V(cl[0],"id_registro_classe")] if len(cl)==1 else []
    matching=[r for r in ss if V(r,"id_subclasse")==sub and V(r,"situacao")=="Em Funcionamento Normal"] if sub else []
    registered=(len(cl)==1 and len(pr)==1 and V(pr[0],"situacao")=="Em Funcionamento Normal" and D(src["cnpj_caixa"])==c and (len(matching)==1 if sub else not ss))
    raw=obs[s];bad=sorted(str(d) for d,v in raw.items() if len(v)!=1 or dec(v[0]["vl_quota"]) is None or dec(v[0]["vl_quota"])<=0)
    q={d:dec(v[0]["vl_quota"]) for d,v in raw.items() if str(d) not in bad}
    first=min(q) if q else end; gaps=sorted(str(d) for d in rates if first<=d<=end and d not in q);extras=sorted(str(d) for d in q if d not in rates)
    prior=iso(old["data_referencia_financeira"])
    prior_ok=q.get(prior)==dec(src["cota_data_comum"])
    same={p:R["compute"](q,rates,prior,p) for p in R["PERIODS"]}
    updated={p:R["compute"](q,rates,end,p) for p in R["PERIODS"]}
    repro={p:R["compare"](same[p],src["rentabilidades"][p]) for p in R["PERIODS"]}
    anchor=[]
    for a in src["asset"]["ancoras"]:
        d=iso(a["data"]);actual=q.get(d)
        anchor.append({**a,"cvm_recoleta":str(actual) if actual is not None else None,"exata":actual is not None and actual==dec(a["asset"]),"cvm_original_reproduzida":actual is not None and actual==dec(a["cvm"])})
    jumps=[];days=sorted(q)
    for a,b in zip(days,days[1:]):
        ret=(q[b]/q[a]-1)*100
        if abs(ret)>=10:
            jumps.append({"base":str(a),"fim":str(b),"retorno_pct":str(ret),"anterior":raw[a][0],"atual":raw[b][0]})
    failures=[p for p in R["PERIODS"] if src["rentabilidades"][p]["status"]=="calculado_preliminar" and repro[p]["status"]!="reproduzido"]
    newbad=[p for p in R["PERIODS"] if updated[p]["status"]!="calculado_preliminar" and (p in ("dia","mes") or src["rentabilidades"][p]["status"]=="calculado_preliminar")]
    reasons=[]
    if not registered or other[c]:reasons.append("cadastro_ou_subclasse")
    if not q or end not in q or bad or gaps or extras:reasons.append("integridade_serie")
    if not prior_ok or failures:reasons.append("revisao_financeira_anterior")
    if newbad:reasons.append("periodo_indisponivel")
    if jumps:reasons.append("salto_historico")
    if sum(a["exata"] for a in anchor)<2 or any(not a["exata"] for a in anchor):reasons.append("ancora_asset")
    a,b=iso("2026-11-16"),iso("2026-11-17")
    ret17=str((q[b]/q[a]-1)*100) if a in q and b in q else None
    item={"siico":s,"nome":src["nome_caixa"],"identidade_original":i,"classe_atual":cl,"pais":pr,"subclasses":ss,"cadastro_ok":registered,"outras_identidades":sorted(other[c]),"observacoes":len(q),"primeira":str(first),"ultima":str(max(q)) if q else None,"cota_30":str(q[end]) if end in q else None,"cota_anterior_ok":prior_ok,"invalidas":bad,"lacunas":gaps,"extras":extras,"ancoras":anchor,"saltos":jumps,"reproducao":repro,"calculos_30":updated,"retorno_cvm_17nov_pct":ret17,"retorno_asset_17nov_pct":src["asset"]["retornos_asset"].get("dia"),"bloqueios":reasons,"serie":[[str(d),str(q[d])] for d in days]}
    result.append(item)
    print("FUNDO",s,"obs",len(q),"cadastro",registered,"cota_anterior",prior_ok,"repro",failures,"novos",newbad,"ancoras",sum(a["exata"] for a in anchor),"/",len(anchor),"saltos",[(x["fim"],x["retorno_pct"][:10]) for x in jumps],"ret17",ret17,"bloqueios",reasons,flush=True)
summary={"total":len(result),"cota_30":sum(r["cota_30"] is not None for r in result),"cadastro_ok":sum(r["cadastro_ok"] for r in result),"serie_completa":sum("integridade_serie" not in r["bloqueios"] for r in result),"bloqueios":dict(Counter(b for r in result for b in r["bloqueios"])),"somente_ancora": [r["siico"] for r in result if r["bloqueios"]==["ancora_asset"]],"sem_bloqueio_tecnico":[r["siico"] for r in result if not r["bloqueios"]]}
report={"versao":"938.0","origem":ptr,"coletado_em":datetime.now(timezone.utc).isoformat(),"calendario":cal,"fonte_cdi":bc,"fontes_cvm":sources,"cadastro":regmeta,"resumo":summary,"registros":result,"homologado":False,"publicar":False,"aplicar":False}
(out/"relatorio.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("RESUMO",json.dumps(summary,ensure_ascii=False),flush=True)
