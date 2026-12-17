import unittest
from decimal import Decimal as D
from unittest.mock import patch
from robo_focus_historico import audit, annual_actuals, december_focus, compare, OLINDA, SGS

ROW = {"ano": 2022, "data_referencia_focus": "2021-12-30", "mediana_focus": 5.03, "ipca_realizado": 5.79}
def response(date, value):
    return {"Indicador":"IPCA","Data":date,"DataReferencia":"2022","baseCalculo":0,"Mediana":value}

def fake(url, params):
    if url == SGS:
        return [{"data":"01/11/2022","valor":"5.90"},{"data":"01/12/2022","valor":"5.79"}]
    return {"value":[response("2021-12-31",5.04),response("2021-12-30",5.0302)]}

class AuditTests(unittest.TestCase):
    def test_exact_and_last_distinct(self):
        row = audit([ROW], fake)["registros"][0]
        self.assertEqual(row["status_focus"], "coincide")
        self.assertEqual(row["status_ipca"], "coincide")
        self.assertEqual(row["diferenca_api_ultima_data_pp"], 0.01)
        self.assertEqual(row["ultima_data_api_dezembro"], "2021-12-31")
    def test_missing_date_is_not_zero_or_match(self):
        row = compare(ROW, {}, {"2021-12-31":D("5.04")})
        self.assertIsNone(row["mediana_api_mesma_data"])
        self.assertEqual(row["status_focus"], "sem_observacao_na_data")
        self.assertEqual(row["status_ipca"], "ausente_na_api")
    def test_current_year_not_closed_without_december(self):
        row = compare({**ROW,"ipca_realizado":None}, {}, {})
        self.assertEqual(row["status_ipca"], "realizado_pendente")
    def test_reject_bad_filter(self):
        with self.assertRaises(ValueError):
            december_focus(2022, lambda *_: {"value":[response("2021-11-30",5.03)]})
    def test_reject_duplicate_conflict(self):
        with self.assertRaises(ValueError):
            december_focus(2022, lambda *_: {"value":[response("2021-12-30",5.03),response("2021-12-30",5.04)]})
    def test_fail_closed(self):
        def failed(*_):
            raise OSError("API indisponível")
        with self.assertRaises(OSError):
            audit([ROW], failed)
    def test_sgs_uses_december_only(self):
        self.assertEqual(annual_actuals(2022,2022,fake), {2022:D("5.79")})
if __name__ == "__main__":
    unittest.main()
