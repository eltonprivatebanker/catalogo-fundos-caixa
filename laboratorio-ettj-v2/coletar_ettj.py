#!/usr/bin/env python3
"""Coletor local autorizado da ETTJ ANBIMA. Não publica nem envia dados ao GitHub.
Credenciais via ambiente ANBIMA_CLIENT_ID e ANBIMA_CLIENT_SECRET.
Uso: python coletar_ettj.py --autorizado --saida ettj-local.json [--data AAAA-MM-DD]
Execute em ambiente privado, respeitando contrato e limites de acesso.
"""
import argparse, base64, datetime as dt, json, math, os, pathlib, tempfile, urllib.request, urllib.parse, urllib.error

HOST = "https://api.anbima.com.br"
FIELDS = ("taxa_prefixadas", "taxa_ipca", "taxa_implicita")
def request(url, headers, body=None):
    req = urllib.request.Request(url, headers=headers, data=body)
    with urllib.request.urlopen(req, timeout=40) as response:
        return json.loads(response.read())

def validate(payload, requested=None):
    if isinstance(payload, dict) and "ettj" in payload:
        payload = [payload]
    if not isinstance(payload, list) or len(payload) != 1:
        raise ValueError("Formato de resposta não reconhecido; nada foi gravado")
    d = payload[0]
    date = d["data_referencia"]
    if dt.date.fromisoformat(date).isoformat() != date or (requested and date != requested):
        raise ValueError("Data divergente")
    if dt.date.fromisoformat(date) > dt.date.today():
        raise ValueError("Referência futura")
    rows = []
    seen = set()
    for raw in d["ettj"]:
        du = raw["vertice_du"]
        if isinstance(du, bool) or not isinstance(du, int) or not 1 <= du <= 30000 or du in seen:
            raise ValueError("Vértice inválido ou repetido")
        seen.add(du)
        row = {"vertice_du": du}
        for f in FIELDS:
            val = raw[f]
            if val is None:
                row[f] = None
            else:
                if isinstance(val, bool) or not isinstance(val, (int, float)) or not math.isfinite(val) or not -100 < val <= 1000:
                    raise ValueError("Taxa inválida")
                row[f] = val
        n, r, i = (row[f] for f in FIELDS)
        if n is None and r is None and i is None:
            raise ValueError("Vértice sem taxa")
        if None not in (n,r,i) and abs(((1+n/100)/(1+r/100)-1)*100-i) > .02:
            raise ValueError("Implícita divergente")
        rows.append(row)
    if len(rows) < 2 or not any(p["taxa_implicita"] is not None for p in rows):
        raise ValueError("Curva incompleta")
    return {"data_referencia": date, "ettj": sorted(rows, key=lambda p:p["vertice_du"])}

def save(path, item):
    path = pathlib.Path(path)
    previous = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    if not isinstance(previous, list):
        raise ValueError("Histórico anterior não reconhecido")
    history = {}
    for prior in previous:
        valid = validate(prior)
        if valid["data_referencia"] in history:
            raise ValueError("Histórico anterior tem datas duplicadas")
        history[valid["data_referencia"]] = valid
    date = item["data_referencia"]
    if date in history and history[date] != item:
        raise ValueError("Retificação detectada; preserve o histórico e revise antes de substituir")
    history[date] = item
    output = [history[d] for d in sorted(history)]
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".ettj-", text=True)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(output, handle, ensure_ascii=False, indent=2, allow_nan=False)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--autorizado", action="store_true", help="Confirma acesso e uso permitidos pela ANBIMA")
    p.add_argument("--saida", default="ettj-local.json")
    p.add_argument("--data")
    p.add_argument("--self-test", action="store_true")
    args = p.parse_args()
    if args.self_test:
        good = {"data_referencia":"2020-01-02","ettj":[{"vertice_du":252,"taxa_prefixadas":14,"taxa_ipca":7,"taxa_implicita":6.5421},{"vertice_du":504,"taxa_prefixadas":None,"taxa_ipca":7,"taxa_implicita":None}]}
        item = validate(good)
        assert len(item["ettj"]) == 2
        with tempfile.TemporaryDirectory() as d:
            file = pathlib.Path(d)/"local.json"
            save(file,item)
            save(file,item)
            assert len(json.loads(file.read_text())) == 1
        print("Testes locais OK")
        return
    if not args.autorizado:
        p.error("Confirme autorização e condições contratuais com --autorizado")
    cid = os.environ.get("ANBIMA_CLIENT_ID")
    secret = os.environ.get("ANBIMA_CLIENT_SECRET")
    if not cid or not secret:
        p.error("Configure ANBIMA_CLIENT_ID e ANBIMA_CLIENT_SECRET em ambiente privado")
    if args.data:
        dt.date.fromisoformat(args.data)
    basic = base64.b64encode(f"{cid}:{secret}".encode()).decode()
    token = request(HOST+"/oauth/access-token", {"Content-Type":"application/json", "Authorization":"Basic "+basic}, json.dumps({"grant_type":"client_credentials"}).encode())["access_token"]
    url = HOST+"/feed/precos-indices/v1/titulos-publicos/curvas-juros"
    if args.data:
        url += "?"+urllib.parse.urlencode({"data":args.data})
    raw = request(url, {"Accept":"application/json","client_id":cid,"access_token":token})
    item = validate(raw,args.data)
    save(args.saida,item)
    print("Referência validada:",item["data_referencia"],"vértices:",len(item["ettj"]))
if __name__ == "__main__":
    try:
        main()
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code}; base anterior preservada. Confira acesso e autorização.")
    except Exception as e:
        raise SystemExit(f"Coleta não concluída ({type(e).__name__}); confira formato, dados e permissões. Base anterior preservada.")
