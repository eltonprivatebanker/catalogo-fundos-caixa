import runpy
from pathlib import Path
from decimal import Decimal as D
from datetime import date as dt
m=runpy.run_path(str(Path(__file__).with_name("reconstruir-financeiro-v933-2.py")))
compute,compare,target,cadastral=(m[k] for k in ("compute","compare","target","cadastral"))
def date(s):return dt.fromisoformat(s)
a,b,c=map(date,["2026-11-30","2026-12-01","2026-12-02"])
q={a:D("100"),b:D("101"),c:D("102")}
rates={a:D(".05"),b:D(".05"),c:D(".05")}
x=compute(q,rates,c,"mes")
assert x["status"]=="calculado_preliminar"
assert D(x["retorno_pct"])==D("2")
assert D(x["cdi_pct"])==D(".100025")
assert x["dias_cdi"]==2 and x["base"]==a.isoformat()
assert compute({a:D(100),c:D(102)},rates,c,"mes")["status"]=="lacuna_na_serie"
assert compute({a:D(100),c:D(102)},rates,c,"dia")["status"]=="cota_dia_anterior_ausente"
assert compute(q,{a:D(".05"),b:D(".05")},c,"dia")["status"]=="referencia_sem_cota_ou_cdi"
assert compare(x,x)["status"]=="reproduzido"
assert compare(x,{**x,"retorno_pct":"3"})["status"]=="divergente"
assert compare(x,{**x,"base":"2026-11-29"})["status"]=="intervalo_diferente"
assert target(date("2024-02-29"),"12m",[])==date("2023-02-28")
r={"identidade_proposta":None,"registro_fonte":{"cnpj_caixa":"123","candidato":{"cnpj_financeiro":"123","tipo_fundo":"FI","id_subclasse":"S"}}}
ev={"cadastro_atual":[{"member":"registro_classe.csv","row":{"cnpj_classe":"123","situacao":"Em Funcionamento Normal","id_registro_classe":"C"}}],"subclasses_atual":[{"row":{"id_registro_classe":"C","id_subclasse":"S","situacao":"Em Funcionamento Normal"}}]}
assert cadastral(r,ev)[0]==("123","S")
r["registro_fonte"]["candidato"]["id_subclasse"]="X"
assert cadastral(r,ev)[0] is None
r["registro_fonte"]["candidato"]["id_subclasse"]=None
assert cadastral(r,ev)[0] is None
print("V933.2: testes unitarios OK")
