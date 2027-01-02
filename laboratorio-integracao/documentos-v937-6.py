"""Read-only CVM metadata scan for outstanding documentary cases."""
import csv,io,json,hashlib,re,urllib.request
from pathlib import Path
CN={"15154236000150":"5842","65795043000156":"7990","65795384000121":"7991","65794476000197":"7992"}
url="https://dados.cvm.gov.br/dados/FI/DOC/EVENTUAL/DADOS/eventual_fi_2026.csv"
with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Radar-Fundos-auditoria/937.6"}),timeout=120) as res:
    assert res.geturl().startswith("https://dados.cvm.gov.br/dados/FI/")
    b=res.read(100*1024*1024+1);modified=res.headers.get("Last-Modified")
assert 0<len(b)<=100*1024*1024
reader=csv.DictReader(io.StringIO(b.decode("latin-1")),delimiter=";")
fields={k.strip().lower() for k in reader.fieldnames or []}&{"cnpj_fundo","cnpj_classe","cnpj_fundo_classe"};assert fields
out={v:[] for v in CN.values()}
n=0
for row in reader:
    n+=1;row={k.strip().lower():v for k,v in row.items() if k}
    ids={CN[c] for k in fields if (c:=re.sub(r"\D","",row.get(k) or "")) in CN}
    for s in ids:out[s].append(row)
assert n>0
result={"fonte":url,"sha256":hashlib.sha256(b).hexdigest(),"last_modified":modified,"total":n,"registros":out,"homologado":False,"publicar":False,"aplicar":False}
Path("/tmp/documentos-v937-6.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
for s,rs in out.items():
    print(s,len(rs),"documentos")
    for r in rs:
        if r.get("tp_doc") in ("FATO RELEV","COMUNICADO","COMUNICADO COTISTAS") or (r.get("dt_receb") or "")>="2026-12-01":
            print(s,{k:r.get(k) for k in ("tp_doc","dt_comptc","dt_receb","nm_arq","link_arq")})
