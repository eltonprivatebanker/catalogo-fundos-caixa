"""Testes sintéticos exclusivamente em memória, sem cotas reais."""
import copy
from datetime import date
from decimal import Decimal as D
from pathlib import Path
import runpy
import unittest
M=runpy.run_path(str(Path(__file__).with_name("validar-periodos-v935-7.py")))
C="12345678901234";SID="9000"
I={"cnpj_financeiro":C,"id_subclasse":None,"tipo_fundo":"FI","tipo_classe":"FIF","id_registro_fundo":"1","id_registro_classe":"2"}
def dt(x): return date.fromisoformat(x)
P=dt("2026-12-08"); E=dt("2026-12-18")
DATES=list(map(dt,["2026-11-16","2026-11-17","2026-11-30","2026-12-07","2026-12-08","2026-12-17","2026-12-18"]))
RATES={x:D(".05") for x in DATES}
SERIES={d:[D(100+i)] for i,d in enumerate(DATES)}
def rv(b,e):
    return {"base":str(b),"fim":str(e),"dias_cdi":sum(b<d<=e for d in RATES),"status":"calculado_preliminar","retorno_pct":"1","cdi_pct":"1","percentual_cdi":"100"}
def periods(e):
    return {"dia":rv(DATES[3 if e==P else 5],e),"mes":rv(DATES[2],e),"ano":rv(DATES[0],e),"12m":rv(DATES[0],e)}
def calc(q,r,e,p):
    return periods(e)[p]
OLD={"siico":SID,"data_referencia_financeira":str(P),"identidade_proposta":I,"registro_fonte":{"candidato":I,"cnpj_caixa":C,"nome_caixa":"Teste","cota_data_comum":"104","rentabilidades":periods(P)}}
RAW={"candidato":I,"cnpj_caixa":C,"nome_caixa":"Teste","cota_data_comum":"106","rentabilidades":periods(E),"asset":{"ancoras":[{"data":str(DATES[0]),"asset":"100","cvm":"100","status":"exata"},{"data":str(DATES[1]),"asset":"100.9","cvm":"101","status":"divergente"},{"data":str(DATES[2]),"asset":"102","cvm":"102","status":"exata"}]}}
ROW={"siico":SID,"nome":"Teste","cnpj":C,"subclasse":"","data_rentabilidade":str(P),"data_cota":str(E),"pendencias_fila":[],"historico_saltos":[],"documento":None}
REC={"cnpj":C,"identidade_anterior":I,"identidade_proposta":I,"evidencia_revalidada":True,"status":"revisao_financeira"}
def evaluate(row=ROW,old=OLD,raw=RAW,rec=REC,s=SERIES,fn=calc):
    return M["evaluate"](row,old,raw,rec,s,RATES,fn)
class Tests(unittest.TestCase):
    def test_isolamento_temporal(self):
        p=evaluate()["periodos"]
        self.assertEqual(p["dia"]["estado"],"candidato_simulacao")
        self.assertEqual(p["mes"]["estado"],"candidato_simulacao")
        self.assertEqual(p["ano"]["estado"],"bloqueado")
        self.assertEqual(p["12m"]["estado"],"bloqueado")
        self.assertIn("ancora_pendente_no_intervalo",p["ano"]["motivos"])
        self.assertTrue(all(p["dia"][k] is False for k in M["FLAGS"]))
    def test_base_nao_excluida(self):
        a={"base":"2026-11-16","fim":"2026-11-30"}
        self.assertTrue(M["scope_events"]([a],{"candidata":(DATES[2],E)}))
    def test_identidade(self):
        r=evaluate(rec=REC|{"evidencia_revalidada":False})
        self.assertTrue(all(p["estado"]=="bloqueado" for p in r["periodos"].values()))
        self.assertIn("identidade_nao_revalidada",r["motivos_globais"])
    def test_ids_volateis_estaveis(self):
        rec=copy.deepcopy(REC);rec["identidade_proposta"]=rec["identidade_proposta"]|{"id_registro_classe":"3"}
        self.assertNotIn("identidade_nao_revalidada",evaluate(rec=rec)["motivos_globais"])
    def test_cota_anterior(self):
        r=evaluate(s=SERIES|{P:[D(103)]})
        self.assertIn("cota_publicada_nao_reproduzida",r["motivos_globais"])
    def test_cota_candidata(self):
        r=evaluate(s=SERIES|{E:[D(107)]})
        self.assertIn("cota_candidata_nao_reproduzida",r["motivos_globais"])
    def test_duplicidade(self):
        r=evaluate(s=SERIES|{DATES[5]:[D(105),D(105)]})
        self.assertIn("cota_duplicada_ou_invalida",r["periodos"]["dia"]["candidata"]["motivos"])
    def test_lacuna(self):
        s={k:v for k,v in SERIES.items() if k!=DATES[5]}
        self.assertIn("lacuna_serie",evaluate(s=s)["periodos"]["dia"]["candidata"]["motivos"])
    def test_retorno_ou_cdi(self):
        def bad(q,r,e,p): return calc(q,r,e,p)|({"cdi_pct":"2"} if p=="mes" and e==E else {})
        self.assertIn("rentabilidade_ou_cdi_divergente",evaluate(fn=bad)["periodos"]["mes"]["candidata"]["motivos"])
    def test_salto(self):
        r=evaluate(s=SERIES|{DATES[5]:[D(150)]})
        self.assertIn("salto_historico_no_intervalo_sem_autorizacao",r["periodos"]["dia"]["motivos"])
    def test_documentacao(self):
        self.assertIn("documento_prioritario_pendente",evaluate(row=ROW|{"pendencias_fila":["documento_prioritario"]})["motivos_globais"])
    def test_menos_de_duas_ancoras(self):
        raw=copy.deepcopy(RAW);raw["asset"]["ancoras"]=raw["asset"]["ancoras"][1:]
        self.assertIn("menos_de_duas_ancoras_exatas",evaluate(raw=raw)["motivos_globais"])
    def test_ausencia(self):
        expected={"periodo":"12m","valor":{"status":"historico_insuficiente","retorno_pct":None,"cdi_pct":None,"percentual_cdi":None}}
        w=M["window"](expected,E,{}, {},RATES,lambda *a:{"status":"historico_insuficiente"})
        self.assertEqual(w["estado"],"ausencia_preservada")
    def test_sem_mutacao(self):
        old,raw=copy.deepcopy(OLD),copy.deepcopy(RAW)
        evaluate()
        self.assertEqual(old,OLD);self.assertEqual(raw,RAW)
if __name__=="__main__":unittest.main()
