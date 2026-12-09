"""V931.3 — aliases cadastrais restritos e diagnóstico de cotas CVM.
Nenhum vínculo é homologado; nenhum dado da interface é alterado.
A presença de cotas não valida automaticamente a identidade financeira.
"""
import argparse, csv, hashlib, json
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from mapa_cadastral_cvm_v931_2 import build, evaluate, projection, active
from coletor_cvm_v926 import download_month, URL

# Impressões digitais de seis campos do relatório V931.2 efetivamente analisado:
# SIICO, CNPJ, nome comercial, razão social, ID de classe e nome CVM.
# Alteração em qualquer campo exige nova revisão. Não são homologações.
ALIASES = {
 "6621":("5787ad40cd2a65a5604dcbb66f9d093297d557bb89a9e9dae119bdbbc1b66214","sufixo legal truncado"),
 "5972":("1b3f2dbfb1205eaf1238b2dd454684e607284d47aebacd8b2bce2d609ef5706f","sufixo legal truncado"),
 "8517":("6d6114cfbe8dd2a53e74a5cbb0e387986099e6b6357a77d00484e6b2dca0a99c","abreviacoes de credito privado"),
 "7877":("7645e74ba6a40bf5cf9fd84ce72632621a2109f4627400061ebee6192653de87","sufixo legal incompleto"),
 "5475":("2f754d6b1f3b61383eef8060cce7496fab6d70e4cf4384b7961e131042bff7de","IBOV/IBOVESPA e sufixo legal com erro"),
 "5970":("1f0427b62968ef4d8849de6c3d36f98bd11ae805df07ab44c414a97de66e5c26","sufixo legal truncado"),
 "6440":("f28c121e006b7c0b0399d4708dfbe2d6d1ecfc829642ad67b2799e9938bccd70","abreviacoes e sufixo legal truncado"),
 "6608":("2555550b93c46a1301b358ebba9a119bf905b6114403ea7a46b5219a143baf30","FIC de classe de FIF e abreviacoes"),
 "6996":("9d94489747f3f48a32c1812625ffda0b3101fd732651ce04d2da50b40cb699be","CORP/CORPORATIVO e abreviacoes"),
 "7874":("2292c527c8e8ccd9a37fcabb77424cceaa5fb18354eed6b919a307f428848650","sufixo legal truncado"),
 "6623":("210605e16a770c874466dfb48b8aa7497f8540345a21022df8e781cb90bb3666","FIC de classe de FIF e abreviacoes"),
 "6518":("f2df263ab0cda282415eeadc8ca3517a2a9b0d3dc7d53d93bb62ba70738100cc","FIC de classe de FIF e abreviacoes"),
 "7875":("a572dc1ed69e9424a4f88d9ab2b2dbeaf4276d8bf096307c61faf88708f92201","IE e FIC de classe de FIF"),
 "6439":("660c4f8234e54436f0f85010d5709c9fd5e83570208fe0bb4993c0741dbba345","sufixo legal incompleto"),
 "7916":("80efbaefc6c37e5fbb23c0d96ea2b3f70632e26fd7f6732cbaf584618cd6707e","sufixo legal truncado"),
 "8500":("0785632131f5e7f9456782bb957385ec219449330c291643f8b61aa8f3d0c40a","FIC de classe de FIF"),
 "5859":("edb2c82170a0329dbdfa9dd49ce1eef0a7db6c2d6ee1f18feda7e1b1aee3d300","FII e sufixo responsabilidade limitada"),
 "7931":("4fac3179e959b1ed64759350cf34ad1e932e91a772217b95c153be1199646e6c","longo prazo e razao social truncada"),
 "6479":("dd64ec88db6d5f3d571e50f825692a15556b148e00aef36d4ac13d8effa4f61a","sufixo legal truncado"),
 "6589":("12e7aaad083bf0a79db120e99db3a88a49f262d5cb89e201d959264857133eb4","FII e sufixo responsabilidade limitada"),
 "7880":("d032bcf0af3c8a1f93827b7f01fc0a425c33f993ae3461687dce47218ea3d654","FIC de classe de FIF e sufixo truncado"),
 "6360":("11da5feb98dea6a2851ed5e5088728a62f127ccabfec2f7ad06a7d48d46eb7d3","FII e sufixo responsabilidade limitada"),
}
# 7938 (mudança LP na razão social) e 5053 (SEBRAE/CAIXA e estrutura)
# ficam em revisão manual. 8512 permanece pré-operacional.

