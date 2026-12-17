"""Validate the expansion exactly against the last public snapshot, before any push."""
import argparse,copy,json,runpy,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent
P2=runpy.run_path(str(ROOT/"politica-p2-v934-4.py"))
M=runpy.run_path(str(ROOT/"motor-seletivo-v933-4.py"))
def read(p):return json.loads(p.read_bytes())
def need(x,msg):
    if not x:raise ValueError(msg)
def by(rows):return M["index"](rows,"siico")
p=argparse.ArgumentParser();p.add_argument("source",type=Path);p.add_argument("out",type=Path);a=p.parse_args()
base=ROOT/"previa-seletiva-v933-4";oldptr=read(base/"atual.json");file="previa-dinamica-v932-9-5.json"
old=by(read(base/oldptr["pasta"]/file)["registros"])
src=by(read(a.source/file)["registros"])
source_hash=hashlib.sha256((a.source/file).read_bytes()).hexdigest()
ids=set(P2["ROWS"])
for s in ids:
    o,n=old[s],src[s]; effective,proof=P2["effective_old"](o,n,49930214972,1,source_hash)
    need(effective is not None and proof["tipo"]=="entrada_inicial_P2" and M["reconcile_identity"](effective,n) is not None,"Entrada nao conciliada "+s)
    need(effective!=o and o["identidade_proposta"] is None,"Linha anterior modificada")
    bad=copy.deepcopy(n);bad["registro_fonte"]["cota_data_comum"]="999"
    need(P2["effective_old"](o,bad,49930214972,1,source_hash)==(None,None),"Cota adulterada aceita")
    bad=copy.deepcopy(o);bad["registro_fonte"]["cnpj_caixa"]="00000000000000"
    need(P2["effective_old"](bad,n,49930214972,1,source_hash)==(None,None),"Identidade adulterada aceita")
    need(P2["effective_old"](o,n,49930214972,2,source_hash)==(None,None),"Tentativa nao auditada aceita")
    need(P2["effective_old"](o,n,49930214972,1,"0"*64)==(None,None),"Artefato nao auditado aceito")
    recurring,pr=P2["effective_old"](n,n,49930214973,1,source_hash)
    need(recurring==n and pr["tipo"]=="recorrente_P2","Ciclo recorrente bloqueado indevidamente")
need("6608" not in ids and len(ids)==11,"Lote estruturado incluído")
out=a.out/"laboratorio-integracao/previa-seletiva-v933-4"
ptr=read(out/"atual.json"); new=by(read(out/ptr["pasta"]/file)["registros"])
changed={s for s in old if old[s]!=new[s]}
need(changed==ids,"Diferenca fora do lote ou fundo nao aprovado: "+str(sorted(changed^ids)))
for s in ids:need(new[s]==src[s],"Candidato diferente da origem")
need(ptr["resumo"]["datas_financeiras"]=={"2026-12-14":147,"2026-12-08":57,"sem_cota":6},"Cobertura divergente")
r=read(out/"ultimo-ciclo-v933-5.json")
need(r["atualizados"]==11 and r["erro_fonte"] is None and r["lote_elegivel"]==147,"Ciclo incompleto")
for row in r["registros"]:
    if row["siico"] in ids:need(row["resultado"]=="atualizado" and row["verificacao_serie"]=={"executada":True,"aprovada":True,"resultado":"ok"} and row["autorizacao_v934_4"]["tipo"]=="entrada_inicial_P2","Serie/evidencia ausente")
print("V934.4: 11 entradas auditadas, 199 linhas preservadas, dados de 147/57/6; origem adulterada rejeitada")
