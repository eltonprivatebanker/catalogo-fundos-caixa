"""Autentica evidência preservada no Git; não reexecuta a coleta."""
from pathlib import Path
import base64,gzip,hashlib,json
root=Path(__file__).resolve().parent
e=root/'evidencia-periodos-v936-2'
m=json.loads((e/'manifesto-periodos-v936-2.json').read_bytes())
p=gzip.decompress(base64.b64decode((e/'prova-periodos-v936-2.b64').read_bytes()))
h=lambda x:hashlib.sha256(x).hexdigest()
assert h(p)==m['sha256_prova']
proof=json.loads(p)
assert proof['run']==m['run'] and proof['tentativa']==m['tentativa'] and proof['referencia_cvm']==m['referencia_cvm']
assert proof['sha256_financeiro_publicado']==m['sha256_financeiro_publicado'] and proof['filtro_siart'] is None and proof['resumo']['fundos']==31 and proof['resumo']['promocoes']==0
data=(root/'dados-periodos-v936-2.b64').read_bytes()
assert h(data)==m['sha256_b64'] and h(gzip.decompress(base64.b64decode(data)))==m['sha256_payload']
meta=json.loads((e/'sgs12-metadados.json').read_bytes())
assert h((e/'sgs12-resposta-original.json').read_bytes())==meta['sha256']==proof['evidencia_fontes']['fonte_cdi']['sha256']
assert proof['evidencia_fontes']['calendario']['observadas']==proof['evidencia_fontes']['calendario']['esperadas_ajustadas']==282
assert meta['fim_recorte']==m['referencia_cvm']
assert all(m[k] is False and proof[k] is False for k in ('homologado','publicar','aplicar'))
print('OK evidência fixada: manifesto, SGS 12 bruto, prova integral, pacote de períodos, 282 datas e flags.')
