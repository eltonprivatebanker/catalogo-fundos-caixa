"""Auditoria isolada, sem alteração de política de produção ou homologação."""
import copy,csv,hashlib,io,json,re,runpy,subprocess,sys
from decimal import Decimal
from pathlib import Path
ROOT=Path(__file__).resolve().parent
C=runpy.run_path(str(ROOT/"ciclo-seletivo-v933-5.py"))
M=C["M"];need=M["need"];read=C["read"]
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
ptr=read(ROOT/"publicacao-v934/atual.json")
need(ptr["sha256_payload"]=="144c3b81249842f5018fded27a2e154d224be256d96a6d290a425bf2a979275a","Base mudou")
public=C["checked_pointer"](ptr)
candidate=read(src/C["PN"]);manifest=read(src/C["MN"])
need(C["sha"](src/C["PN"])==manifest["sha256"]=="a3d6ff63d0c7366cf82086679e844a0da4edda06e143ca27f697195a2b6a8ec2","Origem mudou")
raw=read(src/"candidato.json");rec=read(src/"reconciliacao-cadastral-v932-9-2.json")
oi=M["index"](public["registros"],"siico");ri=M["index"](raw["registros"],"codigo_siico");ci=M["index"](rec["registros"],"siico")
need(len(oi)==210 and oi.keys()==ri.keys()==ci.keys(),"Inventario alterado")
ids=set("5490 5911 5954 6475 6479 6518 6535 7874 7875 7877 7880 7931 7940 7978 7987 7990 7991 7992 7999".split())
commit="6ad58294c98574796b9b9e5b3d9b631020bfd851";fname="sipii_caixa_20261118.csv";blob="61a7fd8f17c2a428b66d6fd10d71e1a9d9402a5a"
b=subprocess.check_output(["git","show",commit+":"+fname])
need(hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==blob,"Arquivo historico alterado")
rows=list(csv.DictReader(io.StringIO(b.decode("utf-8-sig"))))
def quote_proof(s,row,arch):
    anchors=[x for x in row["asset"]["ancoras"] if x["status"]=="divergente"]
    if len(anchors)!=1:return False
    a=anchors[0]
    return (s=="5490" and row["cnpj_caixa"]=="03737200000110" and
        a=={"data":"2026-11-17","asset":"5.47629376","cvm":"5.482306520000","status":"divergente"} and
        arch["codfundo"]==s and re.sub(r"\D","",arch["CNPJ"])==row["cnpj_caixa"] and
        arch["Data Base Consulta"]==arch["Data Rentabilidade Ref"]=="17/11/2026" and
        arch["Fallback Rentabilidade"]==arch["Alerta Rentabilidade Defasada"]=="Não" and
        arch["Dias Úteis Fallback"]=="0" and Decimal(arch["Cota (R$)"].replace(".","").replace(",","."))==Decimal(a["cvm"]))
audit=[]
for s in sorted(ids):
    z=ri[s];a=next(x for x in z["asset"]["ancoras"] if x["data"]=="2026-11-17")
    ar=[x for x in rows if x["codfundo"]==s];need(len(ar)<=1,"Duplicidade arquivo")
    arch=ar[0] if ar else None
    match=bool(arch and arch["Data Rentabilidade Ref"]=="17/11/2026" and re.sub(r"\D","",arch["CNPJ"])==z["cnpj_caixa"] and Decimal(arch["Cota (R$)"].replace(".","").replace(",","."))==Decimal(a["cvm"]))
    audit.append({"siico":s,"cnpj":z["cnpj_caixa"],"nome":z["nome_caixa"],"asset":a["asset"],"cvm":a["cvm"],"tabela_publica_arquivada":arch["Cota (R$)"] if arch else None,"coincidencia":match,"resultado":"recoleta_isolada" if match else "preservar"})
need([x["siico"] for x in audit if x["coincidencia"]]==["5490"],"Escopo mudou")
s="5490";old=oi[s];z=ri[s];r=ci[s];arch=next(x for x in rows if x["codfundo"]==s)
need(quote_proof(s,z,arch),"Evidencia insuficiente")
for k,v in [("CNPJ","00"),("Cota (R$)","5,48230653"),("Data Rentabilidade Ref","16/11/2026"),("Fallback Rentabilidade","Sim")]:
    bad={**arch,k:v};need(not quote_proof(s,z,bad),"Teste prova adulterada")
