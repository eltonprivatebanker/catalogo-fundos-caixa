"""V938.1: prova nominal em laboratorio; nao altera a publicacao."""
from pathlib import Path
import json,copy
from decimal import Decimal,ROUND_HALF_UP
D=Decimal
p=json.loads(Path("auditoria-v938-0/relatorio.json").read_text())
assert all(p[k] is False for k in ("homologado","publicar","aplicar"))
def eligible(r):
    if r["siico"]!="6535" or r["identidade_original"]["cnpj_financeiro"]!="40209061000188" or r["identidade_original"].get("id_subclasse") is not None:return False
    if not r["cadastro_ok"] or not r["cota_anterior_ok"] or r["outras_identidades"] or r["invalidas"] or r["lacunas"] or r["extras"] or r["saltos"]:return False
    if r["bloqueios"]!=["ancora_asset"] or r["ultima"]!="2026-12-30" or r["observacoes"]!=288:return False
    if any(x["status"]!="reproduzido" for x in r["reproducao"].values()):return False
    if any(x["status"]!="calculado_preliminar" for x in r["calculos_30"].values()):return False
    expected={"2026-11-16":("1.355034","1.355034"),"2026-11-17":("1.355006","1.351681"),"2026-10-30":("1.322234","1.322234"),"2025-12-31":("1.283496","1.283496"),"2025-11-18":("1.291256","1.291256")}
    a=r["ancoras"]
    if len(a)!=5 or {x["data"] for x in a}!=set(expected):return False
    if any(D(x["asset"])!=D(expected[x["data"]][0]) or D(x["cvm_recoleta"])!=D(expected[x["data"]][1]) or not x["cvm_original_reproduzida"] for x in a):return False
    q={d:D(v) for d,v in r["serie"]}
    if len(q)!=288 or any(q.get(d)!=D(v[1]) for d,v in expected.items()):return False
    calc=(q["2026-11-17"]/q["2026-11-16"]-1)*100
    asset=(D("1.355006")/D("1.355034")-1)*100
    return calc.quantize(D(".01"),rounding=ROUND_HALF_UP)==D("-.25") and asset.quantize(D(".01"),rounding=ROUND_HALF_UP)!=D("-.25")
r=[x for x in p["registros"] if x["siico"]=="6535"]
assert len(r)==1 and eligible(r[0]),"Evidencia nominal divergente"
r=r[0]
for field,val in (("siico","0000"),("cadastro_ok",False),("lacunas",["2026-11-17"]),("saltos",[{}]),("cota_anterior_ok",False),("bloqueios",[])):
    x=copy.deepcopy(r);x[field]=val;assert not eligible(x),field
x=copy.deepcopy(r);x["identidade_original"]["cnpj_financeiro"]="00000000000000";assert not eligible(x)
x=copy.deepcopy(r);x["ancoras"][0]["cvm_recoleta"]="1.355006";assert not eligible(x)
x=copy.deepcopy(r);x["serie"]=[[d,"1.355006" if d=="2026-11-17" else v] for d,v in x["serie"]];assert not eligible(x)
x=copy.deepcopy(r);x["calculos_30"]["12m"]["status"]="historico_insuficiente";assert not eligible(x)
print("V938.1 6535: candidato nominal aprovado em teste isolado; 10 controles negativos aprovados; PUBLICACAO=False")
Path("auditoria-v938-0/prova-6535.json").write_text(json.dumps({"siico":"6535","fonte_corroboracao":"https://data.anbima.com.br/fundos/C0000576816/indicadores","retorno_exibido_pct":"-0.25","periodo":["2026-11-16","2026-11-17"],"cota_30":r["cota_30"],"calculos_30":r["calculos_30"],"controles_negativos":10,"homologado":False,"publicar":False,"aplicar":False},ensure_ascii=False,indent=2))
