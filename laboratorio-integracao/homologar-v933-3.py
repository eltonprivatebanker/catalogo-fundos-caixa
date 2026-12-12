"""V933.3 — matriz de homologação, somente leitura, sem autorização de publicação."""
import csv, io, json, hashlib, sys, urllib.request, unicodedata
from datetime import date,timedelta,datetime,timezone
from pathlib import Path
from collections import Counter,defaultdict
from decimal import Decimal
ROOT=Path(__file__).parent
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
# Transcrição das datas sem pregão, fontes oficiais B3 2025/2026.
CAL_SOURCES=["https://www.b3.com.br/pt_br/noticias/calendario-de-feriados-2025.htm","https://www.b3.com.br/pt_br/noticias/calendario-de-negociacao-da-b3-confira-o-funcionamento-da-bolsa-em-2026.htm"]
CLOSED=set(map(date.fromisoformat,("2025-01-01","2025-03-03","2025-03-04","2025-04-18","2025-04-21","2025-05-01","2025-06-19","2025-11-20","2025-12-24","2025-12-25","2025-12-31","2026-01-01","2026-02-16","2026-02-17","2026-04-03","2026-04-21","2026-05-01","2026-06-04","2026-09-07","2026-10-12","2026-11-02","2026-11-20","2026-12-24","2026-12-25","2026-12-31")))
def require(ok,msg):
    if not ok:raise ValueError(msg)
def norm(v):return "".join(c for c in unicodedata.normalize("NFKD",str(v).lower()) if not unicodedata.combining(c))
def digits(v):return "".join(c for c in str(v or "") if c.isdigit())
def calendar_check(r):
    start=date.fromisoformat(r["inicio_janela"]);end=date.fromisoformat(r["referencia_comum"])
    require(start.year>=2025 and end.year<=2026,"Calendário fora da cobertura revisada")
    expected={start+timedelta(days=i) for i in range((end-start).days+1) if (start+timedelta(days=i)).weekday()<5 and start+timedelta(days=i) not in CLOSED}
    actual={date.fromisoformat(d) for d,v in r["cdi_diario"]}
    require(len(actual)==len(r["cdi_diario"]),"Data CDI duplicada")
    return {"status":"concordante_b3" if actual==expected else "divergencia_calendario","esperadas":len(expected),"observadas":len(actual),"ausentes":sorted(map(str,expected-actual)),"extras":sorted(map(str,actual-expected)),"fontes":CAL_SOURCES,"limite":"Calendário de negociação B3 é referência independente, não certificação do calendário DI/SELIC."}
def event_scan(r,ev):
    # Índice de documentos eventuais; não presume ausência de eventos pela ausência de linhas.
    bycnpj=defaultdict(set)
    for x in r["registros"]:bycnpj[digits(x["cnpj_comercial"])].add(x["siico"])
    for x in ev["registros"]:
        for y in x["cadastro_atual"]:
            for k in ("cnpj_fundo","cnpj_classe"):
                c=digits(y["row"].get(k))
                if len(c)==14:bycnpj[c].add(x["siico"])
    out=defaultdict(list);sources=[]
    for year in (2025,2026):
        url=f"https://dados.cvm.gov.br/dados/FI/DOC/EVENTUAL/DADOS/eventual_fi_{year}.csv"
        with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Catalogo-auditoria/933.3"}),timeout=120) as resp:
            require(resp.geturl().startswith("https://dados.cvm.gov.br/dados/FI/"),"Origem inesperada")
            raw=resp.read(100*1024*1024+1);modified=resp.headers.get("Last-Modified")
        require(len(raw)<=100*1024*1024,"Arquivo excessivo")
        reader=csv.DictReader(io.StringIO(raw.decode("latin-1")),delimiter=";")
        headers={k.strip().lower() for k in reader.fieldnames or []}
        cfields=headers&{"cnpj_fundo","cnpj_classe","cnpj_fundo_classe"}
        require(bool(cfields),"Esquema de CNPJ não reconhecido")
        matched=0;total=0
        for row in reader:
            total+=1
            row={k.strip().lower():v for k,v in row.items() if k}
            hits=set().union(*(bycnpj.get(digits(row.get(k)),set()) for k in cfields))
            if not hits:continue
            matched+=1
            # Guardar todos os documentos correspondentes; decisão exige leitura humana.
            for siico in hits:out[siico].append({"ano_arquivo":year,"metadados":row})
        require(total>0,"Arquivo de eventos vazio")
        sources.append({"url":url,"sha256":hashlib.sha256(raw).hexdigest(),"last_modified":modified,"linhas":total,"linhas_associadas":matched,"colunas":sorted(headers)})
    return out,sources
def gate(criteria):
    return {"liberar":False,"criterios_satisfeitos":sum(c["status"]=="aprovado" for c in criteria),"criterios_total":len(criteria),"impedimentos":[c["id"] for c in criteria if c["status"]!="aprovado"],"motivo":"Somente diagnóstico; aprovação financeira explícita e nova promoção controlada obrigatórias"}
