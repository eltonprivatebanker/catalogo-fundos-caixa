"""V933.4 — composição seletiva para consulta experimental, sem PDFs ou publicação oficial."""
import hashlib,json,argparse,copy
from pathlib import Path
from collections import Counter,defaultdict
from decimal import Decimal
ROOT=Path(__file__).resolve().parent
REPO=ROOT.parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
PERIODS=("dia","mes","ano","12m")
STABLE=("cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe")
def need(ok,msg):
    if not ok:raise ValueError(msg)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p,sha=None,blob=None):
    raw=p.read_bytes()
    need(sha is None or hashlib.sha256(raw).hexdigest()==sha,"SHA256 divergente "+str(p))
    need(blob is None or hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==blob,"Blob divergente "+str(p))
    return json.loads(raw)
def locked(x):need(all(x.get(k) is False for k in FLAGS),"Autorizacao indevida")
def index(rows,key,n=210):
    d={str(x[key]):x for x in rows};need(len(d)==len(rows)==n,"Inventario invalido "+key);return d
def same_identity(a,b):
    return bool(a and b and all(a.get(k)==b.get(k) for k in STABLE))
VOLATILE=("id_registro_fundo","id_registro_classe")
def reconcile_identity(old,new):
    """Return explicit ID transitions, or None for any non-ID difference."""
    transitions={}
    for label,a,b in (
        ("vinculo_financeiro",old["registro_fonte"]["candidato"],new["registro_fonte"]["candidato"]),
        ("identidade_proposta",old["identidade_proposta"],new["identidade_proposta"]),
    ):
        if not same_identity(a,b) or set(a)!=set(b):
            return None
        if any(a[k]!=b[k] for k in a if k not in VOLATILE):
            return None
        if any(not isinstance(v.get(k),str) or not v[k].isdigit() or int(v[k])<=0
               for v in (a,b) for k in VOLATILE):
            return None
        changes={k:{"anterior":a[k],"atual":b[k]} for k in VOLATILE if a[k]!=b[k]}
        if changes:transitions[label]=changes
    if not all(same_identity(r["registro_fonte"]["candidato"],r["identidade_proposta"]) for r in (old,new)):
        return None
    return transitions
def groups(rows):
    b=defaultdict(list)
    for x in rows:
        for p in PERIODS:
            v=x["registro_fonte"]["rentabilidades"][p]
            if v["status"]=="calculado_preliminar":
                b[(p,v["base"],v["fim"],str(v["cdi_pct"]),v["dias_cdi"])].append(x["siico"])
    return [{"periodo":p,"base":a,"fim":z,"cdi_pct":c,"dias_cdi":d,"siicos":sorted(ids),"total":len(ids)} for (p,a,z,c,d),ids in sorted(b.items())]
def reason(old,new,proof,ref,baseline):
    if not proof:return "fora_do_lote_financeiro_p3"
    if proof["estado_financeiro"]!="evidencias_financeiras_conferidas" or proof["motivos_financeiros"]:return "auditoria_financeira_pendente"
    if new["estado"]!="avanco_simulado" or new["data_referencia_financeira"]!=ref or ref<=baseline:return "referencia_ou_cota_indisponivel"
    n=new["registro_fonte"];o=old
    if not same_identity(o["candidato"],n["candidato"]) or not same_identity(n["candidato"],new["identidade_proposta"]):return "identidade_alterada"
    if proof["identidade"]!=[n["candidato"]["cnpj_financeiro"],n["candidato"].get("id_subclasse") or ""]:return "identidade_auditoria_divergente"
    if not o["cota_data_comum"] or not n["cota_data_comum"] or Decimal(n["cota_data_comum"])<=0:return "cota_indisponivel"
    if new["cota_publica_reproduzida"] is None or Decimal(new["cota_publica_reproduzida"])!=Decimal(o["cota_data_comum"]):return "cota_anterior_nao_reproduzida"
    con=proof["continuidade"]
    if con["estado"]!="continua_na_janela_observada" or con["ultima_cota"]!=ref or con["lacunas"] or con["extras"] or con["saltos"]:return "continuidade_pendente"
    if any(proof[k] for k in ("datas_invalidas","datas_historicas_alteradas_ou_ausentes","datas_historicas_inseridas")):return "revisao_historica"
    if len(proof["ancoras_asset_snapshot"])<2 or not all(a["coincide"] for a in proof["ancoras_asset_snapshot"]):return "ancoras_pendentes"
    for p in PERIODS:
        a=o["rentabilidades"][p];b=n["rentabilidades"][p];c=proof["calculos_independentes"][p]
        if a["status"]=="calculado_preliminar" and b["status"]!="calculado_preliminar":return "regressao_periodo:"+p
        if b["status"]=="calculado_preliminar":
            if proof["periodos"][p]!="reproduzido" or c["status"]!="calculado_preliminar" or any(b[k]!=c[k] for k in ("base","fim","dias_cdi")) or any(abs(Decimal(b[k])-Decimal(c[k]))>Decimal("0.0000001") for k in ("retorno_pct","cdi_pct","percentual_cdi")) or Decimal(c["cota_fim"])!=Decimal(n["cota_data_comum"]):return "periodo_divergente:"+p
        elif p in ("dia","mes") or proof["periodos"][p]!="base_anterior_primeira_cota_observada" or any(b[k] is not None for k in ("retorno_pct","cdi_pct","percentual_cdi")):return "ausencia_nao_justificada:"+p
    return None
