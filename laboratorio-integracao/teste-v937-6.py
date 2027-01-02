import copy,hashlib,json,runpy,sys
from pathlib import Path
from decimal import Decimal
R=Path(__file__).resolve().parent
C=runpy.run_path(str(R/"ciclo-seletivo-v933-5.py"));REV=C["REV"];P10=C["P10"]
source=Path(sys.argv[1]);ptr=json.loads((R/"publicacao-v934/atual.json").read_bytes())
assert ptr["sha256_payload"]=="232c2e1a70ac26dcdaa09937a9bd379b2f9d0c9945b5b2603b59d70e48267f29"
pub=C["checked_pointer"](ptr);raw=json.loads((source/"previa-dinamica-v932-9-5.json").read_bytes())
h=hashlib.sha256((source/"previa-dinamica-v932-9-5.json").read_bytes()).hexdigest()
assert h==json.loads((source/"manifesto-dinamico-v932-9-5.json").read_bytes())["sha256"]
oi={r["siico"]:r for r in pub["registros"]};ni={r["siico"]:r for r in raw["registros"]}
pairs=[];originals={}
for s in REV["ROWS"]:
    o=oi[s];n=ni[s];originals[s]=copy.deepcopy(o)
    if s=="7877":
        n=P10["candidate"](o,n,source,53247283656,1,h);assert n is not None,"candidato 7877"
        o,p=P10["effective_old"](o,n,53247283656,1,h);assert o is not None and p
    e,proof=REV["effective_old"](o,n,53247283656,1,h)
    assert e is not None and proof and C["screen"](e,n,True) is None,s
    assert o==originals[s] and o!=e
    bad=copy.deepcopy(o);bad["registro_fonte"]["rentabilidades"]["dia"]["retorno_pct"]="0"
    assert REV["effective_old"](bad,n,53247283656,1,h)==(None,None)
    bad=copy.deepcopy(n);bad["identidade_proposta"]["cnpj_financeiro"]="0"
    assert REV["effective_old"](o,bad,53247283656,1,h)==(None,None)
    pairs.append((e,n))
obs,rates,ev=C["collect"](pairs)
for e,n in pairs:
    s=e["siico"];why=C["verify_series"](e,n,obs[s],rates);assert why is None,(s,why)
    q={d:v[0] for d,v in obs[s].items()}
    assert REV["verify_evidence"](e,n,q)
    bad=q.copy();bad[C["iso"](e["data_referencia_financeira"])]+=Decimal("0.000000000001")
    assert not REV["verify_evidence"](e,n,bad)
    assert C["verify_series"](originals[s],n,obs[s],rates)=="cota_anterior_ou_nova_divergente"
    print(s,"revisao nominal comprovada, periodos + CDI e negativos OK",flush=True)
print("V937.6 2/2 aprovados; fontes e publicacao preservadas",flush=True)
