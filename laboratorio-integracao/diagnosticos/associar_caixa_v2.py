"""Teste em sombra da associacao SIPII x CAIXA Asset, sem modificar as fontes."""
import csv,json,re,hashlib,unicodedata
from pathlib import Path
from collections import Counter,defaultdict
from datetime import datetime,timezone
ROOT=Path("laboratorio-integracao")
STOP=set("CAIXA FIC FIF FI FIM FUNDO FUNDOS INVESTIMENTO INVESTIMENTOS FINANCEIRO FINANCEIROS CLASSE CLASSES COTA COTAS DE DA DO DAS DOS EM E A O RESP RESPONSABILIDADE LIMITADA LIMITADO LTDA RL RF RENDA FIXA LP LONGO PRAZO MM MULT MULTIMERCADO TP TITULOS PUBLICOS".split())
ALIASES={"CREDI":"CRED","CREDITO":"CRED","PRIVADO":"PRIV","PRIVADA":"PRIV","QUALI":"QUALIFICADO","QUANT":"QUANTITATIVO","QUANTITATIVA":"QUANTITATIVO","REFERENC":"REF","REFERENCIADO":"REF","REFER":"REF","FUNC":"FUNCIONARIOS","FUNCIONARIO":"FUNCIONARIOS"}
def normal(s):
    s=unicodedata.normalize("NFKD",str(s or "")).encode("ascii","ignore").decode().upper()
    s=s.replace("+"," MAIS ")
    s=re.sub(r"\bE[\s-]+FUNDOS?\b"," EFUNDO ",s)
    return " ".join(re.findall(r"[A-Z0-9]+",s))
def key(s):return tuple(sorted(ALIASES.get(w,w) for w in normal(s).split() if w not in STOP))
def digits(s):return re.sub(r"\D","",str(s or ""))
def code(s):return digits(s).lstrip("0")
def load(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rows(p,sep=","):
    with p.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f,delimiter=sep))
def safe(obj):return obj.get("homologado") is False and obj.get("publicar") is False
def verified(p,d):
    x=load(p)
    if not safe(x) or x["sha256_caixa"]!=d["sha256_caixa"] or x["sha256_triagem"]!=d["sha256_triagem"]:raise ValueError("Relatorio incompatível: "+str(p))
    return x
def selftest():
    assert key("CAIXA BRASIL IMA-B 5+")!=key("CAIXA BRASIL IMA-B 5")
    assert key("CAIXA BRASIL IRF-M 1")!=key("CAIXA BRASIL IRF-M")
    assert key("CAIXA SEGURIDADE II")!=key("CAIXA SEGURIDADE")
    assert key("CAIXA ACOES E-FUNDOS IBOVESPA")!=key("CAIXA ACOES IBOVESPA")
    assert key("CAIXA BRASIL IMA-B 5+") == key("CAIXA BRASIL IMA B 5 MAIS")
