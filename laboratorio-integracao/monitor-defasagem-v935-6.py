"""V935.6: fila de reavaliação pontual, sem alteração de dados publicados.
Reusa a auditoria V935.4 e o artefato financeiro autenticado do mesmo ciclo.
A recoleta nominal é diagnóstica; não substitui a série integral, CDI, políticas
de exceção ou autorização individual do motor seletivo existente.
"""
import argparse
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal, localcontext
import hashlib
import json
from pathlib import Path
import runpy
import sys
from zipfile import ZipFile

FLAGS = dict(homologado=False, publicar=False, aplicar=False)
PERIODS = ("dia", "mes", "ano", "12m")
TOL = Decimal("0.0000001")
HERE = Path(__file__).resolve().parent

def need(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def read(p):
    return json.loads(p.read_bytes())

def locked(doc):
    need(all(doc.get(k) is False for k in FLAGS), "Flags experimentais divergentes")

def idx(rows, field):
    out = {str(r[field]): r for r in rows}
    need(len(out) == len(rows), f"Duplicidade {field}")
    return out

def dec(v):
    x = Decimal(str(v))
    need(x.is_finite(), "Decimal não finito")
    return x

def positive(v):
    x = dec(v)
    need(x > 0, "Cota não positiva")
    return x

def point_key(cnpj, sub, day):
    need(len(cnpj) == 14 and cnpj.isdigit() and date.fromisoformat(day).isoformat() == day, "Identidade/data inválida")
    return cnpj, sub or "", day

def prepare(root, zip_path, audit_path, only=None):
    audit = runpy.run_path(str(audit_path))["audit"](root)
    cvm_dir = root / "conferencia-cvm-dados"
    run, attempt = audit["run"], audit["tentativa"]
    snap = read(cvm_dir / f"run-{run}-{attempt}.json")
    quotes = read(cvm_dir / f"cotas-pontuais-run-{run}-{attempt}.json")
    cycle = read(root / "laboratorio-integracao/previa-seletiva-v933-4/ultimo-ciclo-v933-5.json")
    raw = zip_path.read_bytes()
    need(digest(raw) == snap["sha256_artefato"] == quotes["sha256_artefato"], "Artefato diferente do snapshot")
    with ZipFile(zip_path) as z:
        need(len(z.namelist()) == len(set(z.namelist())), "Membros ZIP duplicados")
        reg = json.loads(z.read("registro-v932-5.json"))
        candidate = json.loads(z.read("candidato.json"))
        manifest = json.loads(z.read("manifesto-dinamico-v932-9-5.json"))
        preview_raw = z.read("previa-dinamica-v932-9-5.json")
        preview = json.loads(preview_raw)
    need((reg["run_id"],reg["tentativa"]) == (run,attempt) and reg["rotina"] == "cvm" and reg["resultado_tecnico"] == "success" and all(reg[k] is False for k in ("publicou","publicacao_autorizada","homologado")), "Origem inválida")
    for doc in (candidate, manifest, preview):
        locked(doc)
    need(digest(preview_raw) == manifest["sha256"] == cycle["sha256_payload_origem"] and manifest["resumo"] == preview["resumo"], "Prévia de origem divergente")
    need(candidate["sha256_asset"] == quotes["sha256_asset"] == preview["sha256_asset"] == manifest["sha256_asset"], "Asset divergente")
    need(candidate["data_referencia"] == snap["referencia"], "Referência do candidato divergente")
    raw_rows = idx(candidate["registros"], "codigo_siico")
    snap_rows = idx(snap["rows"], "siico")
    q_rows = idx(quotes["registros"], "siico")
    need(raw_rows.keys() == snap_rows.keys(), "Inventário divergente")
    priority = root / "laboratorio-integracao/relatorio-saltos-v935-5-recoleta.json"
    old = read(priority)
    locked(old)
    history = idx(old["registros"], "siico")
    selected = {r["siico"] for r in audit["registros"]}
    need(only is None or only in selected, "SIART não está na fila de defasados")
    pending = []
    points = set()
    for row in audit["registros"]:
        sid = row["siico"]
        if only and only != sid:
            continue
        c, s, q = raw_rows[sid], snap_rows[sid], q_rows[sid]
        locked(c)
        ident = c.get("candidato") or {}
        sub = ident.get("id_subclasse") or ""
        cnpj = row["cnpj"]
        need(c["cnpj_caixa"] == cnpj == ident.get("cnpj_financeiro") == q["cnpj"] and sub == q["subclasse"], f"Identidade divergente {sid}")
        need(c["nome_caixa"] == row["nome"] == s["nome"], f"Nome divergente {sid}")
        end = q["data"]
        current = point_key(cnpj,sub,end)
        need(c["financeiro"]["ultima_cota"]["data"] == end and positive(c["cota_data_comum"]) == positive(c["financeiro"]["ultima_cota"]["cota"]) == positive(q["cota"]), f"Cota candidata divergente {sid}")
        points.add(current)
        anchors = []
        for a in c["asset"]["ancoras"]:
            if a["status"] != "divergente": continue
            need(positive(a["asset"]) != positive(a["cvm"]), f"Âncora flag divergente {sid}")
            k = point_key(cnpj,sub,a["data"])
            points.add(k)
            anchors.append({**a, "chave": k})
        need(len(anchors)==row["ancoras_divergentes"], f"Âncoras não sincronizadas {sid}")
        periods = {}
        for p in PERIODS:
            r = c["rentabilidades"][p]
            expected = s["retornos"][p]
            if r["status"] == "calculado_preliminar":
                need(r["fim"] == end and expected is not None and dec(r["retorno_pct"]) == dec(expected), f"Retorno divergente {sid}/{p}")
                need(date.fromisoformat(r["base"]) < date.fromisoformat(end), f"Intervalo inválido {sid}/{p}")
                k = point_key(cnpj,sub,r["base"])
                points.add(k)
                periods[p] = {"status_origem":r["status"],"base":r["base"],"fim":end,"retorno_origem":r["retorno_pct"],"chave_base":k}
            else:
                need(expected is None, f"Período sem base divergente {sid}/{p}")
                periods[p] = {"status_origem":r["status"],"base":r.get("base"),"fim":end,"retorno_origem":None}
        h = history.get(sid)
        if h:
            need(h["cnpj"]==cnpj and h["subclasse"]==sub, f"Identidade histórica divergente {sid}")
        pending.append({"siico":sid,"nome":row["nome"],"cnpj":cnpj,"subclasse":sub,
                        "data_cota":end,"data_rentabilidade":row["data_rentabilidade"],"grupo":row["grupo"],
                        "resultado_motor":row["resultado_ciclo"],"pendencias_fila":row["pendencias_fila"],
                        "cota_origem":q["cota"],"chave_atual":current,"ancoras":anchors,"periodos":periods,
                        "historico_saltos":h["pares"] if h else [],"documento":h["documento"] if h else None})
    return audit, pending, points

def recoletar(points, root):
    sys.path.insert(0,str(root/"laboratorio-integracao"))
    cvm = runpy.run_path(str(root/"laboratorio-integracao/conferir-cvm-v933-1-2.py"))
    found = defaultdict(list)
    sources = []
    for month in sorted({k[2][:7].replace("-","") for k in points}):
        z,meta = cvm["download"](cvm["BASE"]+"DOC/INF_DIARIO/DADOS/inf_diario_fi_"+month+".zip")
        sources.append(meta)
        with z:
            for member in z.namelist():
                if not member.lower().endswith(".csv"): continue
                for row in cvm["rows"](z,member):
                    k = (cvm["digits"](cvm["value"](row,"cnpj_fundo_classe","cnpj_fundo")),
                         cvm["value"](row,"id_subclasse") or "",cvm["value"](row,"dt_comptc"))
                    if k in points:
                        try: value=positive(cvm["value"](row,"vl_quota"))
                        except (ValueError,ArithmeticError,TypeError): value=None
                        found[k].append(value)
    return found,sources

def single(found,k):
    values = found.get(k,[])
    if not values: return None,"ausente"
    if len(values)!=1: return None,"duplicada"
    if values[0] is None: return None,"invalida"
    return values[0],"observada"

def evaluate(row, found):
    """Reavalia exclusivamente a linha; não concede autorização de publicação."""
    cur, cs = single(found,row["chave_atual"])
    current_ok = cs=="observada" and cur==positive(row["cota_origem"])
    ac = []
    for a in row["ancoras"]:
        c, status=single(found,a["chave"])
        if status=="observada":
            status = "coincide_asset" if c==positive(a["asset"]) else "divergencia_confirmada" if c==positive(a["cvm"]) else "cvm_revisada_a_conferir"
        ac.append({k:v for k,v in a.items() if k!="chave"}|{"recoleta_cvm":str(c) if c is not None else None,"resultado":status})
    periods={}
    for p,r in row["periodos"].items():
        base={k:v for k,v in r.items() if k!="chave_base"}
        if r["status_origem"]!="calculado_preliminar":
            periods[p]=base|{"resultado":"ausencia_preservada"}
            continue
        b,bs=single(found,r["chave_base"])
        if not current_ok: result="cota_final_nao_confirmada";val=None
        elif bs!="observada": result="base_"+bs;val=None
        else:
            with localcontext() as ctx:
                ctx.prec=40
                val=(cur/b-1)*100
            result="extremos_reproduzidos" if abs(val-dec(r["retorno_origem"]))<=TOL else "retorno_divergente"
        periods[p]=base|{"resultado":result,"cota_base_recoletada":str(b) if b is not None else None,"retorno_nominal_recalculado":str(val) if val is not None else None}
    pend=[]
    if not current_ok: pend.append("cota_final_nao_confirmada")
    if any(v["resultado"] not in ("extremos_reproduzidos","ausencia_preservada") for v in periods.values()): pend.append("extremos_retornos_nao_reproduzidos")
    if any(v["resultado"]!="coincide_asset" for v in ac): pend.append("ancoras_a_reconciliar")
    if any(p["resultado"] not in ("coincide_asset","coincide_anbima_observado") for p in row["historico_saltos"]): pend.append("saltos_historicos_pendentes")
    if row["documento"] and row["documento"]["estado"]!="revisado_sem_comprovar_salto": pend.append("documento_a_esclarecer")
    # A fonte pontual nunca substitui a conferência completa. A fila indica
    # prioridade, não inclui novos SIART no lote autorizado.
    pend += ["revalidacao_integral_serie_e_cdi","validacao_documental_e_politica_individual"]
    if row["resultado_motor"]=="fora_lote_P3": pend.append("fora_lote_autorizado")
    state="revisar_cota_ou_retorno" if any(x in pend for x in ("cota_final_nao_confirmada","extremos_retornos_nao_reproduzidos")) else "aguardar_evidencia_complementar" if any(x in pend for x in ("ancoras_a_reconciliar","saltos_historicos_pendentes","documento_a_esclarecer")) else "encaminhar_revalidacao_integral"
    return {k:v for k,v in row.items() if k not in ("chave_atual","ancoras","periodos")}|{
        "cota_recoletada":str(cur) if cur is not None else None,"cota_confirmada":current_ok,
        "ancoras":ac,"periodos":periods,"estado_fila":state,"pendencias":pend,
        "decisao":"preservar_referencia_publicada",**FLAGS}

def report(audit, rows, sources, only=None):
    return {"versao":"935.6","modo":"fila_diagnostica_sem_publicacao",**FLAGS,"run":audit["run"],"tentativa":audit["tentativa"],"referencia_cvm":audit["referencia_cvm"],
            "sha256_cotas":audit["sha256_cotas"],"sha256_financeiro_publicado":audit["sha256_financeiro_publicado"],
            "inventario":{"total":audit["total"],"alinhados":audit["alinhados"],"defasados":audit["defasados"],"sem_cota":audit["sem_cota"]},
            "filtro_siart":only,"resumo":{"avaliados":len(rows),"cotas_finais_confirmadas":sum(r["cota_confirmada"] for r in rows),
            "ancoras":dict(Counter(a["resultado"] for r in rows for a in r["ancoras"])),
            "ancoras_por_data":dict(Counter(a["data"] for r in rows for a in r["ancoras"])),
            "periodos":dict(Counter(p["resultado"] for r in rows for p in r["periodos"].values())),
            "estados":dict(Counter(r["estado_fila"] for r in rows)),"promocoes":0},"fontes_cvm":sources,"registros":rows}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo",type=Path,default=HERE.parent)
    p.add_argument("--artefato",type=Path,required=True)
    p.add_argument("--siart")
    p.add_argument("--saida",type=Path,required=True)
    a=p.parse_args()
    audit, rows, points=prepare(a.repo,a.artefato,HERE/"auditar-defasagem-v935-4.py",a.siart)
    found,sources=recoletar(points,a.repo) if points else ({},[])
    result=report(audit,[evaluate(r,found) for r in rows],sources,a.siart)
    a.saida.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("V935.6",json.dumps(result["resumo"],ensure_ascii=False),flush=True)

if __name__=="__main__": main()
