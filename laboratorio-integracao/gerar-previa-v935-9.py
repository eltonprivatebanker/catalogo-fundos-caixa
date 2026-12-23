"""Gera uma prévia HTML autônoma e imutável; apenas em laboratório."""
import argparse,base64,gzip,hashlib,json
from pathlib import Path
from zipfile import ZipFile
HERE=Path(__file__).resolve().parent
ZIP="d666aa0392e19421c1dca16ecd5be5c796f0080098dc0ab59bbbbbbef48bca5a"
JSON="4d77d4b241ecad46d3b636f9e608ec2a9abddf1ec0de8e9186e2510566941d57"
def digest(b):return hashlib.sha256(b).hexdigest()
def main():
    p=argparse.ArgumentParser();p.add_argument("--artefato",type=Path,default=HERE/"evidencia-simulacao-v935-8.zip");p.add_argument("--modelo",type=Path,default=HERE/"modelo-periodos-v935-8.mjs");p.add_argument("--saida",type=Path,required=True);a=p.parse_args()
    if digest(a.artefato.read_bytes())!=ZIP:raise ValueError("ZIP V935.8 divergente")
    with ZipFile(a.artefato) as z:
        if sorted(z.namelist())!=["simulacao-v935-8.json","testes-modelo.txt"]:raise ValueError("Artefato divergente")
        raw=z.read("simulacao-v935-8.json")
    if digest(raw)!=JSON:raise ValueError("Payload V935.8 divergente")
    data=json.loads(raw)
    if data["modo"]!="simulacao_por_periodo_nao_consumir" or not all(data[k] is False for k in ("homologado","publicar","aplicar")):raise ValueError("Payload não experimental")
    model=a.modelo.read_text().replace("export function buildPeriodView","function buildPeriodView").replace("export {decimalCompare};","")
    html=(HERE/"previa-periodos-v935-9.template.html").read_text().replace("/*__STYLE__*/",(HERE/"previa-periodos-v935-9.css").read_text()).replace("/*__MODEL__*/",model).replace("/*__APP__*/",(HERE/"previa-periodos-v935-9.js").read_text()).replace("__DATA__",base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0)).decode())
    a.saida.write_text(html,encoding="utf-8")
    print(f"{a.saida.name}: {digest(a.saida.read_bytes())}")
if __name__=="__main__":main()
