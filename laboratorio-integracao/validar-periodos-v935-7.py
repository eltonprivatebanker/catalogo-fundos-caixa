"""V935.7 — reconstrução integral por fundo e período (somente laboratório).
Não altera autorização, lote, ponteiro, publicação ou fórmulas. A indicação
'candidato_simulacao' é matemática e não equivale a homologação.
"""
import argparse
from collections import Counter
from datetime import date
from decimal import Decimal, localcontext
import json
from pathlib import Path
import runpy
import sys
from zipfile import ZipFile

HERE=Path(__file__).resolve().parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
PERIODS=("dia","mes","ano","12m")
STABLE=("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")
TOL=Decimal("0.0000001")
LIMIT=Decimal("10") # mesmo limiar absoluto das políticas V934.6/V934.7
def need(ok,msg):
    if not ok: raise ValueError(msg)
def read(p): return json.loads(p.read_bytes())
def idx(rows,k):
    r={str(x[k]):x for x in rows}
    need(len(r)==len(rows),"Identidade duplicada "+k)
    return r
def locked(r): need(all(r.get(k) is False for k in FLAGS),"Flags experimentais divergentes")
def dt(d): return date.fromisoformat(d)
def dec(v):
    x=Decimal(str(v))
    need(x.is_finite(),"Decimal inválido")
    return x
def same_id(a,b):
    return bool(a and b and all(k in a and k in b and a[k]==b[k] for k in STABLE))
def ids_valid(x):
    return bool(x and all(isinstance(x.get(k),str) and x[k].isdigit() and int(x[k])>0 for k in ("id_registro_fundo","id_registro_classe")))
def between(day,base,end): return base<=day<=end

def inspect_series(series,rates):
    valid={}; invalid={}
    for d,values in series.items():
        if len(values)!=1: invalid[d]="duplicada"
        elif values[0] is None or not values[0].is_finite() or values[0]<=0: invalid[d]="invalida"
        else: valid[d]=values[0]
    jumps=[]
    days=sorted(rates)
    for a,b in zip(days,days[1:]):
        if a not in valid or b not in valid: continue
        with localcontext() as ctx:
            ctx.prec=40
            value=(valid[b]/valid[a]-1)*100
        if abs(value)>=LIMIT:
            jumps.append({"base":str(a),"fim":str(b),"cota_base":str(valid[a]),"cota_fim":str(valid[b]),"retorno_pct":str(value)})
    return valid,invalid,jumps

def window(expected,ref,valid,invalid,rates,calc_fn):
    """Validação do período por mesmas fórmulas já usadas no motor V933.5."""
    calc=calc_fn(valid,rates,ref,expected["periodo"])
    orig=expected["valor"]
    result={"status_origem":orig["status"],"base":orig.get("base"),"fim":str(ref),"recalculado":calc,"motivos":[]}
    reasons=result["motivos"]
    if orig["status"]!="calculado_preliminar":
        # Não promover períodos com dados ausentes. Apenas uma ausência de
        # histórico reproduzível, com todos os campos financeiros nulos, é aceita.
        if (orig["status"]=="historico_insuficiente" and calc["status"]=="historico_insuficiente"
            and all(orig.get(k) is None for k in ("retorno_pct","cdi_pct","percentual_cdi"))):
            result["estado"]="ausencia_preservada"
        else:
            reasons.append("ausencia_nao_reproduzida");result["estado"]="bloqueado"
        return result
    base=dt(orig["base"])
    if not base<ref or orig.get("fim")!=str(ref): reasons.append("intervalo_origem_invalido")
    if base not in rates or ref not in rates: reasons.append("extremo_ausente_calendario")
    missing=sorted(str(d) for d in rates if base<=d<=ref and d not in valid)
    extras=sorted(str(d) for d in set(valid)|set(invalid) if base<=d<=ref and d not in rates)
    conflicts={str(d):v for d,v in invalid.items() if base<=d<=ref}
    if missing: reasons.append("lacuna_serie")
    if extras: reasons.append("data_extra_serie")
    if conflicts: reasons.append("cota_duplicada_ou_invalida")
    result.update({"dias_sem_cota":missing,"datas_extras":extras,"cotas_conflitantes":conflicts})
    if calc["status"]!="calculado_preliminar" or any(calc.get(k)!=orig.get(k) for k in ("base","fim","dias_cdi")):
        reasons.append("intervalo_ou_calculo_divergente")
    elif any(abs(dec(calc[k])-dec(orig[k]))>TOL for k in ("retorno_pct","cdi_pct","percentual_cdi")):
        reasons.append("rentabilidade_ou_cdi_divergente")
    result["estado"]="bloqueado" if reasons else "reproduzido_integral"
    return result

