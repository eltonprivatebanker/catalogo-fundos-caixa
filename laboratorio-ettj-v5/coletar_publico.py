#!/usr/bin/env python3
"""Coletor experimental do CSV público ANBIMA, somente para uso local autorizado.
Não contorna limites de acesso, não publica no GitHub e não é agendado.
Formato de chamada baseado no formulário público, ainda não testado em rede nesta implantação.
"""
import argparse, csv, datetime as dt, hashlib, io, json, math, os, pathlib, re, tempfile, unicodedata, urllib.request, urllib.parse, urllib.error
from zoneinfo import ZoneInfo
URL = "https://www.anbima.com.br/informacoes/est-termo/CZ-down.asp"
SOURCE = "https://www.anbima.com.br/informacoes/est-termo/"
FIELDS = ("taxa_ipca", "taxa_prefixadas", "taxa_implicita")
def norm(s):
    return " ".join("".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c)).lower().split())
def rate(s):
    s = s.strip()
    if not s or s == "—":
        return None
    if not re.fullmatch(r"[+-]?\d+(?:[,.]\d+)?", s):
        raise ValueError("Taxa não reconhecida")
    v = float(s.replace(",", "."))
    if not math.isfinite(v) or not -100 < v <= 1000:
        raise ValueError("Taxa inválida")
    return v
def parse_csv(raw, requested):
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp1252")
    lines = list(csv.reader(io.StringIO(text), delimiter=";"))
    dates = set()
    index = None
    for i, line in enumerate(lines):
        if not line:
            continue
        if re.fullmatch(r"\d{2}/\d{2}/\d{4}", line[0].strip()):
            dates.add(dt.datetime.strptime(line[0].strip(), "%d/%m/%Y").date().isoformat())
        h = [norm(v) for v in line]
        if len(h) == 4 and h[0] in ("vertices","vertice") and h[1] == "ettj ipca" and h[2] in ("ettj pre","ettj pref") and h[3] == "inflacao implicita":
            index = i+1
            break
    if index is None or dates != {requested}:
        raise ValueError("Tabela principal ou data solicitada não confirmada")
    rows = []
    seen = set()
    for line in lines[index:]:
        if not line or not any(v.strip() for v in line):
            if rows:
                break
            continue
        if not re.fullmatch(r"\d+(?:\.\d{3})*", line[0].strip()):
            break
        if len(line) != 4:
            raise ValueError("Colunas incompletas")
        du = int(line[0].replace(".", ""))
        if du in seen or not 1 <= du <= 30000:
            raise ValueError("Vértice inválido ou duplicado")
        seen.add(du)
        r,n,i = map(rate,line[1:])
        if all(v is None for v in (r,n,i)):
            raise ValueError("Vértice sem taxas")
        if None not in (r,n,i) and abs(((1+n/100)/(1+r/100)-1)*100-i) > .02:
            raise ValueError("Divergência Fisher")
        rows.append(dict(vertice_du=du,taxa_ipca=r,taxa_prefixadas=n,taxa_implicita=i))
    if len(rows) < 2 or not any(r["taxa_implicita"] is not None for r in rows):
        raise ValueError("Tabela insuficiente")
    return dict(data_referencia=requested,source="anbima-public",source_url=SOURCE,sha256_original=hashlib.sha256(raw).hexdigest(),ettj=sorted(rows,key=lambda r:r["vertice_du"]))
def save(path,item):
    path=pathlib.Path(path)
    prior=json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    if not isinstance(prior,list) or any(not isinstance(x,dict) or "data_referencia" not in x or "ettj" not in x for x in prior):
        raise ValueError("Histórico existente inválido")
    by_date={x["data_referencia"]:x for x in prior}
    if len(by_date)!=len(prior):
        raise ValueError("Datas duplicadas no histórico existente")
    d=item["data_referencia"]
    if d in by_date:
        if by_date[d]["ettj"]!=item["ettj"]:
            raise ValueError("Retificação ou conflito; nenhuma alteração gravada")
        return False
    by_date[d]=item
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix=".ettj-",dir=path.parent)
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as out:
            json.dump([by_date[d] for d in sorted(by_date)],out,ensure_ascii=False,indent=2,allow_nan=False)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)
    return True
def self_test():
    raw=("11/12/2026;Beta 1;Beta 2\nPREFIXADOS;0;0\nVertices;ETTJ IPCA;ETTJ PREF;Inflação Implícita\n126;3,8245;13,6065;9,4216\n2.520;7,4026;;\n").encode("cp1252")
    x=parse_csv(raw,"2026-12-11")
    assert x["ettj"][1]["taxa_prefixadas"] is None
    try:
        parse_csv(raw,"2026-12-10")
    except ValueError: pass
    else: raise AssertionError("Data incorreta aceita")
    with tempfile.TemporaryDirectory() as d:
        path=pathlib.Path(d)/"history.json"
        assert save(path,x)
        assert not save(path,x)
        before=path.read_bytes()
        try: save(path,{**x,"ettj":x["ettj"][:1]})
        except ValueError: pass
        else: raise AssertionError("Conflito aceito")
        assert before==path.read_bytes()
    print("Testes OK")
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--autorizado",action="store_true",help="Confirma que o acesso e o uso local são permitidos")
    p.add_argument("--data",help="Data publicada dentro da janela pública de cinco dias úteis (AAAA-MM-DD)")
    p.add_argument("--saida",default="ettj-publico-local.json")
    p.add_argument("--arquivo",help="Valida um CSV oficial já baixado, sem rede")
    p.add_argument("--self-test",action="store_true")
    a=p.parse_args()
    if a.self_test: self_test(); return
    if not a.autorizado or not a.data: p.error("Informe --autorizado e --data")
    day=dt.date.fromisoformat(a.data)
    if a.arquivo:
        raw=pathlib.Path(a.arquivo).read_bytes()
    else:
        today=dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date()
        if day>today or (today-day).days>10 or day.weekday()>4:
            p.error("Use somente datas recentes dentro da janela pública informada pela ANBIMA")
        data=urllib.parse.urlencode(dict(escolha=2,Idioma="PT",saida="csv",Dt_Ref=day.strftime("%d/%m/%Y"))).encode()
        req=urllib.request.Request(URL,data=data,headers={"Accept":"text/csv","User-Agent":"ETTJ-Laboratorio-Local/1.0","Referer":SOURCE})
        with urllib.request.urlopen(req,timeout=30) as response:
            raw=response.read(2_000_001)
        if len(raw)>2_000_000: raise ValueError("Resposta acima do limite")
    item=parse_csv(raw,a.data)
    changed=save(a.saida,item)
    print("Referência",a.data,"vértices",len(item["ettj"]),"incluída" if changed else "já existente")
if __name__=="__main__":
    try: main()
    except (ValueError,OSError,urllib.error.URLError) as e: raise SystemExit("Coleta interrompida; base anterior preservada. "+str(e))
