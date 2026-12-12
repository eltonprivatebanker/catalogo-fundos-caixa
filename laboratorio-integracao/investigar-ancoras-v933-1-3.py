"""V933.1.3: investigar datas vizinhas e continuidade de identidade. Não altera cotas."""
import json, sys, runpy
from pathlib import Path
from datetime import date, timedelta
from collections import defaultdict, Counter
from decimal import Decimal
cvm=runpy.run_path(str(Path(__file__).with_name("conferir-cvm-v933-1-2.py")))
download,rows,digits,value,decimal,BASE=(cvm[k] for k in ("download","rows","digits","value","decimal","BASE"))
def investigar(report):
    assert report["versao"]=="933.1.2.1" and all(report[k] is False for k in ("homologado","publicar","aplicar"))
    targets=[(r,a) for r in report["registros"] for a in r["ancoras"]]
    wanted=defaultdict(set)
    for r,a in targets:
        d=date.fromisoformat(a["data"])
        for i in range(-7,8):
            day=(d+timedelta(days=i)).isoformat()
            wanted[day[:7].replace("-","")].add((r["cnpj"],day))
    observed=defaultdict(list);sources=[]
    for month,pairs in sorted(wanted.items()):
        z,m=download(BASE+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip");sources.append(m)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"):continue
                for row in rows(z,member):
                    c=digits(value(row,"cnpj_fundo_classe","cnpj_fundo"));d=value(row,"dt_comptc")
                    if (c,d) in pairs:
                        observed[c].append({"data":d,"subclasse":value(row,"id_subclasse"),"cota":value(row,"vl_quota")})
    out=[]
    for r,a in targets:
        d=date.fromisoformat(a["data"]);asset=decimal(a["asset"]);sub=a["id_subclasse_esperada"]
        window=[y for y in observed[r["cnpj"]] if abs((date.fromisoformat(y["data"])-d).days)<=7]
        current=[y for y in window if y["data"]==a["data"] and y["subclasse"]==sub]
        matches=[y for y in window if asset is not None and decimal(y["cota"])==asset]
        same_day_other=[y for y in matches if y["data"]==a["data"] and y["subclasse"]!=sub]
        neighboring=[y for y in matches if y["data"]!=a["data"] and y["subclasse"]==sub]
        status="pendente_fonte_asset"
        if len(current)!=1:status="cvm_sem_linha_unica"
        elif decimal(current[0]["cota"])==asset:status="convergencia_mesma_identidade_data"
        elif same_day_other:status="asset_coincide_outra_subclasse"
        elif neighboring:status="coincidencia_outra_data_nao_comprova_deslocamento"
        out.append({"siico":r["siico"],"cnpj":r["cnpj"],"data":a["data"],"subclasse":sub,"asset":a["asset"],"cvm":current[0]["cota"] if len(current)==1 else None,"status":status,"coincidencias_exatas":matches,"janela_cvm":window,"homologado":False,"publicar":False,"aplicar":False})
    return {"versao":"933.1.3","origem":report["origem"],"fontes":sources,"resumo":{"total_ancoras":len(out),"produtos":len({r["siico"] for r in out}),"status":dict(Counter(r["status"] for r in out))},"registros":out,"homologado":False,"publicar":False,"aplicar":False}
if __name__=="__main__":
    print(json.dumps(investigar(json.loads(Path(sys.argv[1]).read_text())),ensure_ascii=False,indent=2))
