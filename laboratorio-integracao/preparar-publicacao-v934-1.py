"""Validate and promote only a successful selective cycle; independent public pointer."""
import json,hashlib,runpy,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
LAB=ROOT/"laboratorio-integracao"
BASE=LAB/"previa-seletiva-v933-4"
PUB=LAB/"publicacao-v934"
M=runpy.run_path(str(LAB/"motor-seletivo-v933-4.py"))
def need(x,msg):
    if not x:raise ValueError(msg)
def read(p):return json.loads(p.read_bytes())
def write(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(ptr):
    M["locked"](ptr)
    need(ptr["pasta"]==f"run-{int(ptr['run_id'])}-{int(ptr['tentativa'])}","Pasta invalida")
    d=BASE/ptr["pasta"];m=read(d/"manifesto-dinamico-v932-9-5.json");p=read(d/"previa-dinamica-v932-9-5.json")
    M["locked"](m);M["locked"](p)
    need(sha(d/"manifesto-dinamico-v932-9-5.json")==ptr["sha256_manifesto"] and sha(d/"previa-dinamica-v932-9-5.json")==ptr["sha256_payload"]==m["sha256"],"Hash divergente")
    need(ptr["resumo"]==m["resumo"]==p["resumo"],"Resumo divergente")
    return p
candidate=read(BASE/"atual.json");payload=get(candidate)
report=read(BASE/"ultimo-ciclo-v933-5.json");M["locked"](report)
if (PUB/"atual.json").exists():prior=read(PUB/"atual.json")
else:
    # First publication is the exact V934 snapshot already authorized.
    need(candidate["sha256_payload"]=="e312c1cd95d1609bc343a1153beb67fdcabf012f86563c4915b7503a080b597c","Publicacao inicial diferente")
    prior=candidate
old=get(prior)
need((candidate["run_id"],candidate["tentativa"])>=(prior["run_id"],prior["tentativa"]),"Ponteiro anterior")
for k in ("sha256_asset","sha256_referencia_publica","referencia_publica"):need(candidate[k]==prior[k],"Base comercial mudou")
oi=M["index"](old["registros"],"siico");ni=M["index"](payload["registros"],"siico")
need(oi.keys()==ni.keys(),"Inventario mudou")
allowed={r["siico"] for r in M["read"](LAB/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")["registros"] if r["estado_financeiro"]=="evidencias_financeiras_conferidas"}
need(len(allowed)==136,"Lote divergente")
changed={s for s in oi if oi[s]!=ni[s]}
if changed:
    need(report["run_origem"]==candidate["run_id"] and report["tentativa"]==candidate["tentativa"] and report["ponteiro_ativo"]==candidate["pasta"] and report["erro_fonte"] is None,"Ciclo nao corresponde")
    need(report["atualizados"]==len(changed) and changed=={r["siico"] for r in report["registros"] if r["resultado"]=="atualizado"} and changed<=allowed,"Avanco nao comprovado")
    need(bool(report["evidencias"].get("fontes_cvm")) and bool(report["evidencias"].get("fonte_cdi")),"Evidencias ausentes")
    for s in changed:
        a,z=oi[s],ni[s];x,y=a["registro_fonte"],z["registro_fonte"]
        need(z["data_referencia_financeira"]>a["data_referencia_financeira"] and x["cnpj_caixa"]==y["cnpj_caixa"] and x["nome_caixa"]==y["nome_caixa"] and a["identidade_proposta"]==z["identidade_proposta"] and M["same_identity"](x["candidato"],y["candidato"]),"Identidade/retrocesso "+s)
        for k in M["PERIODS"]:need(x["rentabilidades"][k]["status"]!="calculado_preliminar" or y["rentabilidades"][k]["status"]=="calculado_preliminar","Perda de periodo "+s)
    write(PUB/"reserva.json",prior)
elif candidate["sha256_payload"]!=prior["sha256_payload"]:raise ValueError("Mudanca sem avanco")
if not (PUB/"reserva.json").exists():write(PUB/"reserva.json",prior)
else:get(read(PUB/"reserva.json"))
write(PUB/"atual.json",candidate)
# Only touch script selector; retain all mobile and desktop UI.
p=ROOT/"index.html";h=p.read_text(encoding="utf-8")
old_condition="modoFinanceiroV934!=='anterior'&&matchMedia('(min-width:821px)').matches"
if old_condition in h:
    need(h.count(old_condition)==1 and h.count('publicacao-seletiva-v934.js?v=1')==1,"Seletor inesperado")
    h=h.replace(old_condition,"modoFinanceiroV934!=='anterior'").replace('publicacao-seletiva-v934.js?v=1','publicacao-seletiva-v934-1.js?v=2')
    p.write_text(h,encoding="utf-8")
else:
    need("modoFinanceiroV934!=='anterior'" in h and ("publicacao-seletiva-v934-1.js?v=1" in h or "publicacao-seletiva-v934-1.js?v=2" in h),"Seletor alterado")
    if "publicacao-seletiva-v934-1.js?v=1" in h:
        need(h.count("publicacao-seletiva-v934-1.js?v=1")==1,"Seletor duplicado")
        p.write_text(h.replace("publicacao-seletiva-v934-1.js?v=1","publicacao-seletiva-v934-1.js?v=2"),encoding="utf-8")
print("V934.1 candidatos",len(changed),"datas",candidate["resumo"]["datas_financeiras"])
