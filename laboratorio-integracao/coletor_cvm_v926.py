"""V926: coletor experimental CVM, isolado do catálogo publicado.
Somente identidades da triagem V925 com cota exata, sem subclasse ambígua.
Não homologa, não modifica as bases originais e não publica rentabilidades.
"""
import argparse, csv, hashlib, io, json, re, tempfile, urllib.request, zipfile
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT / "laboratorio-integracao"
URL = "https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_{}.zip"

def digits(x):
    return re.sub(r"\D", "", str(x or ""))

def num(x):
    try:
        n = Decimal(str(x))
        return n if n.is_finite() else None
    except (InvalidOperation, ValueError):
        return None

def code(x):
    return str(x or "").lstrip("0")

def candidates():
    raw = (ROOT / "dados_atuais.csv").read_bytes()
    meta = (ROOT / "fundos.json").read_bytes()
    tri = (LAB / "triagem_com_cdi.csv").read_bytes()
    report = json.loads((LAB / "associacao_v2.json").read_text(encoding="utf-8-sig"))
    for k, b in (("sha256_caixa", raw), ("sha256_asset", meta), ("sha256_triagem", tri)):
        if hashlib.sha256(b).hexdigest() != report[k]:
            raise ValueError("Bases alteradas; revisar triagem antes de coletar")
    asset = json.loads(meta)
    rows = list(csv.DictReader(io.StringIO(tri.decode("utf-8-sig")), delimiter=";"))
    tc = Counter(r["cnpj"] for r in rows)
    ac = Counter(digits(m["nu_cnpj"]) for m in asset)
    out = {}
    for t in rows:
        c = t["cnpj"]
        n = num(t["cota_caixa"])
        if (len(c) != 14 or tc[c] != 1 or ac[c] != 1
                or t["grupo_triagem"] != "prioridade_exata"
                or t["situacao"] != "cota_concordante"
                or t["homologado"] != "False" or t["publicar"] != "False"
                or n is None or n <= 0 or n != num(t["cota_cvm_mesma_data"])
                or t["subclasse_cvm"]):
            continue
        evid = [r for r in report["registros"] if r["fundo"] == t["fundo_caixa"]
                and r["cnpj_atual"] == c and (r.get("candidato") or {}).get("cnpj") == c
                and r["resultado"] in ("nome_e_financeiro_concordantes", "evidencia_financeira_revisar")
                and any(e["tipo"] == "cota_exata" and e["cnpj"] == c for e in r["evidencias_cvm"])]
        if len(evid) != 1:
            continue
        e = evid[0]["candidato"]
        m = next(m for m in asset if digits(m["nu_cnpj"]) == c)
        if code(m.get("co_siico00") or m.get("co_siico")) != code(e["codigo"]) or m["no_fundo"] != e["nome"]:
            continue
        out[c] = {"codigo": code(e["codigo"]), "nome": e["nome"],
                  "ancora_data": t["data_comparacao"], "ancora_cota": str(n)}
    if not out:
        raise ValueError("Nenhuma identidade elegível")
    return out

def read_zip(z, ids, month, source):
    rows = defaultdict(lambda: defaultdict(set))
    for member in z.namelist():
        if not member.lower().endswith(".csv"):
            continue
        with z.open(member) as f:
            rd = csv.DictReader(io.TextIOWrapper(f, encoding="latin-1"), delimiter=";")
            fields = set(rd.fieldnames or [])
            cnpj_field = "CNPJ_FUNDO_CLASSE" if "CNPJ_FUNDO_CLASSE" in fields else "CNPJ_FUNDO"
            if not {cnpj_field, "DT_COMPTC", "VL_QUOTA"} <= fields:
                raise ValueError("Formato CVM desconhecido: " + member)
            for r in rd:
                c = digits(r[cnpj_field])
                if c not in ids:
                    continue
                d = date.fromisoformat(r["DT_COMPTC"])
                if d.strftime("%Y%m") != month:
                    raise ValueError("Competência fora do arquivo mensal")
                q = num(r["VL_QUOTA"])
                sub = (r.get("ID_SUBCLASSE") or "").strip()
                rows[c][d.isoformat()].add((sub, q))
    return rows

from rede_financeira_resiliente import retry_source

@retry_source("CVM/INF_DIARIO")
def download_month(month, ids):
    url = URL.format(month)
    req = urllib.request.Request(url, headers={"User-Agent": "catalogo-fundos-caixa-lab/926"})
    with tempfile.TemporaryFile() as tmp:
        with urllib.request.urlopen(req, timeout=120) as resp:
            total = 0
            while chunk := resp.read(1024 * 1024):
                total += len(chunk)
                if total > 250 * 1024 * 1024:
                    raise ValueError("Arquivo excede limite de segurança")
                tmp.write(chunk)
        tmp.seek(0)
        with zipfile.ZipFile(tmp) as z:
            return read_zip(z, ids, month, url)

def evaluate(c, anchor, series, today):
    dates = sorted(series)
    if not dates:
        return {"status": "sem_informe"}
    if any(len(v) != 1 or next(iter(v))[0] for v in series.values()):
        return {"status": "identidade_ambigua"}
    valid = {d: next(iter(v))[1] for d,v in series.items()}
    if valid.get(anchor["ancora_data"]) != num(anchor["ancora_cota"]):
        return {"status": "ancora_nao_confirmada"}
    points = [{"data": d, "cota": str(q), "fonte": URL.format(d[:7].replace("-", ""))}
              for d,q in sorted(valid.items()) if d <= today and q is not None and q > 0]
    if not points:
        return {"status": "sem_cota_valida"}
    return {"status": "coletado_experimental", "ultima_cota": points[-1], "historico": points}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--output", type=Path, required=True)
    p.add_argument("--self-test", action="store_true")
    args = p.parse_args()
    if args.self_test:
        a = {"ancora_data":"2026-11-26","ancora_cota":"1.0"}
        s = {"2026-11-26": {("", Decimal("1"))}, "2026-12-03": {("", Decimal("1.1"))}}
        assert evaluate("x",a,s,"2026-12-08")["ultima_cota"]["cota"] == "1.1"
        assert evaluate("x",a,{"2026-11-26": {("SUB",Decimal("1"))}},"2026-12-08")["status"] == "identidade_ambigua"
        assert evaluate("x",a,{"2026-11-26": {("",Decimal("2"))}},"2026-12-08")["status"] == "ancora_nao_confirmada"
        print("Autotestes concluídos")
        return
    ids = candidates()
    today = datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    previous = (today.replace(day=1) - __import__("datetime").timedelta(days=1))
    months = sorted({today.strftime("%Y%m"), previous.strftime("%Y%m"),
                     *(v["ancora_data"][:7].replace("-", "") for v in ids.values())})
    all_series = defaultdict(lambda: defaultdict(set))
    for month in months:
        for c, dates in download_month(month, ids).items():
            for d, values in dates.items():
                all_series[c][d].update(values)
    records = [{"cnpj": c, **a, **evaluate(c,a,all_series[c],today.isoformat())} for c,a in sorted(ids.items())]
    summary = Counter(r["status"] for r in records)
    payload = {"versao": 926, "gerado_em": datetime.now(timezone.utc).isoformat(),
               "homologado": False, "publicar": False, "meses": months,
               "resumo": dict(summary), "registros": records}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp = args.output.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(args.output)
    print(json.dumps(summary, ensure_ascii=False))

if __name__ == "__main__":
    main()
