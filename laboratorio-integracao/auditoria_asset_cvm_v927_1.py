"""V927.1 - Auditoria de evidências Asset/CVM anteriores à interrupção relatada.
Não modifica o catálogo, não homologa vínculos e não publica retornos.
"""
import argparse, json, hashlib
from collections import Counter, defaultdict
from datetime import datetime, date, timezone
from decimal import Decimal
from pathlib import Path
from zoneinfo import ZoneInfo
from coletor_cvm_v926 import ROOT, LAB, URL, candidates, download_month, digits, num, code
from historico_cvm_v926_1 import month_keys, load_cdi, returns

# Janela informada pelo operador, não confirmação oficial de indisponibilidade.
CORTE = "2026-11-25"
CAMPOS = ("atual", "dia_anterior", "mes_anterior", "ano_anterior", "12m_anterior")

def anchors(m):
    out = {}
    for k in CAMPOS:
        d = str(m.get("dt_cota_"+k) or "")[:10]
        q = num(m.get("vr_cota_"+k))
        try:
            date.fromisoformat(d)
        except ValueError:
            continue
        if d >= CORTE or q is None or q <= 0:
            continue
        if d in out and out[d] != q:
            raise ValueError("Âncoras Asset conflitantes para o mesmo dia")
        out[d] = q
    return out

def evaluate_asset(m, series, shared, today, rates):
    a = anchors(m)
    evidence = []
    for d,q in sorted(a.items()):
        values = series.get(d,set())
        exact = sorted(sub for sub,v in values if v == q)
        evidence.append({"data":d,"cota_asset":str(q),"cvm":[{"subclasse":sub,"cota":str(v) if v is not None else None} for sub,v in sorted(values,key=lambda x:(x[0],str(x[1])))],"subclasses_exatas":exact})
    result = {"ancoras":evidence,"cota_asset":str(num(m.get("vr_cota_atual"))) if num(m.get("vr_cota_atual")) is not None else None,
              "data_asset":str(m.get("dt_cota_atual") or "")[:10],"status":"evidencia_insuficiente"}
    # Nunca vincula CNPJ compartilhado. A presença de uma subclasse também exige
    # comprovação cadastral independente; números iguais não demonstram identidade.
    if shared:
        result["status"]="cnpj_compartilhado_revisar"
        return result
    if not series:
        result["status"]="sem_informe_fi"
        return result
    if any(len(v)!=1 or next(iter(v))[0] for v in series.values()):
        result["status"]="classe_subclasse_revisar"
        return result
    matches=[e for e in evidence if e["subclasses_exatas"]==[""]]
    result["ancoras_exatas"]=len(matches)
    # Duas âncoras independentes em datas distintas, todas as comparações disponíveis
    # concordantes, e cota com alteração real (evita duas cotas constantes triviais).
    if len(matches)<2 or len({e["cota_asset"] for e in matches})<2:
        return result
    if any(e["cvm"] and e["subclasses_exatas"]!=[""] for e in evidence):
        result["status"]="divergencia_historica_revisar"
        return result
    points=[]
    for d,v in sorted(series.items()):
        _,q=next(iter(v))
        if d<=today and q is not None and q>0:
            points.append({"data":d,"cota":str(q)})
    if not points or points[-1]["data"]<max(a):
        return result
    result.update({"status":"candidato_duas_ancoras_exatas","ultima_cota":points[-1],
                   "rentabilidades":returns(points,rates),"fonte":URL.format(points[-1]["data"][:7].replace("-",""))})
    return result

def test():
    m={"dt_cota_atual":"2026-11-17","vr_cota_atual":1.1,"dt_cota_dia_anterior":"2026-11-16","vr_cota_dia_anterior":1}
    s={"2026-11-17":{("",Decimal("1.1"))},"2026-11-16":{("",Decimal("1"))}}
    rates={date.fromisoformat(d):Decimal("0.05") for d in s}
    assert evaluate_asset(m,s,False,"2026-12-08",rates)["status"]=="candidato_duas_ancoras_exatas"
    assert evaluate_asset(m,s,True,"2026-12-08",rates)["status"]=="cnpj_compartilhado_revisar"
    s["2026-11-17"]={("SUB",Decimal("1.1"))}
    assert evaluate_asset(m,s,False,"2026-12-08",rates)["status"]=="classe_subclasse_revisar"
    assert not anchors({"dt_cota_atual":"2026-11-26","vr_cota_atual":1})
    print("Autotestes V927.1 OK")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        test();return
    accepted=candidates()  # verifica hashes das três bases congeladas
    asset=json.loads((ROOT/"fundos.json").read_text(encoding="utf-8-sig"))
    visible=[m for m in asset if m.get("ic_flag_exibir_portfolio") not in (False,0)]
    counts=Counter(digits(m.get("nu_cnpj")) for m in asset)
    pending=[m for m in visible if digits(m.get("nu_cnpj")) not in accepted]
    if len({code(m.get("co_siico00") or m.get("co_siico")) for m in visible})!=len(visible):
        raise ValueError("Código Asset duplicado")
    today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    ids={digits(m.get("nu_cnpj")) for m in pending if len(digits(m.get("nu_cnpj")))==14}
    months=sorted(set(month_keys(today))|{d[:7].replace("-","") for m in pending for d in anchors(m)})
    start=date(int(months[0][:4]),int(months[0][4:]),1)
    rates=load_cdi(start,today)
    series=defaultdict(lambda:defaultdict(set))
    for month in months:
        print("Coletando",month,flush=True)
        for c,dates in download_month(month,ids).items():
            for d,values in dates.items():
                series[c][d].update(values)
    records=[]
    for m in pending:
        c=digits(m.get("nu_cnpj"))
        records.append({"codigo":code(m.get("co_siico00") or m.get("co_siico")),"cnpj":c,"nome":m["no_fundo"],
                        "benchmark_asset":m.get("no_benchmark"),"data_inicio":m.get("dt_inicial"),
                        **evaluate_asset(m,series[c],counts[c]>1,today.isoformat(),rates)})
    summary=dict(Counter(x["status"] for x in records))
    payload={"versao":"927.1","homologado":False,"publicar":False,"aplicar":False,
             "gerado_em":datetime.now(timezone.utc).isoformat(),"janela_relatada_operador":["2026-11-25","2026-11-26"],
             "sha256_asset":hashlib.sha256((ROOT/"fundos.json").read_bytes()).hexdigest(),
             "total_catalogo":len(visible),"total_validado_anterior":len(accepted),"total_pendente":len(records),
             "meses":months,"resumo":summary,"registros":records}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    tmp.replace(args.output)
    print(json.dumps(summary,ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
