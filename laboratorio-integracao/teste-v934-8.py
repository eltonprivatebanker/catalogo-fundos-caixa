"""Isolated financial review of 6608, never change commercial terms."""
import copy,csv,json,runpy,sys
from datetime import timedelta
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M,P8=C["M"],C["P8"]
src=Path(sys.argv[1]);read=C["read"];need=M["need"]
ptr=read(ROOT/"publicacao-v934/atual.json")
need(ptr["sha256_payload"]==P8["POLICY"]["origem"]["sha256_payload_publicado"],"Base mudou")
public=C["checked_pointer"](ptr);candidate=read(src/C["PN"]);manifest=read(src/C["MN"])
h=C["sha"](src/C["PN"]);need(h==manifest["sha256"]==P8["POLICY"]["origem"]["sha256_payload_candidato"],"Candidato alterado")
oi=M["index"](public["registros"],"siico");ni=M["index"](candidate["registros"],"siico")
need(len(oi)==210 and oi.keys()==ni.keys() and set(P8["ROWS"])=={"6608"},"Inventario mudou")
s="6608";old,new=oi[s],ni[s];run=49962692644
effective,proof=P8["effective_old"](old,new,run,1,h)
need(effective is not None and proof["tipo"]=="entrada_inicial_estruturado" and C["screen"](effective,new,True) is None,"Triagem")
need(P8["effective_old"](old,new,run,1,"0"*64)==(None,None),"Origem adulterada")
need(P8["effective_old"](old,new,run-1,1,h)==(None,None),"Fonte antiga")
bad=copy.deepcopy(old);bad["registro_fonte"]["cota_data_comum"]="999"
need(P8["effective_old"](bad,new,run,1,h)==(None,None),"Linha anterior adulterada")
bad=copy.deepcopy(new);bad["registro_fonte"]["cota_data_comum"]="999"
need(P8["effective_old"](old,bad,run+1,1,h)==(None,None),"Candidato futuro alterado")
need(P8["effective_old"](old,new,run+1,1,h)[0]==effective,"Nova origem mesma linha")
need(P8["effective_old"](new,new,run+1,1,h)[1]["tipo"]=="recorrente_estruturado","Recorrencia")
with (ROOT/"base-comercial-v932-2/dados_atuais.csv").open(encoding="utf-8-sig") as f:
    commercial=[x for x in csv.DictReader(f) if x["codfundo"]=="6608"]
need(len(commercial)==1 and commercial[0]["Status de Captação"]=="Fechado para captação" and commercial[0]["Carência"]=="Sim" and "2028" in commercial[0]["Fim Carência"],"Cadastro comercial nao preservado")
obs,rates,evidence=C["collect"]([(effective,new)])
series=obs[s];need(C["verify_series"](effective,new,series,rates) is None,"Recoleta estrita")
day=C["iso"](new["data_referencia_financeira"]);altered=copy.deepcopy(series);altered[day]=[series[day][0]+Decimal("0.000001")]
need(C["verify_series"](effective,new,altered,rates)=="cota_anterior_ou_nova_divergente","Cota adulterada")
duplicate=copy.deepcopy(series);duplicate[day].append(series[day][0])
need(C["verify_series"](effective,new,duplicate,rates)=="duplicidade_ou_cota_invalida","Duplicidade")
anchor=copy.deepcopy(new);anchor["registro_fonte"]["asset"]["ancoras"][0]["status"]="divergente"
need(C["verify_series"](effective,anchor,series,rates)=="ancoras_asset_divergentes","Ancora adulterada")
perf=copy.deepcopy(new);perf["registro_fonte"]["rentabilidades"]["dia"]["retorno_pct"]="999"
need(C["verify_series"](effective,perf,series,rates)=="reproducao_divergente:dia","Retorno adulterado")
days=sorted(series);altered=copy.deepcopy(series);mid=days[len(days)//2];altered[mid]=[series[mid][0]*2]
need(C["verify_series"](effective,new,altered,rates)=="salto_historico_revisar","Salto nao autorizado")
rows=[copy.deepcopy(new if sid==s else z) for sid,z in oi.items()]
need({z["siico"] for z,q in zip(oi.values(),rows) if z!=q}=={s},"Preservacao demais")
audit=M["read"](ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
data=M["payload"]({"data_referencia":C["PUBLIC"]},candidate,audit,rows);data["politica_seletiva"]="934.8"
need(data["resumo"]["datas_financeiras"]=={"2026-12-08":33,"2026-12-14":171,"sem_cota":6},"Contagem inesperada")
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
C["write"](out/C["PN"],data)
m={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*C["FLAGS"])}
m.update({"arquivo":C["PN"],"sha256":C["sha"](out/C["PN"])})
C["write"](out/C["MN"],m)
print("V934.8 TESTE SOMENTE",json.dumps(data["resumo"]["datas_financeiras"]),"6608 aprovado; cadastro fechado/carencia preservados")
