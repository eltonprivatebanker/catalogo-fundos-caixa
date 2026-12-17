"""Auditoria somente leitura de cotas historicas arquivadas, sem alterar dados."""
import json, csv, io, re, subprocess, hashlib, sys
from pathlib import Path
from datetime import date,timedelta
from decimal import Decimal, InvalidOperation
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
P=json.loads((ROOT/'fila-residual-v935.json').read_text())
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT.parent)
def clean(x):return re.sub(r'\D','',str(x or ''))
def dec(x,br=False):
 try:
  return Decimal(str(x).replace('.','').replace(',','.') if br else str(x))
 except (InvalidOperation,ValueError):return None
def day(x):
 x=str(x or '')
 if re.match(r'^\d{4}-\d{2}-\d{2}',x):return x[:10]
 if re.match(r'^\d{2}/\d{2}/\d{4}',x):return x[6:10]+'-'+x[3:5]+'-'+x[:2]
 return None
def need(ok,msg):
 if not ok:raise ValueError(msg)
rows={x['siico']:x for x in P['registros']};need(len(rows)==32,'Escopo')
expected=defaultdict(dict)
for s,x in rows.items():
 for a in x['ancoras']:
  if a['status']=='divergente':expected[s][a['data']]=dec(a['cvm_independente'])
 for y in x['pares_cvm_auditados']:
  expected[s][y['base']]=dec(y['q0']);expected[s][y['fim']]=dec(y['q1'])
 need(all(v is not None and v>0 for v in expected[s].values()),'Cota invalida')
dates=sorted(set().union(*(set(x) for x in expected.values())))
print('Datas de interesse',dates,flush=True)
found=defaultdict(dict); scanned=[];errors=[]
def add(s,dt,q,commit,blob,path,field,rawname):
 if s not in expected or dt not in expected[s] or q is None or q<=0:return
 key=(s,dt);entry={'cota':str(q),'commit':commit,'blob':blob,'arquivo':path,'campo':field,'nome_registro':rawname,'coincide_cvm':q==expected[s][dt]}
 found[key][(blob,field)]=entry
seen=set()
def scan(commit,path):
 try:
  blob=git('rev-parse',commit+':'+path).decode().strip()
  if (blob,path) in seen:return
  seen.add((blob,path)); b=git('show',commit+':'+path)
  need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==blob,'Blob divergente')
  scanned.append({'commit':commit,'blob':blob,'arquivo':path})
  if path=='fundos.json':
   for x in json.loads(b,parse_float=Decimal):
    s=str(x.get('co_siico'))
    if s not in rows or clean(x.get('nu_cnpj'))!=rows[s]['cnpj']:continue
    for df,qf in [('dt_cota_atual','vr_cota_atual'),('dt_cota_dia_anterior','vr_cota_dia_anterior'),('dt_cota_mes_anterior','vr_cota_mes_anterior'),('dt_cota_ano_anterior','vr_cota_ano_anterior'),('dt_cota_12_meses','vr_cota_12_meses')]:
     add(s,day(x.get(df)),dec(x.get(qf)),commit,blob,path,qf,x.get('no_fundo'))
  else:
   for x in csv.DictReader(io.StringIO(b.decode('utf-8-sig'))):
    s=str(x.get('codfundo'))
    if s not in rows or clean(x.get('CNPJ'))!=rows[s]['cnpj']:continue
    dt=day(x.get('Data Rentabilidade Ref'))
    if day(x.get('Data Base Consulta'))!=dt or x.get('Fallback Rentabilidade')!='Não' or x.get('Alerta Rentabilidade Defasada')!='Não' or x.get('Dias Úteis Fallback')!='0':continue
    add(s,dt,dec(x.get('Cota (R$)'),True),commit,blob,path,'Cota (R$)',x.get('Fundo'))
 except Exception as e:errors.append({'commit':commit,'arquivo':path,'erro':str(e)[:250]})
# Capture windows extend ten days past the event to accommodate reporting lag.
# Inspect all reachable heads, not just today's version.
for dt in dates:
 d=date.fromisoformat(dt)
 start=str(d-timedelta(days=2));end=str(d+timedelta(days=10))
 commits=git('log','--all','--format=%H','--since-as-filter='+start+'T00:00:00Z','--until='+end+'T23:59:59Z','--','fundos.json').decode().splitlines()
 for c in commits:scan(c,'fundos.json')
 for offset in range(0,11):
  name='sipii_caixa_'+(d+timedelta(days=offset)).strftime('%Y%m%d')+'.csv'
  for c in git('log','--all','--format=%H','--diff-filter=AM','--',name).decode().splitlines():scan(c,name)
 print(dt,'blobs',len(seen),'matches',sum(len(v) for v in found.values()),flush=True)
result=[]
for s,r in rows.items():
 entries=[]
 for dt,val in sorted(expected[s].items()):
  ev=list(found[(s,dt)].values());entries.append({'data':dt,'cvm':str(val),'coincidencias':[x for x in ev if x['coincide_cvm']],'divergencias':[x for x in ev if not x['coincide_cvm']]})
 result.append({'siico':s,'nome':r['nome'],'cnpj':r['cnpj'],'datas':entries,'todas_datas_com_correspondencia':bool(entries) and all(x['coincidencias'] for x in entries),'saltos':r['saltos'],'diagnostico_previo':r['diagnostico']})
out={'versao':'935.0','origem_publicada':P['origem_publicada'],'registros':result,'blobs_examinados':scanned,'erros':errors,'homologado':False,'publicar':False,'aplicar':False}
Path(sys.argv[1]).write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print('V935.0',json.dumps({'blobs':len(scanned),'erros':len(errors),'completos':[x['siico'] for x in result if x['todas_datas_com_correspondencia']]},ensure_ascii=False),flush=True)
