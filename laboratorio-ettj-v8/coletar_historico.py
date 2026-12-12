#!/usr/bin/env python3
"""Coleta V8 para teste privado autorizado do histórico ETTJ. Não publica dados.
Não contorna limites de acesso, não publica no GitHub e não é agendado.
Formato de chamada baseado no formulário público, ainda não testado em rede nesta implantação.
"""
import argparse, time, http.cookiejar, html, csv, datetime as dt, hashlib, io, json, math, os, pathlib, re, tempfile, unicodedata, urllib.request, urllib.parse, urllib.error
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

DATES = ("2026-12-11","2026-12-10","2026-12-09","2026-12-08","2026-12-07")
BASE = "https://www.anbima.com.br/informacoes/est-termo/"
def read_response(opener, request):
    with opener.open(request, timeout=18) as response:
        if urllib.parse.urlparse(response.geturl()).hostname != "www.anbima.com.br":
            raise ValueError("Redirecionamento externo")
        raw=response.read(2_000_001)
        if len(raw)>2_000_000: raise ValueError("Resposta excedeu limite")
        return raw, response.headers.get_content_type()
def hidden_field(raw):
    try: text=raw.decode("utf-8")
    except UnicodeDecodeError: text=raw.decode("cp1252")
    for tag in re.findall(r"<input\b[^>]*>",text,re.I):
        attrs={k.lower():html.unescape(a or b or c) for k,a,b,c in re.findall(r'([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))',tag)}
        if attrs.get("name","").lower()=="dt_ref_ver":
            val=attrs.get("value","")
            if re.fullmatch(r"\d{8}",val):return val
    return None
def coverage(item):
    rows=item["ettj"]
    triples=[r for r in rows if all(r[k] is not None for k in FIELDS)]
    if len(rows)<19 or len(triples)<10 or not {126,252,504,1260}.issubset({r["vertice_du"] for r in triples}):
        raise ValueError("Cobertura mínima não atendida")
    if any(b["vertice_du"]-a["vertice_du"]!=126 for a,b in zip(rows,rows[1:])) or rows[0]["vertice_du"]!=126:
        raise ValueError("Grade de vértices não contígua")
    return len(rows),len(triples)

def local_main():
    p=argparse.ArgumentParser(description="ETTJ V8: coleta privada autorizada, até cinco datas públicas")
    p.add_argument("--autorizado",action="store_true")
    p.add_argument("--data",action="append",help="AAAA-MM-DD; repita para até cinco datas dentro da janela pública")
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    if os.environ.get("GITHUB_ACTIONS")=="true":
        p.error("Exportação privada bloqueada no GitHub Actions")
    if not args.autorizado:
        p.error("Confirme que acesso, armazenamento e uso privado são permitidos com --autorizado")
    requested=args.data or list(DATES)
    if not 1<=len(requested)<=5 or len(set(requested))!=len(requested):
        p.error("Informe de uma a cinco datas distintas")
    today=dt.datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    for d in requested:
        day=dt.date.fromisoformat(d)
        if day.isoformat()!=d or not 0<=(today-day).days<=10 or day.weekday()>4:
            p.error("Somente datas úteis recentes, dentro da janela pública")
    folder=pathlib.Path.home()/".ettj-privado"
    folder.mkdir(mode=0o700,exist_ok=True)
    folder=folder.resolve()
    home=pathlib.Path.home().resolve()
    if not folder.is_relative_to(home) or folder==home or any((d/".git").exists() for d in [folder,*folder.parents]):
        p.error("Pasta privada inválida ou dentro de repositório")
    target=folder/"historico-publico.json"
    lock=folder/".publico.lock"
    fd=os.open(lock,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    try:
        os.close(fd)
        opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        headers={"User-Agent":"ETTJ-Laboratorio-Local/1.0","Accept":"text/html, text/csv","Referer":BASE}
        raw,_=read_response(opener,urllib.request.Request(BASE,headers=headers))
        hidden=hidden_field(raw)
        incoming=[]
        for date in requested:
            data=dict(escolha="2",Idioma="PT",saida="csv",Dt_Ref=dt.date.fromisoformat(date).strftime("%d/%m/%Y"))
            if hidden: data["Dt_Ref_Ver"]=hidden
            req=urllib.request.Request(URL,data=urllib.parse.urlencode(data).encode(),headers={**headers,"Content-Type":"application/x-www-form-urlencoded","Accept":"text/csv"})
            raw,_=read_response(opener,req)
            item=parse_csv(raw,date)
            n,t=coverage(item)
            item["imported_at"]=dt.datetime.now(dt.timezone.utc).isoformat()
            incoming.append(item)
            print(date,":",n,"vértices validados",flush=True)
            time.sleep(1.5)
        previous=json.loads(target.read_text(encoding="utf-8")) if target.exists() else []
        if not isinstance(previous,list) or len({x["data_referencia"] for x in previous})!=len(previous):
            raise ValueError("Histórico local inválido")
        m={x["data_referencia"]:x for x in previous}
        for item in incoming:
            d=item["data_referencia"]
            if d in m and m[d]["ettj"]!=item["ettj"]:
                raise ValueError("Retificação ou conflito em "+d+"; arquivo anterior preservado")
            if d not in m:m[d]=item
        # A single atomic save after validating the entire requested batch.
        fd,tmp=tempfile.mkstemp(prefix=".ettj-",dir=folder)
        try:
            with os.fdopen(fd,"w",encoding="utf-8") as out:
                json.dump([m[d] for d in sorted(m)],out,ensure_ascii=False,indent=2,allow_nan=False)
            os.replace(tmp,target)
        finally:
            if os.path.exists(tmp):os.unlink(tmp)
        print("Histórico privado validado:",target)
    finally:
        lock.unlink(missing_ok=True)
if __name__=="__main__":
    try:local_main()
    except (ValueError,OSError,urllib.error.URLError) as e:
        raise SystemExit("Coleta não concluída; base anterior preservada. "+str(e))
