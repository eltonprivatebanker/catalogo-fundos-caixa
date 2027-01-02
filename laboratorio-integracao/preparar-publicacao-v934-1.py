"""Validate and promote only a successful selective cycle; independent public pointer."""
import json,hashlib,runpy,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
LAB=ROOT/"laboratorio-integracao"
BASE=LAB/"previa-seletiva-v933-4"
PUB=LAB/"publicacao-v934"
M=runpy.run_path(str(LAB/"motor-seletivo-v933-4.py"))
P2=runpy.run_path(str(LAB/"politica-p2-v934-4.py"))
P1=runpy.run_path(str(LAB/"politica-saltos-v934-6.py"))
P7=runpy.run_path(str(LAB/"politica-saltos-v934-7.py"))
P8=runpy.run_path(str(LAB/"politica-estruturado-v934-8.py"))
P9=runpy.run_path(str(LAB/"politica-ancoras-v934-9.py"))
P10=runpy.run_path(str(LAB/"politica-ancoras-v935.py"))
P4=runpy.run_path(str(LAB/"politica-p4-v937-3.py"))
REV=runpy.run_path(str(LAB/"politica-revisao-v937-6.py"))
ING=runpy.run_path(str(LAB/"politica-ingresso-v937-8.py"))
ARX=runpy.run_path(str(LAB/"politica-ingresso-v937-9.py"))
GIANT=runpy.run_path(str(LAB/"politica-giant-v938-2.py"))
V939=runpy.run_path(str(LAB/"politica-lote-a-v939.py"))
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
import subprocess

def transition(target):
    """Recover the exact committed evidence for a snapshot, never a later no-op."""
    report_path=(BASE/"ultimo-ciclo-v933-5.json").relative_to(ROOT).as_posix()
    reserve_path=(BASE/"reserva.json").relative_to(ROOT).as_posix()
    active_path=(BASE/"atual.json").relative_to(ROOT).as_posix()
    def git(*args):
        return subprocess.check_output(["git",*args],cwd=ROOT)
    def matches(r):
        return (r.get("run_origem")==target["run_id"] and r.get("tentativa")==target["tentativa"]
                and r.get("ponteiro_ativo")==target["pasta"] and r.get("sha256_payload_candidato")==target["sha256_payload"]
                and isinstance(r.get("atualizados"),int) and r["atualizados"]>0)
    latest=read(ROOT/report_path)
    if matches(latest):
        need(read(ROOT/active_path)==target,"Ponteiro do relatorio divergente")
        return latest,read(ROOT/reserve_path)
    for commit in git("log","--format=%H","HEAD","--",report_path).decode().splitlines():
        try:
            historical=json.loads(git("show",f"{commit}:{report_path}"))
        except subprocess.CalledProcessError:
            continue  # Path may have been deleted at this commit.
        if matches(historical):
            need(json.loads(git("show",f"{commit}:{active_path}"))==target,"Ponteiro historico divergente")
            return historical,json.loads(git("show",f"{commit}:{reserve_path}"))
    raise ValueError("Evidencia do snapshot ausente; preservar publicacao")

def publication_chain(prior,candidate):
    """Find every exact transition from public to candidate; fail closed on any gap."""
    chain=[];target=candidate;seen=set()
    while target["sha256_payload"]!=prior["sha256_payload"]:
        key=target["pasta"]
        need(key not in seen,"Ciclo na cadeia de evidencias");seen.add(key)
        report,previous=transition(target)
        M["locked"](report)
        need(report["sha256_payload_anterior"]==previous["sha256_payload"],"Relatorio nao vinculado ao predecessor")
        need((prior["run_id"],prior["tentativa"])<=(previous["run_id"],previous["tentativa"])<(target["run_id"],target["tentativa"]),"Ordem da cadeia invalida")
        for k in ("sha256_asset","sha256_referencia_publica","referencia_publica"):
            need(previous[k]==target[k]==prior[k],"Base comercial mudou na cadeia")
        chain.append((previous,target,report));target=previous
    need(target==prior,"Predecessor nao corresponde ao ponteiro publicado")
    return list(reversed(chain))