def main():
    selftest()
    base=Path("dados_atuais.csv"); asset=Path("fundos.json"); tri=ROOT/"triagem_com_cdi.csv";d=load(ROOT/"diagnostico_execucao.json")
    if d["estado"]!="ok" or not safe(d) or sha(base)!=d["sha256_caixa"] or sha(tri)!=d["sha256_triagem"]:raise ValueError("Triagem não verificada")
    b,t,a=rows(base),rows(tri,";"),load(asset)
    if not isinstance(a,list) or not a or len(b)!=len(t) or any((x["Fundo"],digits(x["CNPJ"]))!=(y["fundo_caixa"],y["cnpj"]) for x,y in zip(b,t)):raise ValueError("Estrutura ou chaves divergentes")
    sim=verified(ROOT/"simulacao_vinculos.json",d);hist=verified(ROOT/"investigacao_referencia.json",d);rest=verified(ROOT/"pendencias_complementares.json",d)
    cv=defaultdict(set)
    for r in t:
        if r["grupo_triagem"]=="prioridade_exata":cv[r["fundo_caixa"]].add((r["cnpj"],"cota_exata"))
    for r in sim["registros"]:
        if r["resultado"]=="recuperado_preliminar" and safe(r) and r.get("aplicar") is False:cv[r["fundo"]].add((r["cnpj_proposto"],"simulacao_cota_exata"))
    for r in hist["registros"]:
        if r["resultado"]=="indicio_cota_preliminar" and safe(r):cv[r["fundo"]].add((r["cnpj"],"indicio_financeiro"))
    for r in rest["registros"]:
        if r["resultado"]=="evidencia_historica_unica_revisar" and safe(r):
            es=[e for e in r["candidatos"] if e.get("comparacao_historica",{}).get("resultado") in ("cota_exata_controle","indicio_cota_preliminar") and e["situacao"]=="Em Funcionamento Normal"]
            if len(es)==1:cv[r["fundo"]].add((es[0]["cnpj_classe"],es[0]["comparacao_historica"]["resultado"]))
    codes=Counter(code(x.get("co_siico")) for x in a)
    output=[]
    for x,y in zip(b,t):
        name=x["Fundo"];old=digits(x["CNPJ"]);k=key(name);n=normal(name)
        exact=[j for j,z in enumerate(a) if n and n==normal(z["no_fundo"])]
        sem=[j for j,z in enumerate(a) if k and k in (key(z["no_fundo"]),key(z.get("no_razao_social")))]
        independent=cv[name];ids={c for c,_ in independent}; financial=[j for j,z in enumerate(a) if digits(z.get("nu_cnpj")) in ids]
        nominal=exact if exact else sem
        if len(ids)>1:state="evidencia_financeira_conflitante";chosen=None
        elif len(nominal)==1 and len(ids)==1 and nominal[0] in financial:state="nome_e_financeiro_concordantes";chosen=nominal[0]
        elif len(nominal)==1 and ids:state="conflito_nome_financeiro";chosen=None
        elif len(nominal)==1:state="somente_nome_revisar";chosen=nominal[0]
        elif len(financial)==1 and (not nominal or financial[0] in nominal):state="evidencia_financeira_revisar";chosen=financial[0]
        elif len(nominal)>1 or len(financial)>1:state="ambiguo";chosen=None
        else:state="sem_vinculo";chosen=None
        def candidate(j):
            z=a[j];return {"nome":z["no_fundo"],"cnpj":digits(z.get("nu_cnpj")),"codigo":code(z.get("co_siico")),"benchmark":z.get("no_benchmark"),"taxa_adm":z.get("pc_taxa_adm_cliente"),"aplicacao_minima":z.get("vr_aplicacao_inicial"),"liquidacao_resgate":z.get("de_pagamento_resgate"),"lamina":z.get("de_link_lamina")}
        selected=candidate(chosen) if chosen is not None else None
        if selected and (not selected["codigo"] or codes[selected["codigo"]]!=1 or len(selected["cnpj"])!=14):state="identificador_asset_ambiguo";selected=None
        output.append({"fundo":name,"cnpj_atual":old,"codigo_atual":code(x["codfundo"]),"benchmark_atual":x["Benchmark Oficial"],"grupo_financeiro":y["grupo_triagem"],"metodo_nominal":"exato" if exact else "semantico" if sem else "nenhum","evidencias_cvm":[{"cnpj":c,"tipo":s} for c,s in sorted(independent)],"resultado":state,"candidato":selected,"alternativas":[candidate(j) for j in sorted(set(nominal+financial))],"homologado":False,"publicar":False,"aplicar":False})
    # A proposta não pode atribuir o mesmo produto comercial a duas linhas.
    used=Counter(r["candidato"]["codigo"] for r in output if r["candidato"])
    for r in output:
        if r["candidato"] and used[r["candidato"]["codigo"]]>1:
            r["resultado"]="colisao_codigo";r["candidato"]=None
    counts=Counter(r["resultado"] for r in output)
    changes=[r for r in output if r["candidato"] and (r["cnpj_atual"]!=r["candidato"]["cnpj"] or r["codigo_atual"]!=r["candidato"]["codigo"])]
    report={"versao":1,"gerado_em":datetime.now(timezone.utc).isoformat(),"sha256_caixa":sha(base),"sha256_triagem":sha(tri),"sha256_asset":sha(asset),"fontes_evidencias":{n:sha(ROOT/n) for n in ("simulacao_vinculos.json","investigacao_referencia.json","pendencias_complementares.json")},"registros_asset":len(a),"total":len(output),"situacoes":dict(counts),"mudancas_candidatas":len(changes),"mudancas_nome_e_financeiro":sum(r["resultado"]=="nome_e_financeiro_concordantes" for r in changes),"homologado":False,"publicar":False,"aplicar":False,"registros":output}
    dest=ROOT/"associacao_v2.json";tmp=dest.with_suffix(".tmp");tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(dest)
    print(json.dumps({k:v for k,v in report.items() if k!="registros"},ensure_ascii=False))
if __name__=="__main__":main()
