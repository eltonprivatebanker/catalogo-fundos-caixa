import copy,runpy,unittest
from pathlib import Path
M=runpy.run_path(str(Path(__file__).with_name("simular-periodos-v935-8.py")))
FLAGS=M["FLAGS"]
def value(base="2026-12-07",end="2026-12-08",ret="1"):
    return {"status":"calculado_preliminar","base":base,"fim":end,"dias_cdi":1,"retorno_pct":ret,"cdi_pct":"0.05","percentual_cdi":"20"}
OLD=value();NEW=value("2026-12-17","2026-12-18")
def proofval(v):return {"estado":"reproduzido_integral","motivos":[],"dias_sem_cota":[],"datas_extras":[],"cotas_conflitantes":{},"recalculado":copy.deepcopy(v)}
PROOF={"estado":"candidato_simulacao","decisao":"sem_publicacao","motivos":[],"ancoras_no_intervalo":[],"saltos_no_intervalo":[],"saltos_arquivados_no_intervalo":[],"publicada":proofval(OLD),"candidata":proofval(NEW),**FLAGS}
class Tests(unittest.TestCase):
    def test_apenas_periodo_aprovado(self):
        p=M["choose"]("dia",OLD,NEW,PROOF,[])
        self.assertEqual(p["valor"],NEW);self.assertEqual(p["referencia"],"2026-12-18")
        self.assertEqual(p["estado"],"simulado")
    def test_sem_prova_preserva(self):
        self.assertEqual(M["choose"]("dia",OLD,NEW,None,[])["valor"],OLD)
    def test_bloqueado_preserva(self):
        p=M["choose"]("dia",OLD,NEW,PROOF|{"estado":"bloqueado","motivos":["ancora"]},[])
        self.assertEqual(p["estado"],"preservado");self.assertEqual(p["valor"],OLD)
    def test_nulo_preserva(self):
        v={"status":"historico_insuficiente","fim":"2026-12-08","base":None,"retorno_pct":None,"percentual_cdi":None,"cdi_pct":None}
        p=M["choose"]("ano",v,NEW,None,[])
        self.assertIsNone(p["referencia"]);self.assertEqual(p["valor"],v)
    def test_cdi_alterado(self):
        with self.assertRaises(ValueError):M["choose"]("dia",OLD,NEW|{"cdi_pct":"0.04"},PROOF,[])
    def test_cota_salto(self):
        with self.assertRaises(ValueError):M["choose"]("dia",OLD,NEW,PROOF|{"saltos_no_intervalo":[1]},[])
    def test_global(self):
        with self.assertRaises(ValueError):M["choose"]("dia",OLD,NEW,PROOF,["documento"])
    def test_periodo_longo(self):
        with self.assertRaises(ValueError):M["choose"]("12m",OLD,NEW,PROOF,[])
    def test_flag(self):
        with self.assertRaises(ValueError):M["choose"]("dia",OLD,NEW,PROOF|{"publicar":True},[])
    def test_grupos(self):
        self.assertNotEqual(M["group_key"]("dia",OLD),M["group_key"]("dia",NEW))
        self.assertEqual(M["group_key"]("dia",OLD),M["group_key"]("dia",OLD|{"cdi_pct":"0.0500"}))
        self.assertNotEqual(M["group_key"]("dia",OLD),M["group_key"]("dia",OLD|{"dias_cdi":2}))
    def test_nao_muta(self):
        a,b,c=copy.deepcopy(OLD),copy.deepcopy(NEW),copy.deepcopy(PROOF)
        M["choose"]("dia",OLD,NEW,PROOF,[])
        self.assertEqual((a,b,c),(OLD,NEW,PROOF))
if __name__=="__main__":unittest.main()
