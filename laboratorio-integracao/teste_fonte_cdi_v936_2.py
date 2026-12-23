from datetime import date
from decimal import Decimal
from pathlib import Path
import hashlib,json,tempfile,urllib.error,urllib.parse
from fonte_cdi_v936_2 import collect_cdi
d=date.fromisoformat
rows=[{"data":"03/11/2025","valor":"0.0500"},{"data":"04/11/2025","valor":"0.0500"},{"data":"21/12/2026","valor":"0.0501"},{"data":"22/12/2026","valor":"0.0502"}]
class Resp:
    def __init__(self,url,data,redirect=None):
        self.url=redirect or url;self.raw=json.dumps(data).encode()
    def geturl(self):return self.url
    def read(self,n):return self.raw[:n]
    def __enter__(self):return self
    def __exit__(self,*a):pass
def get(data,redirect=None):
    def opener(url,timeout):
        assert isinstance(url,str) and timeout==120
        p=urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
        assert p=={"formato":["json"],"dataInicial":["01/11/2025"],"dataFinal":["23/12/2026"]}
        return Resp(url,data,redirect)
    return opener
def call(data,redirect=None):
    return collect_cdi(d("2025-11-04"),d("2026-12-21"),opener=get(data,redirect),today=d("2026-12-23"))
with tempfile.TemporaryDirectory() as td:
    rates,meta=collect_cdi(d("2025-11-04"),d("2026-12-21"),opener=get(rows),today=d("2026-12-23"),evidence_dir=td)
    assert rates=={d("2025-11-04"):Decimal("0.0500"),d("2026-12-21"):Decimal("0.0501")}
    raw=(Path(td)/"sgs12-resposta-original.json").read_bytes()
    assert meta["sha256"]==hashlib.sha256(raw).hexdigest() and json.loads((Path(td)/"sgs12-metadados.json").read_bytes())==meta
for data,redirect in [(rows+[rows[0]],None),(rows[:-2],None),(rows+[{"data":"24/12/2026","valor":"0.05"}],None),(rows+[{"data":"20/12/2026","valor":"NaN"}],None),(rows,"https://evil.invalid/"),(rows,"https://api.bcb.gov.br/dados/serie/bcdata.sgs.11/dados"),({},None)]:
    try:call(data,redirect)
    except (ValueError,KeyError):pass
    else:raise AssertionError("Resposta inválida aceita")
def forbidden(url,timeout):raise urllib.error.HTTPError(url,403,"Forbidden",{},None)
try:collect_cdi(d("2025-11-04"),d("2026-12-21"),opener=forbidden,today=d("2026-12-23"))
except urllib.error.HTTPError as e:assert e.code==403
else:raise AssertionError("403 não bloqueou")
print("OK: janela oficial, recorte, hash bruto, série/fonte estritas, duplicidade, data final e 403 bloqueados.")
