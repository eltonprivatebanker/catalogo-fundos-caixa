"""Teste nominal de 7877 com evidencia ANBIMA, sem publicar."""
import copy,json,runpy,sys
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"));M=C["M"];P=C["P10"];need=M["need"];read=C["read"]
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
ptr=read(ROOT/"publicacao-v934/atual.json")
need(ptr["sha256_payload"]=="2b7ff5362680abe91516f987c9bb0a8f3898dd37192f95a15a9b9f453cbbe392","Base mudou")
public=C["checked_pointer"](ptr);source=read(src/C["PN"]);m=read(src/C["MN"]);h=C["sha"](src/C["PN"])
need(h==m["sha256"]==P["POLICY"]["origem"]["sha256_payload"],"Fonte alterada")
oi=M["index"](public["registros"],"siico");ni=M["index"](source["registros"],"siico");need(len(oi)==210 and oi.keys()==ni.keys(),"Inventario")
s="7877";old=oi[s];run=49968168782
new=P["candidate"](old,ni[s],src,run,1,h);need(new is not None,"Reconstrucao")
effective,proof=P["effective_old"](old,new,run,1,h);need(effective is not None and proof["tipo"]=="entrada_inicial_ancora","Autorizacao")
need(C["screen"](effective,new,True) is None,"Triagem")
need(P["candidate"](old,ni[s],src,run,1,"0"*64) is None,"Origem adulterada")
bad=copy.deepcopy(old);bad["registro_fonte"]["cota_data_comum"]="999"
need(P["effective_old"](bad,new,run,1,h)==(None,None),"Linha anterior adulterada")
bad=copy.deepcopy(new);bad["registro_fonte"]["evidencias"]["alias_sha256"]="0"*64
need(P["effective_old"](old,bad,run,1,h)==(None,None),"Alias adulterado")
need(P["effective_old"](new,new,run+1,1,h)[1]["tipo"]=="recorrente_ancora","Recorrencia")
obs,rates,evidence=C["collect"]([(effective,new)]);series=obs[s]
need(C["verify_series"](effective,new,series,rates) is None,"Reproducao independente")
bad=copy.deepcopy(new);del bad["reconciliacao_ancora_v935"]
need(C["verify_series"](effective,bad,series,rates)=="ancoras_asset_divergentes","Ausencia de prova aceita")
bad=copy.deepcopy(new);bad["reconciliacao_ancora_v935"]["cvm"]="999"
need(C["verify_series"](effective,bad,series,rates)=="ancoras_asset_divergentes","Evidencia adulterada")
bad=copy.deepcopy(new);bad["registro_fonte"]["asset"]["ancoras"][1]["status"]="divergente"
need(C["verify_series"](effective,bad,series,rates)=="ancoras_asset_divergentes","Segunda divergencia aceita")
day=C["iso"]("2026-11-17");bad=copy.deepcopy(series);bad[day]=[series[day][0]+Decimal("0.000001")]
need(C["verify_series"](effective,new,bad,rates)=="ancoras_asset_divergentes","Cota historica adulterada")
day=C["iso"]("2026-12-14");bad=copy.deepcopy(series);bad[day].append(series[day][0])
need(C["verify_series"](effective,new,bad,rates)=="duplicidade_ou_cota_invalida","Duplicidade aceita")
bad=copy.deepcopy(new);bad["registro_fonte"]["rentabilidades"]["mes"]["retorno_pct"]="999"
need(C["verify_series"](effective,bad,series,rates)=="reproducao_divergente:mes","Retorno adulterado")
rows=[copy.deepcopy(new if k==s else x) for k,x in oi.items()];need(sum(a!=b for a,b in zip(oi.values(),rows))==1,"Outros fundos alterados")
audit=M["read"](ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
data=M["payload"]({"data_referencia":C["PUBLIC"]},source,audit,rows);data["politica_seletiva"]="935.0"
need(data["resumo"]["datas_financeiras"]=={"2026-12-08":31,"2026-12-14":173,"sem_cota":6},"Contagem inesperada")
C["write"](out/C["PN"],data)
m={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*C["FLAGS"])}
m.update({"arquivo":C["PN"],"sha256":C["sha"](out/C["PN"])})
C["write"](out/C["MN"],m)
C["write"](out/"prova-v935.json",{"evidencia":evidence,"autorizacao":proof,"resumo":data["resumo"]["datas_financeiras"],"homologado":False,"publicar":False,"aplicar":False})
print("V935.0 TESTE APROVADO",json.dumps(data["resumo"]["datas_financeiras"]))