def compose(public,source,audit):
    for x in (public,source,audit):locked(x)
    ref=audit["referencia"];baseline=public["data_referencia"]
    need(audit["calendario"]["estado"]=="conciliado_na_janela" and not audit["calendario"]["ausentes"] and not audit["calendario"]["extras_nao_explicadas"] and not audit["calendario"]["taxas_anteriores_alteradas"],"Calendario nao conciliado")
    pi=index(public["registros"],"codigo_siico");si=index(source["registros"],"siico");ai=index(audit["registros"],"siico",136)
    need(pi.keys()==si.keys() and ai.keys()<=pi.keys(),"Universo divergente")
    rows=[]
    for sid,o in pi.items():
        x=si[sid];f=ai.get(sid);n=x["registro_fonte"]
        for v in (o,x,n):locked(v)
        if f:locked(f)
        need(o["cnpj_caixa"]==n["cnpj_caixa"] and o["nome_caixa"]==n["nome_caixa"] and (not f or f["cnpj"]==o["cnpj_caixa"]),"Cadastro divergente "+sid)
        why=reason(o,x,f,ref,baseline)
        if why is None:rows.append(copy.deepcopy(x))
        else:
            rows.append({"siico":sid,"estado":"referencia_publica_preservada","motivo":why,"data_snapshot_origem":baseline,
                "data_referencia_financeira":baseline if o["cota_data_comum"] is not None else None,"cota_publica_reproduzida":None,
                "identidade_proposta":None,"registro_fonte":copy.deepcopy(o),**FLAGS})
    return rows