# Cache-busting belongs to the front-end. Validate the stable loader name;
# browser tests independently check actual requests and mode behavior.
loader=ROOT/"publicacao-seletiva-v934-1.js"
need(loader.is_file(),"Carregador financeiro ausente")
html=(ROOT/"index.html").read_text(encoding="utf-8")
need('src="publicacao-seletiva-v934-1.js' in html,"Referencia ao carregador ausente")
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
need(len(allowed)==136 and not allowed.intersection(P2["ROWS"]),"Lote inicial divergente")
allowed.update(P2["ROWS"]);need(len(allowed)==147 and not allowed.intersection(P1["ROWS"]),"Lote anterior divergente")
allowed.update(P1["ROWS"]);need(len(allowed)==153 and not allowed.intersection(P7["ROWS"]),"Lote autorizado anterior divergente")
allowed.update(P7["ROWS"]);need(len(allowed)==170 and not allowed.intersection(P8["ROWS"]),"Lote V934.7 divergente")
allowed.update(P8["ROWS"]);need(len(allowed)==171 and not allowed.intersection(P9["ROWS"]),"Lote V934.8 divergente")
allowed.update(P9["ROWS"]);need(len(allowed)==172 and not allowed.intersection(P10["ROWS"]),"Lote V934.9 divergente")
allowed.update(P10["ROWS"]);need(len(allowed)==173 and not allowed.intersection(P4["ROWS"]),"Lote V935 divergente")
allowed.update(P4["ROWS"]);need(len(allowed)==179,"Lote V937.3 divergente")
need(ING["S"] not in allowed,"Ingresso nominal duplicado");allowed.add(ING["S"])
need(ARX["S"] not in allowed,"Ingresso ARX duplicado");allowed.add(ARX["S"])
need(GIANT["S"] not in allowed,"GIANT duplicado");allowed.add(GIANT["S"])
need(not allowed.intersection(V939["APPROVED"]),"Lote V939 duplicado");allowed.update(V939["APPROVED"])
def validate_transition(prior,candidate,report):
    old=get(prior);payload=get(candidate)
    oi=M["index"](old["registros"],"siico");ni=M["index"](payload["registros"],"siico")
    need(oi.keys()==ni.keys(),"Inventario mudou")
    changed={s for s in oi if oi[s]!=ni[s]}
    need(bool(changed),"Mudanca sem avanco")
    need(report["run_origem"]==candidate["run_id"] and report["tentativa"]==candidate["tentativa"] and report["ponteiro_ativo"]==candidate["pasta"] and report["erro_fonte"] is None,"Ciclo nao corresponde")
    need(report["atualizados"]==len(changed) and changed=={r["siico"] for r in report["registros"] if r["resultado"]=="atualizado"} and changed<=allowed,"Avanco nao comprovado")
    need(bool(report["evidencias"].get("fontes_cvm")) and bool(report["evidencias"].get("fonte_cdi")),"Evidencias ausentes")
    need(report.get("sha256_payload_anterior")==prior["sha256_payload"] and report.get("sha256_payload_candidato")==candidate["sha256_payload"],"Relatorio nao vinculado aos snapshots")
    evidence_rows={r["siico"]:r for r in report["registros"]}
    need(len(evidence_rows)==len(report["registros"])==210 and evidence_rows.keys()==oi.keys(),"Relatorio de registros divergente")
    for s in changed:
        a,z=oi[s],ni[s];x,y=a["registro_fonte"],z["registro_fonte"]
        row=evidence_rows[s]
        if s in V939["APPROVED"]:
            e=report.get("evidencias_v939",{}).get(s)
            need(e and row.get("verificacao_serie")=={"executada":True,"aprovada":True,"resultado":"ok"} and row["referencia"]==row["candidata"]==z["data_referencia_financeira"],"Serie V939 nao validada")
            C=runpy.run_path(str(LAB/"ciclo-seletivo-v933-5.py"))
            need(V939["verify_transition"](a,z,row.get("autorizacao_v939"),e,old,payload,C),"V939 invalido")
            continue
        if s==GIANT["S"]:
            e=report.get("evidencias_v938_2") or {}
            need(row.get("verificacao_serie")=={"executada":True,"aprovada":True,"resultado":"ok"} and row["referencia"]==row["candidata"]==z["data_referencia_financeira"],"Serie GIANT nao validada")
            C=runpy.run_path(str(LAB/"ciclo-seletivo-v933-5.py"))
            need(GIANT["verify_transition"](a,z,row.get("autorizacao_v938_2"),e,old,payload,C),"GIANT invalido")
            continue
        if s==ING["S"]:
            e=report.get("evidencias_ingresso_v937_8") or {}
            need(row.get("verificacao_serie")=={"executada":True,"aprovada":True,"resultado":"ok"} and row["referencia"]==row["candidata"]==z["data_referencia_financeira"],"Serie ingresso nao validada")
            need(ING["verify_transition"](a,z,row.get("autorizacao_v937_8"),e["cadastro"],e["coleta"]),"Ingresso invalido")
            continue
        if s==ARX["S"]:
            e=report.get("evidencias_ingresso_v937_9") or {}
            need(row.get("verificacao_serie")=={"executada":True,"aprovada":True,"resultado":"ok"} and row["referencia"]==row["candidata"]==z["data_referencia_financeira"],"Serie ingresso nao validada")
            need(ARX["verify_transition"](a,z,row.get("autorizacao_v937_9"),e["cadastro"],e["coleta"]),"Ingresso invalido")
            continue
        effective,proof=P2["effective_old"](a,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v934_4")==proof,"Autorizacao P2 ausente/divergente "+s)
        effective,p1proof=P1["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v934_6")==p1proof,"Autorizacao de salto ausente/divergente "+s)
        effective,p7proof=P7["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v934_7")==p7proof,"Autorizacao V934.7 ausente/divergente "+s)
        effective,p8proof=P8["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v934_8")==p8proof,"Autorizacao V934.8 ausente/divergente "+s)
        effective,p9proof=P9["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v934_9")==p9proof,"Autorizacao V934.9 ausente/divergente "+s)
        effective,p10proof=P10["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v935")==p10proof,"Autorizacao V935 ausente/divergente "+s)
        effective,p4proof=P4["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v937_3")==p4proof,"Autorizacao P4 ausente/divergente "+s)
        effective,revproof=REV["effective_old"](effective,z,report["run_origem"],report["tentativa"],report.get("sha256_payload_origem"))
        need(effective is not None and row.get("autorizacao_v937_6")==revproof,"Autorizacao de revisao ausente/divergente "+s)
        if s in P4["ROWS"]:
            expected=P4["events_for"](s,report["evidencias"]["inicio"],z["data_referencia_financeira"])
            need(row.get("saltos_reconciliados")==expected,"Prova P4 ausente/divergente "+s)
        elif s in (P1["ROWS"].keys()|P7["ROWS"].keys()):
            event=(P7 if s in P7["ROWS"] else P1)["event_for"](effective,z)
            need(event is not None,"Identidade do salto divergente "+s)
            confirmed=row.get("saltos_reconciliados")
            need(confirmed in ([],[event]),"Salto nao autorizado "+s)
            # While the historical event is within the collected window, the
            # cycle must provide the exact reconciled event proof.
            if report["evidencias"]["inicio"]<=event["base"] and z["data_referencia_financeira"]>=event["fim"]:
                need(confirmed==[event],"Prova obrigatoria do salto ausente "+s)
        else:
            need(not row.get("saltos_reconciliados"),"Salto fora do lote "+s)
        transition=M["reconcile_identity"](effective,z)
        need(transition is not None and row.get("reconciliacao_cadastral")==transition,"Reconciliacao cadastral ausente/divergente "+s)
        need(row.get("verificacao_serie")=={"executada":True,"aprovada":True,"resultado":"ok"} and row["referencia"]==row["candidata"]==z["data_referencia_financeira"],"Serie nao validada "+s)
        need(z["data_referencia_financeira"]>a["data_referencia_financeira"] and x["cnpj_caixa"]==y["cnpj_caixa"] and x["nome_caixa"]==y["nome_caixa"] and M["same_identity"](x["candidato"],y["candidato"]),"Identidade/retrocesso "+s)
        for k in M["PERIODS"]:need(x["rentabilidades"][k]["status"]!="calculado_preliminar" or y["rentabilidades"][k]["status"]=="calculado_preliminar","Perda de periodo "+s)
    return len(changed)

changed={s for s in oi if oi[s]!=ni[s]}
chain=publication_chain(prior,candidate)
for previous,target,evidence in chain:
    n=validate_transition(previous,target,evidence)
    print("V934.2 evidencia validada",target["pasta"],n,"fundos")
if chain:
    need(bool(changed),"Mudanca sem avanco")
    write(PUB/"reserva.json",prior)
else:
    need(not changed and candidate["sha256_payload"]==prior["sha256_payload"],"Mudanca sem avanco")
if not (PUB/"reserva.json").exists():write(PUB/"reserva.json",prior)
else:get(read(PUB/"reserva.json"))
write(PUB/"atual.json",candidate)
print("V934.1 candidatos",len(changed),"datas",candidate["resumo"]["datas_financeiras"])