def scope_events(events,periods):
    # Conservador: a data que é extremo do intervalo também exige evidência.
    out=[]
    for e in events:
        a,b=dt(e["base"]),dt(e["fim"])
        affected=[k for k,(lo,hi) in periods.items() if lo<=b and a<=hi]
        if affected: out.append(e|{"janelas_afetadas":affected})
    return out

def anchor_evidence(raw,valid,invalid):
    rows=[]
    for a in raw["asset"]["ancoras"]:
        d=dt(a["data"]);v=valid.get(d);asset=a.get("asset");arch=a.get("cvm")
        if d in invalid: state=invalid[d]
        elif v is None: state="ausente_recoleta"
        elif asset is None or arch is None: state="incompleta_origem"
        elif v!=dec(arch): state="cvm_revisada"
        elif v==dec(asset) and a["status"]=="exata": state="exata"
        elif v!=dec(asset) and a["status"]=="divergente": state="divergente"
        else: state="status_origem_inconsistente"
        rows.append(a|{"recoleta":str(v) if v is not None else None,"resultado":state})
    return rows

def evaluate(row,old,raw,rec,series,rates,calc_fn):
    sid=row["siico"];oref=dt(row["data_rentabilidade"]);nref=dt(row["data_cota"])
    old_r=old["registro_fonte"]
    valid,invalid,jumps=inspect_series(series,rates)
    anchors=anchor_evidence(raw,valid,invalid)
    global_reasons=[]
    current=valid.get(nref);prior=valid.get(oref)
    if nref<=oref: global_reasons.append("sem_avanco_real")
    if old["data_referencia_financeira"]!=str(oref) or not old_r.get("cota_data_comum") or prior!=dec(old_r["cota_data_comum"]): global_reasons.append("cota_publicada_nao_reproduzida")
    if current!=dec(raw["cota_data_comum"]): global_reasons.append("cota_candidata_nao_reproduzida")
    # Mesma identidade econômica; mudança de IDs permitida APENAS quando
    # explicitamente revalidada no artefato cadastral, sem mudar CNPJ/subclasse.
    raw_id=raw.get("candidato");old_id=old_r.get("candidato")
    ri=rec.get("identidade_anterior");rp=rec.get("identidade_proposta")
    if not (old["siico"]==sid and old_r.get("cnpj_caixa")==raw.get("cnpj_caixa")==row["cnpj"] and old_r.get("nome_caixa")==raw.get("nome_caixa")==row["nome"]
            and rec.get("evidencia_revalidada") is True and rec.get("cnpj")==row["cnpj"]
            and rec.get("status") in ("candidato_reconciliacao_ids","revisao_financeira") and all(ids_valid(x) for x in (raw_id,old_id,ri,rp))
            and same_id(raw_id,old_id) and same_id(raw_id,ri) and same_id(raw_id,rp)
            and raw_id==ri
            and (old.get("identidade_proposta") is None or same_id(old["identidade_proposta"],rp))):
        global_reasons.append("identidade_nao_revalidada")
    if len({a["data"] for a in anchors if a["resultado"]=="exata"})<2: global_reasons.append("menos_de_duas_ancoras_exatas")
    # Documento prioritário sem conclusão inequívoca não é descartado por
    # janela de datas. O ETF tem inconsistência expressa; a ata 6530 foi lida.
    doc=row.get("documento")
    if (doc and doc.get("estado")!="revisado_sem_comprovar_salto") or ("documento_prioritario" in row["pendencias_fila"] and not doc):
        global_reasons.append("documento_prioritario_pendente")
    historical=row["historico_saltos"]
    for j in jumps:
        matches=[h for h in historical if h["base"]==j["base"] and h["fim"]==j["fim"] and dec(h["cota_cvm_base"])==dec(j["cota_base"]) and dec(h["cota_cvm_fim"])==dec(j["cota_fim"])]
        j["evidencia_complementar"]=matches[0]["resultado"] if len(matches)==1 else "nao_reconciliado"
        # Mesmo um salto confirmado externamente não tem autorização nominal
        # para entrar automaticamente no lote atual.
    periods={}
    for p in PERIODS:
        prev=window({"periodo":p,"valor":old_r["rentabilidades"][p]},oref,valid,invalid,rates,calc_fn)
        nxt=window({"periodo":p,"valor":raw["rentabilidades"][p]},nref,valid,invalid,rates,calc_fn)
        spans={}
        for label,w,ref in (("publicada",prev,oref),("candidata",nxt,nref)):
            if w["status_origem"]=="calculado_preliminar": spans[label]=(dt(w["base"]),ref)
        affected=[a for a in anchors if a["resultado"]!="exata" and any(between(dt(a["data"]),b,e) for b,e in spans.values())]
        events=scope_events(jumps,spans)
        # Confronta também os saltos da trilha histórica, mesmo que tenham
        # mudado de valor ou não apareçam no conjunto de observações válido.
        historical_in_window=scope_events(historical,spans)
        r=list(global_reasons)
        if prev["estado"]=="bloqueado":r.append("retorno_publicado_nao_reproduzido")
        if nxt["estado"]=="bloqueado":r.append("retorno_candidato_nao_reproduzido")
        if prev["estado"]=="reproduzido_integral" and nxt["estado"]!="reproduzido_integral":r.append("regressao_periodo")
        if affected:r.append("ancora_pendente_no_intervalo")
        if events or historical_in_window:r.append("salto_historico_no_intervalo_sem_autorizacao")
        state="bloqueado" if r else "ausencia_preservada" if nxt["estado"]=="ausencia_preservada" else "candidato_simulacao"
        periods[p]={"estado":state,"motivos":r,"publicada":prev,"candidata":nxt,"ancoras_no_intervalo":affected,"saltos_no_intervalo":events,"saltos_arquivados_no_intervalo":historical_in_window,"decisao":"sem_publicacao",**FLAGS}
    return {"siico":sid,"nome":row["nome"],"cnpj":row["cnpj"],"subclasse":row["subclasse"],"data_anterior":str(oref),"data_candidata":str(nref),"cotas_anteriores_e_candidatas_reproduzidas":not any(x in global_reasons for x in ("cota_publicada_nao_reproduzida","cota_candidata_nao_reproduzida")),"motivos_globais":global_reasons,"observacoes_validas":len(valid),"cotas_invalidas":{str(k):v for k,v in invalid.items()},"ancoras":anchors,"saltos":jumps,"periodos":periods,**FLAGS}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo",type=Path,default=HERE.parent)
    p.add_argument("--artefato",required=True,type=Path)
    p.add_argument("--saida",required=True,type=Path)
    p.add_argument("--siart")
    a=p.parse_args()
    lab=a.repo/"laboratorio-integracao"
    sys.path.insert(0,str(lab))
    queue=runpy.run_path(str(HERE/"monitor-defasagem-v935-6.py"))
    audit,rows,_=queue["prepare"](a.repo,a.artefato,HERE/"auditar-defasagem-v935-4.py",a.siart)
    engine=runpy.run_path(str(lab/"ciclo-seletivo-v933-5.py"))
    engine["test_calendar_2027"]()
    pub=read(lab/"publicacao-v934/atual.json")
    prior=engine["checked_pointer"](pub)
    old=idx(prior["registros"],"siico")
    with ZipFile(a.artefato) as z:
        raw=idx(json.loads(z.read("candidato.json"))["registros"],"codigo_siico")
        recdoc=json.loads(z.read("reconciliacao-cadastral-v932-9-2.json"))
    locked(recdoc)
    need(recdoc["sha256_asset"]==pub["sha256_asset"] and recdoc["data_referencia"]==audit["referencia_cvm"],"Reconciliação divergente")
    rec=idx(recdoc["registros"],"siico")
    need(old.keys()==raw.keys()==rec.keys(),"Inventário divergente")
    targets=[]
    for row in rows:
        sid=row["siico"]
        for obj in (old[sid],old[sid]["registro_fonte"],raw[sid],rec[sid]):locked(obj)
        # Coleta original usa apenas identidade estável, cota e bases; não
        # altera a linha candidata ou invoca qualquer função de publicação.
        nxt={"siico":sid,"data_referencia_financeira":row["data_cota"],"registro_fonte":raw[sid]}
        targets.append((old[sid],nxt))
    obs,rates,evidence=engine["collect"](targets) if targets else ({},{},{})
    results=[evaluate(r,old[r["siico"]],raw[r["siico"]],rec[r["siico"]],obs.get(r["siico"],{}),rates,engine["R"]["compute"]) for r in rows]
    byperiod={p:dict(Counter(r["periodos"][p]["estado"] for r in results)) for p in PERIODS}
    report={"versao":"935.7","modo":"validacao_integral_por_periodo_laboratorio",**FLAGS,"run":audit["run"],"tentativa":audit["tentativa"],"referencia_cvm":audit["referencia_cvm"],"sha256_financeiro_publicado":audit["sha256_financeiro_publicado"],"sha256_cotas":audit["sha256_cotas"],"filtro_siart":a.siart,"evidencia_fontes":evidence,"resumo":{"fundos":len(results),"periodos":byperiod,"fundos_com_candidato":sum(any(r["periodos"][p]["estado"]=="candidato_simulacao" for p in PERIODS) for r in results),"cotas_anteriores_e_candidatas_reproduzidas":sum(r["cotas_anteriores_e_candidatas_reproduzidas"] for r in results),"motivos_globais":dict(Counter(x for r in results for x in r["motivos_globais"])),"promocoes":0},"registros":results}
    a.saida.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("V935.7",json.dumps(report["resumo"],ensure_ascii=False),flush=True)
if __name__=="__main__": main()
