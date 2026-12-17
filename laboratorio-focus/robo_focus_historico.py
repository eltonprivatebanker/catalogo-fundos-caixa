#!/usr/bin/env python3
"""Conciliação independente, somente leitura das fontes oficiais.
Não altera o catálogo, a amostra documental nem as automações existentes.
"""
import argparse
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
import json
from pathlib import Path
import sys
from urllib.parse import urlencode, quote
from urllib.request import Request, urlopen

OLINDA = "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais"
SGS = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.13522/dados"
BASE = Path(__file__).with_name("focus_historico_preliminar.json")


def fetch(url, params):
    req = Request(url + "?" + urlencode(params, quote_via=quote), headers={"Accept": "application/json", "User-Agent": "radar-fundos-focus-audit/1.0"})
    with urlopen(req, timeout=30) as response:
        return json.load(response)


def num(value):
    result = Decimal(str(value))
    if not result.is_finite():
        raise ValueError("Valor não finito")
    return result


def annual_actuals(start, end, get=fetch):
    # Dezembro do SGS 13522 (IPCA acumulado em 12 meses) = ano-calendário.
    result = {}
    for first in range(start, end + 1, 9):
        last = min(first + 8, end)
        items = get(SGS, {"formato": "json", "dataInicial": f"01/12/{first}", "dataFinal": f"31/12/{last}"})
        if not isinstance(items, list):
            raise ValueError("Resposta SGS inválida")
        for item in items:
            dt = datetime.strptime(item["data"], "%d/%m/%Y").date()
            if not first <= dt.year <= last:
                raise ValueError("Data SGS fora do intervalo")
            if dt.month == 12:
                value = num(item["valor"])
                if dt.year in result and result[dt.year] != value:
                    raise ValueError("Valores SGS conflitantes")
                result[dt.year] = value
    return result


def december_focus(year, get=fetch):
    previous = year - 1
    params = {
        "$filter": f"Indicador eq 'IPCA' and baseCalculo eq 0 and DataReferencia eq '{year}' and Data ge '{previous}-12-01' and Data le '{previous}-12-31'",
        "$select": "Indicador,Data,DataReferencia,Mediana,baseCalculo",
        "$orderby": "Data desc", "$top": 100, "$format": "json",
    }
    response = get(OLINDA, params)
    items = response["value"]
    if not isinstance(items, list) or response.get("@odata.nextLink") or len(items) >= 100:
        raise ValueError("Resposta Olinda incompleta ou inválida")
    result = {}
    for item in items:
        dt = date.fromisoformat(item["Data"][:10])
        if (item["Indicador"] != "IPCA" or int(item["baseCalculo"]) != 0
                or str(item["DataReferencia"]) != str(year)
                or dt.year != previous or dt.month != 12):
            raise ValueError("Registro Olinda incompatível com filtro")
        value = num(item["Mediana"])
        key = dt.isoformat()
        if key in result and result[key] != value:
            raise ValueError("Medianas conflitantes para a mesma data")
        result[key] = value
    return result


def compare(record, actuals, daily):
    year = record["ano"]
    dt = record["data_referencia_focus"]
    projection = num(record["mediana_focus"])
    actual_doc = num(record["ipca_realizado"]) if record["ipca_realizado"] is not None else None
    exact = daily.get(dt)
    rounded_exact = exact.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) if exact is not None else None
    last_date = max(daily, default=None)
    last = daily.get(last_date)
    actual = actuals.get(year)
    def f(v):
        return float(v) if v is not None else None
    return {
        "ano": year, "data_boletim": dt, "mediana_documental": f(projection),
        "mediana_api_mesma_data": f(exact), "mediana_api_mesma_data_arredondada": f(rounded_exact),
        "ultima_data_api_dezembro": last_date, "mediana_api_ultima_data": f(last),
        "diferenca_api_mesma_data_pp": f(rounded_exact - projection) if rounded_exact is not None else None,
        "diferenca_api_ultima_data_pp": f(last - projection) if last is not None else None,
        "ipca_documental": f(actual_doc), "ipca_sgs_dezembro": f(actual),
        "status_focus": "sem_observacao_na_data" if exact is None else "coincide" if rounded_exact == projection else "divergente",
        "status_ipca": "realizado_pendente" if actual_doc is None and actual is None else
            "novo_realizado" if actual_doc is None else "ausente_na_api" if actual is None else
            "coincide" if actual == actual_doc else "divergente",
    }


def audit(records, get=fetch):
    years = [r["ano"] for r in records]
    if len(years) != len(set(years)) or not years:
        raise ValueError("Amostra documental vazia ou com anos duplicados")
    actuals = annual_actuals(min(years), max(years), get)
    rows = [compare(r, actuals, december_focus(r["ano"], get)) for r in records]
    return {"status": "conciliacao_para_revisao_nao_homologada",
            "fontes": {"expectativas": OLINDA, "realizado": SGS},
            "criterio": "Compara separadamente a data do boletim e a última observação diária disponível de dezembro; SGS 13522 em dezembro. Sem substituição automática.",
            "registros": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", type=Path, default=BASE)
    args = parser.parse_args()
    try:
        report = audit(json.loads(args.base.read_text(encoding="utf-8"))["registros"])
    except Exception as exc:
        print(f"Conciliação interrompida, nenhuma base alterada: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