def fingerprint(r, cl):
    v=[r["codigo_siico"],r["cnpj_caixa"],r["nome_caixa"],r["razao_social_caixa"],cl["ID_Registro_Classe"],cl["Denominacao_Social"]]
    return hashlib.sha256(json.dumps(v,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()

def extend(a):
    rows=build(a)
    orig={r["codigo_siico"]:r for r in a["registros"]}
    for i,row in enumerate(rows):
        sid=row["codigo_siico"]
        if row["status"]!="nome_cadastral_residual" or sid not in ALIASES:
            continue
        r=orig[sid]
        candidates=projection(r["classes_cvm"],("ID_Registro_Fundo","ID_Registro_Classe","CNPJ_Classe","Denominacao_Social","Situacao","Tipo_Classe"))
        current=[cl for cl in candidates if cl["CNPJ_Classe"]==r["cnpj_caixa"] and active(cl)]
        if len(current)!=1 or fingerprint(r,current[0])!=ALIASES[sid][0]:
            row["status"]="alias_evidencia_alterada"
            continue
        # Reutiliza integralmente os demais bloqueios de identidade V931.2.
        revised=evaluate({**r,"razao_social_caixa":current[0]["Denominacao_Social"]})
        if not revised["candidato"]:
            continue
        revised["status"]="candidato_alias_explicito"
        revised["evidencias"].update({"razao_social_caixa":r["razao_social_caixa"],"nome_caixa_original":r["nome_caixa"],
            "alias_motivo":ALIASES[sid][1],"alias_sha256":ALIASES[sid][0]})
        rows[i]=revised
    def key(r):
        c=r["candidato"]
        return (c["cnpj_financeiro"],c["id_registro_classe"],c["id_subclasse"])
    counts=Counter(key(r) for r in rows if r["candidato"])
    for r in rows:
        if r["candidato"] and counts[key(r)]>1:
            r["status"]="identidade_financeira_duplicada"
            r["candidato"]=None
    return rows

def inspect(r, series, today):
    c=r["candidato"]
    out={"status":"identidade_pendente","ultima_cota":None,"observacoes":[],"dias_cota_valida":0}
    if not c:
        return out
    if c["tipo_fundo"] not in ("FI","FIF"):
        out["status"]="fonte_especifica_necessaria_"+str(c["tipo_fundo"])
        return out
    # Match exato de ID_SUBCLASSE; jamais usar uma linha de classe como fallback.
    sid=c["id_subclasse"] or ""
    points=[]
    conflicts=[]
    other=0
    for d,values in sorted(series.items()):
        if d>today:
            continue
        same=[q for sub,q in values if sub==sid]
        if not same:
            other+=1
            continue
        if len(same)!=1:
            conflicts.append(d)
            continue
        q=same[0]
        if q is not None and q>0:
            points.append({"data":d,"cota":str(q),"fonte":URL.format(d[:7].replace("-",""))})
    out.update({"dias_cota_valida":len(points),"datas_conflitantes":conflicts,"datas_com_outra_identidade":other})
    if conflicts:
        out["status"]="cotas_conflitantes_revisar"
    elif not points:
        out["status"]="sem_cota_identidade_exata"
    else:
        out["status"]="cotas_localizadas_experimental"
        out["ultima_cota"]=points[-1]
        out["primeira_cota_janela"]=points[0]["data"]
    return out

def self_test():
    from decimal import Decimal
    c={"candidato":{"cnpj_financeiro":"1","id_subclasse":"A","tipo_fundo":"FI"}}
    s={"2026-12-03":{("A",Decimal("1.1")),("B",Decimal("2.2")),("",Decimal("9"))}}
    assert inspect(c,s,"2026-12-04")["ultima_cota"]["cota"]=="1.1"
    assert inspect(c,{"2026-12-03":{("B",Decimal("2.2"))}},"2026-12-04")["status"]=="sem_cota_identidade_exata"
    assert inspect(c,{"2026-12-03":{("A",Decimal("1.1")),("A",Decimal("1.2"))}},"2026-12-04")["status"]=="cotas_conflitantes_revisar"
    assert inspect({"candidato":{**c["candidato"],"tipo_fundo":"FII"}},s,"2026-12-04")["status"]=="fonte_especifica_necessaria_FII"
    assert inspect({"candidato":None},s,"2026-12-04")["status"]=="identidade_pendente"
    assert inspect(c,s,"2026-12-02")["status"]=="sem_cota_identidade_exata"
    print("Autotestes V931.3 OK")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--input",type=Path)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.input:
        p.error("--input obrigatório")
    raw=args.input.read_bytes()
    a=json.loads(raw)
    rows=extend(a)
    ids={r["candidato"]["cnpj_financeiro"] for r in rows if r["candidato"] and r["candidato"]["tipo_fundo"] in ("FI","FIF")}
    today=datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    prev=today.replace(day=1)-timedelta(days=1)
    months=[prev.strftime("%Y%m"),today.strftime("%Y%m")]
    series=defaultdict(lambda:defaultdict(set))
    for month in months:
        print("Consultando informe diario CVM",month,flush=True)
        for c,ds in download_month(month,ids).items():
            for d,values in ds.items():
                series[c][d].update(values)
    for r in rows:
        r["financeiro"]=inspect(r,series.get((r["candidato"] or {}).get("cnpj_financeiro"),{}),today.isoformat())
    summary=dict(Counter(r["status"] for r in rows))
    financial=dict(Counter(r["financeiro"]["status"] for r in rows))
    latest=dict(Counter(r["financeiro"]["ultima_cota"]["data"] for r in rows if r["financeiro"]["ultima_cota"]))
    payload={"versao":"931.3","gerado_em":datetime.now(timezone.utc).isoformat(),"homologado":False,"aplicar":False,"publicar":False,
             "sha256_auditoria_origem":hashlib.sha256(raw).hexdigest(),"sha256_cadastro_cvm":a["sha256_cadastro_cvm"],"sha256_asset":a["sha256_asset"],
             "total":len(rows),"candidatos":sum(r["candidato"] is not None for r in rows),"resumo_identidade":summary,"resumo_financeiro":financial,
             "datas_ultima_cota":latest,"meses_consultados":months,"registros":rows}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf-8")
    fields=["codigo_siico","nome_caixa","cnpj_caixa","status","status_financeiro","id_registro_classe","id_subclasse","data_ultima_cota","ultima_cota","dias_cota_valida"]
    with args.output.with_suffix(".csv").open("w",encoding="utf-8-sig",newline="") as f:
        w=csv.DictWriter(f,fieldnames=fields,delimiter=";")
        w.writeheader()
        for r in rows:
            fin=r["financeiro"]
            q=fin["ultima_cota"] or {}
            joined={**r,**(r["candidato"] or {}),"status_financeiro":fin["status"],"data_ultima_cota":q.get("data",""),"ultima_cota":q.get("cota",""),"dias_cota_valida":fin["dias_cota_valida"]}
            w.writerow({k:joined.get(k,"") for k in fields})
    print(json.dumps({k:v for k,v in payload.items() if k not in ("registros",)},ensure_ascii=False),flush=True)
    print("SUBCLASSES "+json.dumps([{"siico":r["codigo_siico"],"financeiro":r["financeiro"]} for r in rows if (r["candidato"] or {}).get("id_subclasse")],ensure_ascii=False),flush=True)
    print("PENDENCIAS "+json.dumps([{"siico":r["codigo_siico"],"status":r["status"]} for r in rows if not r["candidato"]],ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
