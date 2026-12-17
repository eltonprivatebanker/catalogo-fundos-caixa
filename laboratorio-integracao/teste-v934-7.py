"""Isolated checks against the genuine 14/12 source. No pointer writes."""
import copy,json,runpy,sys
from datetime import date,timedelta
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M,P1=C["M"],C["P7"]
src=Path(sys.argv[1]);read=C["read"];need=M["need"]
ptr=read(ROOT/"publicacao-v934/atual.json")
need(ptr["sha256_payload"]==P1["POLICY"]["origem"]["sha256_publicado"],"Base mudou")
public=C["checked_pointer"](ptr);candidate=read(src/C["PN"]);manifest=read(src/C["MN"])
h=C["sha"](src/C["PN"]);need(h==manifest["sha256"]==P1["POLICY"]["origem"]["sha256_candidato"],"Candidato alterado")
oi=M["index"](public["registros"],"siico");ni=M["index"](candidate["registros"],"siico");pairs={}
need(len(oi)==210 and oi.keys()==ni.keys(),"Inventario mudou")
for sid in P1["ROWS"]:
    old,new=oi[sid],ni[sid]
    effective,proof=P1["effective_old"](old,new,49960902927,1,h)
    need(effective is not None and proof["tipo"]=="entrada_inicial_salto_confirmado" and C["screen"](effective,new,True) is None,"Triagem "+sid)
    need(P1["effective_old"](old,new,49960902927,1,"0"*64)==(None,None),"Origem adulterada")
    bad=copy.deepcopy(old);bad["registro_fonte"]["cota_data_comum"]="999"
    need(P1["effective_old"](bad,new,49960902927,1,h)==(None,None),"Linha anterior adulterada")
    pairs[sid]=(effective,new)
obs,rates,evidence=C["collect"](list(pairs.values()))
for sid,(old,new) in pairs.items():
    series=obs[sid];need(C["verify_series"](old,new,series,rates) is None,"Recoletta estrita "+sid)
    e=P1["ROWS"][sid]["evento"];a,b=map(date.fromisoformat,(e["base"],e["fim"]))
    quotes={d:v[0] for d,v in series.items()}
    need(P1["historical_check"](old,new,quotes)==(None,[e]),"Evidencia individual "+sid)
    altered=copy.deepcopy(series);altered[b]=[series[b][0]+Decimal("0.000001")]
    need(C["verify_series"](old,new,altered,rates)=="cota_salto_confirmado_divergente","Cota alterada "+sid)
    duplicate=copy.deepcopy(series);duplicate[b].append(series[b][0])
    need(C["verify_series"](old,new,duplicate,rates)=="duplicidade_ou_cota_invalida","Duplicidade "+sid)
    # Add a different historical event in the same fund. It cannot be authorized.
    prior2=a-timedelta(days=1)
    need(P1["historical_check"](old,new,{prior2:quotes[a]*2,a:quotes[a],b:quotes[b]})[0]=="salto_historico_revisar","Salto adicional")
    another=copy.deepcopy(old);another["siico"]="99999"
    need(P1["historical_check"](another,new,{a:quotes[a],b:quotes[b]})[0]=="salto_historico_revisar","Outro fundo")
    wrong=copy.deepcopy(new);wrong["registro_fonte"]["candidato"]["cnpj_financeiro"]="00000000000000"
    need(P1["historical_check"](old,wrong,{a:quotes[a],b:quotes[b]})[0]=="salto_historico_revisar","Outra identidade")
    anchor=copy.deepcopy(new);anchor["registro_fonte"]["asset"]["ancoras"][0]["status"]="divergente"
    need(C["verify_series"](old,anchor,series,rates)=="ancoras_asset_divergentes","Ancora divergente")
    perf=copy.deepcopy(new);perf["registro_fonte"]["rentabilidades"]["dia"]["retorno_pct"]="999"
    need(C["verify_series"](old,perf,series,rates)=="reproducao_divergente:dia","Retorno adulterado")
    print(sid,"cota anterior",e["cota_base"],"cota salto",e["cota_fim"],"validacao estrita OK")
rows=[copy.deepcopy(ni[s] if s in pairs else o) for s,o in oi.items()]
need({o["siico"] for o,n in zip(oi.values(),rows) if o!=n}==set(pairs),"Preservacao dos demais")
gs=M["groups"](rows);need(len({(g["periodo"],g["fim"]) for g in gs})==len(gs),"Intervalos")
audit=M["read"](ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
data=M["payload"]({"data_referencia":C["PUBLIC"]},candidate,audit,rows);data["politica_seletiva"]="934.7"
need(data["resumo"]["datas_financeiras"]=={"2026-12-08":34,"2026-12-14":170,"sem_cota":6},"Contagem inesperada")
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
C["write"](out/C["PN"],data)
m={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*C["FLAGS"])}
m.update({"arquivo":C["PN"],"sha256":C["sha"](out/C["PN"])})
C["write"](out/C["MN"],m)
print("V934.7 TESTE SOMENTE",json.dumps(data["resumo"]["datas_financeiras"]))