def payload(public,source,audit,rows):
    gs=groups(rows)
    summary={"total":len(rows),"estados":dict(Counter(r["estado"] for r in rows)),
        "motivos":dict(Counter(r["motivo"] for r in rows if r["motivo"])),
        "datas_financeiras":dict(Counter(r["data_referencia_financeira"] or "sem_cota" for r in rows)),
        "cotas_publicas_reproduzidas":sum(r["estado"]=="avanco_simulado" and r["cota_publica_reproduzida"] is not None for r in rows),"grupos_comparaveis":len(gs)}
    return {**{k:source[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao")},**FLAGS,
        "politica_seletiva":"933.4","resumo":summary,"grupos_comparaveis":gs,"registros":rows}
def write(p,x):
    p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def main():
    p=argparse.ArgumentParser();p.add_argument("out",type=Path);a=p.parse_args()
    public=read(ROOT/"snapshots/financeiro-conferencia-20261208.json","e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267")
    src=ROOT/"previa-dinamica/run-48952947120-1"
    source=read(src/"previa-dinamica-v932-9-5.json","bce9ddcc64d7c36f9e97bb2cb3ec930f9917d069ee93c618be2ba7d46768824f")
    audit=read(ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
    pre=read(ROOT/"pre-homologacao-v933-3-3.json",blob="ed1ef148422b94c4c3cceaa4c370cebc2e192829")
    need(audit["origem"]["sha256_pre"]==digest(ROOT/"pre-homologacao-v933-3-3.json") and audit["referencia"]=="2026-12-10","Origem da auditoria")
    need({x["siico"] for x in audit["registros"]}=={x["siico"] for x in pre["fila"] if x["triagem"]=="P3_candidato_pre_validado"},"Lote P3 alterado")
    need(public["sha256_asset"]==source["sha256_asset"] and source["sha256_referencia_publica"]==digest(ROOT/"snapshots/financeiro-conferencia-20261208.json"),"Base comercial divergente")
    rows=compose(public,source,audit);data=payload(public,source,audit,rows)
    need(data["resumo"]["datas_financeiras"]=={"2026-12-08":68,"2026-12-10":136,"sem_cota":6},"Cobertura inesperada "+str(data["resumo"]))
    # Tests: absence of evidence, missing return, changed identity, historical jump.
    sid=next(x["siico"] for x in rows if x["estado"]=="avanco_simulado")
    o=index(public["registros"],"codigo_siico")[sid];n=index(source["registros"],"siico")[sid];f=index(audit["registros"],"siico",136)[sid]
    need(reason(o,n,None,audit["referencia"],public["data_referencia"]) is not None,"Ausencia de evidencia aceita")
    bad=copy.deepcopy(n);bad["registro_fonte"]["rentabilidades"]["dia"]["status"]="historico_insuficiente"
    need(reason(o,bad,f,audit["referencia"],public["data_referencia"]) is not None,"Perda de retorno aceita")
    bad=copy.deepcopy(n);bad["identidade_proposta"]["cnpj_financeiro"]="0"
    need(reason(o,bad,f,audit["referencia"],public["data_referencia"]) is not None,"Identidade indevida aceita")
    bad=copy.deepcopy(f);bad["continuidade"]["saltos"]=[{}]
    need(reason(o,n,bad,audit["referencia"],public["data_referencia"]) is not None,"Salto aceito")
    # All unchanged rows preserve the public financial record byte-for-byte at object level.
    oi=index(public["registros"],"codigo_siico")
    need(all(x["registro_fonte"]==oi[x["siico"]] for x in rows if x["estado"]!="avanco_simulado"),"Referencia preservada alterada")
    folder=a.out/"laboratorio-integracao/previa-seletiva-v933-4/run-48952947120-1"
    pn=folder/"previa-dinamica-v932-9-5.json";write(pn,data)
    manifest={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*FLAGS)}
    manifest.update({"arquivo":pn.name,"sha256":digest(pn)})
    mn=folder/"manifesto-dinamico-v932-9-5.json";write(mn,manifest)
    ptr={**{k:manifest[k] for k in ("versao","referencia_publica","sha256_referencia_publica","sha256_asset","resumo",*FLAGS)},"modo":"previa_experimental","run_id":48952947120,"tentativa":1,"pasta":folder.name,
        "validado_em":"2026-12-12T14:27:56Z","sha256_manifesto":digest(mn),"sha256_payload":digest(pn)}
    write(folder.parent/"atual.json",ptr)
    report={"versao":"933.4","modo":"piloto_financeiro_seletivo","referencia":audit["referencia"],"resumo":data["resumo"],
        "auditoria_financeira":48985455284,"sha256_auditoria":digest(ROOT/"auditoria-p3-v933-3-4.json"),
        "politica":{"ausencias_aceitas":"manter nulo se historico insuficiente; sem cotas artificiais","documentos":"fora da rotina diaria; revisar eventos e identidade quando necessario","ranking":"somente intervalos comparaveis","publicacao_oficial":False},
        "gate":{"liberar":False,"motivos":["Piloto de consulta; falta validar ciclo recorrente, rollback e aprovar publicacao oficial"]},**FLAGS}
    write(folder.parent/"relatorio-v933-4.json",report)
    html=(REPO/"previa-financeira-v932-9-5.html").read_text(encoding="utf-8")
    needle="./laboratorio-integracao/previa-dinamica/"
    need(html.count(needle)==1,"Entrada HTML inesperada")
    html=html.replace(needle,"./laboratorio-integracao/previa-seletiva-v933-4/").replace("Catálogo de Fundos CAIXA · V932.8 experimental","Catálogo de Fundos CAIXA · V933.4 seletiva").replace("PRÉVIA NÃO HOMOLOGADA · ","V933.4 · PRÉVIA SELETIVA NÃO HOMOLOGADA · ").replace("Catálogo CAIXA — prévia integrada","Catálogo CAIXA — prévia seletiva V933.4")
    (a.out/"previa-financeira-v933-4.html").write_text(html,encoding="utf-8")
    print("V933.4",json.dumps(report["resumo"],ensure_ascii=False),flush=True)
if __name__=="__main__":main()
