"""Isolated proof only; no publication changes."""
import copy,hashlib,json,runpy,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
P=C["P9"];M=C["M"]
source=Path(sys.argv[1])
ptr=json.loads((ROOT/"publicacao-v934/atual.json").read_bytes())
assert ptr["sha256_payload"]=="6dcec17b77343ef1b4a5366440ae4cee9a93a28f86d98bff004442c6f3d9dc02"
public=C["checked_pointer"](ptr)
raw=json.loads((source/"previa-dinamica-v932-9-5.json").read_bytes())
hashsrc=hashlib.sha256((source/"previa-dinamica-v932-9-5.json").read_bytes()).hexdigest()
assert hashsrc==json.loads((source/"manifesto-dinamico-v932-9-5.json").read_bytes())["sha256"]
s="5490";o=next(x for x in public["registros"] if x["siico"]==s);r=next(x for x in raw["registros"] if x["siico"]==s)
n=P["candidate"](o,r,source,53245626900,1,hashsrc);assert n is not None,"reconstrucao"
assert P["anchor_variant"](n["registro_fonte"]["asset"]["ancoras"])=="janela_curta"
effective,proof=P["effective_old"](o,n,53245626900,1,hashsrc)
assert effective==o and proof and C["screen"](o,n,True) is None
obs,rates,ev=C["collect"]([(o,n)])
assert C["verify_series"](o,n,obs[s],rates) is None,"serie"
quotes={d:v[0] for d,v in obs[s].items()};d=C["iso"]("2025-11-18")
assert P["verify_pinned_anchors"](n,quotes)
bad=quotes.copy();bad.pop(d);assert not P["verify_pinned_anchors"](n,bad)
bad=quotes.copy();bad[d]*=2;assert not P["verify_pinned_anchors"](n,bad)
bad=copy.deepcopy(n);bad["registro_fonte"]["asset"]["ancoras"][-1]["asset"]="5.0";assert not P["valid"](bad)
bad=copy.deepcopy(n);bad["identidade_proposta"]["cnpj_financeiro"]="0";assert not P["valid"](bad)
print("5490: quatro periodos, cinco ancoras e cadastro revalidados; negativos bloqueados. Sem publicacao.")