need(r["evidencia_revalidada"] and r["status"]=="revisao_financeira" and r["ancoras_exatas_distintas"]==4 and r["ancoras_divergentes"]==1 and r["identidade_anterior"]==old["registro_fonte"]["candidato"]==z["candidato"],"Identidade divergente")
need(all(r["identidade_anterior"][k]==r["identidade_proposta"][k] for k in ("cnpj_financeiro","id_registro_classe","id_subclasse","tipo_fundo","tipo_classe")),"Classe alterada")
need(r["identidade_anterior"]["id_registro_fundo"]=="29848" and r["identidade_proposta"]["id_registro_fundo"]=="29881","ID alterado")
need(raw["data_referencia"]==r["data_cota"]==z["financeiro"]["ultima_cota"]["data"]=="2026-12-14","Referencia divergente")
effective=copy.deepcopy(old);effective["identidade_proposta"]=r["identidade_anterior"]
new={**old,"estado":"avanco_simulado","motivo":None,"data_snapshot_origem":raw["data_referencia"],"data_referencia_financeira":raw["data_referencia"],"cota_publica_reproduzida":old["registro_fonte"]["cota_data_comum"],"identidade_proposta":r["identidade_proposta"],"registro_fonte":z}
need(C["screen"](effective,new,True) is None,"Triagem")
obs,rates,evidence=C["collect"]([(effective,new)]);series=obs[s]
need(C["verify_series"](effective,new,series,rates)=="ancoras_asset_divergentes","Trava original mudou")
# Reconcile only a temporary copy for this audit, keeping both original values in the report.
def checked(n,ser,rt,archive):
    if not quote_proof(s,n["registro_fonte"],archive):return "prova_invalida"
    d=C["iso"]("2026-11-17")
    if ser.get(d)!=[Decimal("5.48230652")]:return "cvm_17_11_divergente"
    tmp=copy.deepcopy(n)
    a=next(x for x in tmp["registro_fonte"]["asset"]["ancoras"] if x["data"]=="2026-11-17")
    a["asset"]=a["cvm"];a["status"]="exata"
    return C["verify_series"](effective,tmp,ser,rt)
need(checked(new,series,rates,arch) is None,"Recoleta estrita")
day=C["iso"](new["data_referencia_financeira"]);altered=copy.deepcopy(series);altered[day]=[series[day][0]+Decimal("0.000001")]
need(checked(new,altered,rates,arch)=="cota_anterior_ou_nova_divergente","Cota adulterada")
duplicate=copy.deepcopy(series);duplicate[day].append(series[day][0])
need(checked(new,duplicate,rates,arch)=="duplicidade_ou_cota_invalida","Duplicidade")
bad=copy.deepcopy(new);bad["registro_fonte"]["asset"]["ancoras"][1]["status"]="divergente"
need(checked(bad,series,rates,arch)=="prova_invalida","Segunda divergencia indevidamente aceita")
bad=copy.deepcopy(new);bad["registro_fonte"]["rentabilidades"]["mes"]["retorno_pct"]="999"
need(checked(bad,series,rates,arch)=="reproducao_divergente:mes","Retorno adulterado")
days=sorted(series);badseries=copy.deepcopy(series);badseries[days[len(days)//2]]=[series[days[len(days)//2]][0]*2]
need(checked(new,badseries,rates,arch)=="salto_historico_revisar","Salto nao autorizado")
new["reconciliacao_ancora_v934_9"]={"data":"2026-11-17","asset_original":"5.47629376","cvm":"5.482306520000","tabela_publica":"5.48230652","commit":commit,"blob":blob,"arquivo":fname,"homologado":False}
lst=[new if sid==s else item for sid,item in oi.items()]
need(sum(a!=b for a,b in zip(oi.values(),lst))==1,"Outros fundos alterados")
au=M["read"](ROOT/"auditoria-p3-v933-3-4.json",blob="6928426780496e7070ce2e3dc74bc5a5f0ff2ea5")
data=M["payload"]({"data_referencia":C["PUBLIC"]},candidate,au,lst);data["politica_seletiva"]="934.9-auditoria"
need(data["resumo"]["datas_financeiras"]=={"2026-12-08":32,"2026-12-14":172,"sem_cota":6},"Contagem inesperada")
C["write"](out/C["PN"],data)
m={k:data[k] for k in ("versao","modo","referencia_publica","sha256_referencia_publica","sha256_asset","sha256_simulacao","resumo",*C["FLAGS"])}
m.update({"arquivo":C["PN"],"sha256":C["sha"](out/C["PN"])})
C["write"](out/C["MN"],m)
C["write"](out/"auditoria-v934-9.json",{"versao":"934.9","registros":audit,"evidencias":evidence,"reconciliacao":new["reconciliacao_ancora_v934_9"],"cota_candidata":z["cota_data_comum"],"resumo":data["resumo"]["datas_financeiras"],"homologado":False,"publicar":False,"aplicar":False})
print("V934.9 AUDITORIA ISOLADA",json.dumps(data["resumo"]["datas_financeiras"]),"5490 recoletado; trava original preservada")

# Testar a implementacao de producao (na branch isolada), usando a prova auditada.
P9=C["P9"]
pre=next(x for x in candidate["registros"] if x["siico"]==s)
h=C["sha"](src/C["PN"]);reconstructed=P9["candidate"](old,pre,src,49964528791,1,h)
need(reconstructed==new,"Reconstrucao de producao diverge da auditoria")
eo,proof=P9["effective_old"](old,reconstructed,49964528791,1,h)
need(eo==effective and proof["tipo"]=="entrada_inicial_ancora","Politica inicial")
need(C["verify_series"](eo,reconstructed,series,rates) is None,"Gate de producao")
need(P9["effective_old"](old,reconstructed,49964528791,1,"0"*64)==(None,None),"Origem adulterada")
bad=copy.deepcopy(new);bad["reconciliacao_ancora_v934_9"]["cvm"]="6.0"
need(P9["effective_old"](old,bad,49964528791,1,h)==(None,None),"Prova adulterada")
need(C["verify_series"](eo,bad,series,rates)=="ancoras_asset_divergentes","Prova adulterada na serie")
need(P9["effective_old"](new,new,49964528792,1,h)[1]["tipo"]=="recorrente_ancora","Recorrencia")
print("V934.9 POLITICA DE PRODUCAO VALIDADA")