def main():
    r=json.loads(Path(sys.argv[1]).read_text());a=json.loads(Path(sys.argv[2]).read_text());ev=json.loads(Path(sys.argv[3]).read_text())
    require(r["versao"]=="933.2" and a["versao"]=="933.2.1" and ev["versao"]=="933.1.2.1","Versões incompatíveis")
    require(all(x[k] is False for x in (r,a,ev) for k in FLAGS),"Artefato autorizado indevidamente")
    require(hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()==a["sha256_artefato_json"],"Hash da reconstrução divergente")
    require(r["origem"]==a["origem"]==ev["origem"],"Origens divergentes")
    ar={x["siico"]:x for x in a["registros"]};er={x["siico"]:x for x in ev["registros"]}
    require(len(r["registros"])==len(ar)==len(er)==210 and {x["siico"] for x in r["registros"]}==set(ar)==set(er),"Universo divergente")
    policy=json.loads((ROOT/"politica-publicacao-v932-5.json").read_text());require(policy["publicacao_automatica_cvm"] is False,"Política alterada")
    cal=calendar_check(r)
    events,sources=event_scan(r,ev)
    result=[]
    for x in r["registros"]:
        siico=x["siico"];y=ar[siico];e=er[siico];q=x["serie_cvm"]
        jumps=[]
        for (d0,v0),(d1,v1) in zip(q,q[1:]):
            ret=(Decimal(v1)/Decimal(v0)-1)*100
            if abs(ret)>=10:jumps.append({"base":d0,"fim":d1,"retorno_pct":str(ret)})
        ident=x["identidade"]
        result.append({"siico":siico,"nome_caixa":x["nome_caixa"],"cnpj":x["cnpj_comercial"],"identidade":ident,"cadastro":y["status_cadastral"],"continuidade_historica":"pendente_evidencia" if ident else "nao_aplicavel_sem_serie","subclasse_atual":e["subclasse_esperada_encontrada"],"ancoras_asset":e["ancoras"],"divergencias_previa":[d for d in a["divergencias"] if d["siico"]==siico],"saltos_triagem_10pct":jumps,"documentos_eventuais":events[siico],"eventos_status":"revisar_documentos" if events[siico] else "sem_documento_localizado_na_coleta","periodos_disponiveis":[p for p,v in y["referencia_comum_calculos"].items() if v["status"]=="calculado_preliminar"],**FLAGS})
    math_ok=all(set(v)<= {"reproduzido","ambos_indisponiveis"} and sum(v.values())==840 for v in a["resumo"]["reauditoria"].values())
    criteria=[
      {"id":"integridade_origem","status":"aprovado"},
      {"id":"matematica_independente","status":"aprovado" if math_ok else "bloqueado"},
      {"id":"calendario_b3","status":"aprovado" if cal["status"]=="concordante_b3" else "bloqueado"},
      {"id":"calendario_di_oficial","status":"pendente","evidencia":"Confirmar diferenças específicas de mercado e completude DI"},
      {"id":"vinculos_historicos","status":"pendente","evidencia":"Comprovar continuidade e equivalência comercial para cada identidade"},
      {"id":"excecoes_historicas","status":"pendente","evidencia":"28 âncoras Asset e 3 diferenças diárias da prévia"},
      {"id":"eventos_extraordinarios","status":"pendente","evidencia":"Triagem de metadados e saltos; leitura dos documentos e decisão por evento"},
      {"id":"excecoes_sem_cota","status":"pendente","evidencia":"Aprovar exclusões e tratamento próprio dos FIIs"},
      {"id":"documentos_comerciais","status":"pendente","evidencia":"Validar lâminas e informações de contratação"},
      {"id":"regressao_candidato_publicacao","status":"pendente","evidencia":"Testar candidato final desktop/mobile e rollback"},
      {"id":"aprovacao_financeira_explicita","status":"pendente"}
    ]
    summary={"total":len(result),"cadastro":dict(Counter(x["cadastro"] for x in result)),"ancoras_asset":sum(len(x["ancoras_asset"]) for x in result),"divergencias_previa":len(a["divergencias"]),"produtos_com_documentos":sum(bool(x["documentos_eventuais"]) for x in result),"associacoes_documentais":sum(len(x["documentos_eventuais"]) for x in result),"produtos_com_saltos":sum(bool(x["saltos_triagem_10pct"]) for x in result),"saltos":sum(len(x["saltos_triagem_10pct"]) for x in result)}
    print(json.dumps({"versao":"933.3","modo":"pre_homologacao","origem":r["origem"],"resumo":summary,"calendario":cal,"fontes_eventos":sources,"criterios":criteria,"gate":gate(criteria),"registros":result,**FLAGS},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
