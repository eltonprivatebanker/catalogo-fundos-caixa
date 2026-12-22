"""Testes de isolamento e falhas — nenhum dado sintético é gravado no catálogo."""
import copy
from decimal import Decimal as D
from pathlib import Path
import runpy
import unittest
M=runpy.run_path(str(Path(__file__).with_name("monitor-defasagem-v935-6.py")))
C="12345678901234"
B=(C,"","2026-12-17")
E=(C,"","2026-12-18")
A=(C,"","2026-11-17")
BASE={"siico":"9999","nome":"Sintético","cnpj":C,"subclasse":"","data_cota":E[2],"data_rentabilidade":"2026-12-08","grupo":"teste","resultado_motor":"fora_lote_P3","pendencias_fila":[],"cota_origem":"101","chave_atual":E,"ancoras":[{"data":A[2],"asset":"99","cvm":"100","status":"divergente","chave":A}],"periodos":{"dia":{"status_origem":"calculado_preliminar","base":B[2],"fim":E[2],"retorno_origem":"1","chave_base":B},"ano":{"status_origem":"historico_insuficiente","base":None,"fim":E[2],"retorno_origem":None}},"historico_saltos":[],"documento":None}
FOUND={B:[D(100)],E:[D(101)],A:[D(100)]}
class TestMonitor(unittest.TestCase):
    def test_divergencia_confirmada(self):
        r=M["evaluate"](BASE,FOUND)
        self.assertEqual(r["ancoras"][0]["resultado"],"divergencia_confirmada")
        self.assertEqual(r["periodos"]["dia"]["resultado"],"extremos_reproduzidos")
        self.assertEqual(r["periodos"]["ano"]["resultado"],"ausencia_preservada")
        self.assertEqual(r["estado_fila"],"aguardar_evidencia_complementar")
    def test_ancora_conciliada_nao_libera(self):
        r=M["evaluate"](BASE,FOUND|{A:[D(99)]})
        self.assertEqual(r["estado_fila"],"encaminhar_revalidacao_integral")
        self.assertEqual(r["decisao"],"preservar_referencia_publicada")
        self.assertTrue(all(r[k] is False for k in M["FLAGS"]))
    def test_ausencia_duplicidade_revisao(self):
        for values,expected in [([],"ausente"),([D(100),D(100)],"duplicada"),([None],"invalida"),([D(98)],"cvm_revisada_a_conferir")]:
            r=M["evaluate"](BASE,FOUND|{A:values})
            self.assertEqual(r["ancoras"][0]["resultado"],expected)
            self.assertEqual(r["estado_fila"],"aguardar_evidencia_complementar")
    def test_cota_final_alterada(self):
        r=M["evaluate"](BASE,FOUND|{E:[D(102)]})
        self.assertFalse(r["cota_confirmada"])
        self.assertEqual(r["estado_fila"],"revisar_cota_ou_retorno")
    def test_retorno_divergente(self):
        r=M["evaluate"](BASE,FOUND|{B:[D(98)]})
        self.assertEqual(r["periodos"]["dia"]["resultado"],"retorno_divergente")
    def test_base_ausente(self):
        self.assertEqual(M["evaluate"](BASE,FOUND|{B:[]})["periodos"]["dia"]["resultado"],"base_ausente")
    def test_documento_pendente(self):
        row=copy.deepcopy(BASE);row["documento"]={"estado":"inconsistencia_data_pendente"}
        r=M["evaluate"](row,FOUND|{A:[D(99)]})
        self.assertIn("documento_a_esclarecer",r["pendencias"])
    def test_salto_pendente(self):
        row=copy.deepcopy(BASE);row["historico_saltos"]=[{"resultado":"falta_par_na_fonte_complementar"}]
        self.assertIn("saltos_historicos_pendentes",M["evaluate"](row,FOUND|{A:[D(99)]})["pendencias"])
    def test_isolamento(self):
        original=copy.deepcopy(BASE); raw=copy.deepcopy(FOUND)
        M["evaluate"](BASE,FOUND|{A:[]})
        self.assertEqual(BASE,original);self.assertEqual(FOUND,raw)
        self.assertNotEqual(M["evaluate"](BASE,FOUND)["ancoras"][0]["resultado"],"ausente")

if __name__=="__main__": unittest.main()
