import copy,json,runpy
from pathlib import Path
from decimal import Decimal
R=Path(__file__).resolve().parent
C=runpy.run_path(str(R/'ciclo-seletivo-v933-5.py'));P=C['P4']
name='previa-dinamica-v932-9-5.json'
old=json.loads((R/'previa-seletiva-v933-4/run-53243252473-1'/name).read_bytes())
new=json.loads((R/'previa-dinamica/run-53243252473-1'/name).read_bytes())
oi={x['siico']:x for x in old['registros']};ni={x['siico']:x for x in new['registros']}
assert len(oi)==len(ni)==210
pairs=[(oi[s],ni[s]) for s in P['ROWS']]
obs,rates,ev=C['collect'](pairs)
for o,n in pairs:
 s=o['siico'];assert P['effective_old'](o,n,1,1,'x')[0]==o;assert C['screen'](o,n,True) is None
 assert C['verify_series'](o,n,obs[s],rates) is None,s
 quotes={d:v[0] for d,v in obs[s].items() if d<=C['iso'](n['data_referencia_financeira'])}
 why,events=P['historical_check'](o,n,quotes);assert why is None and events==P['ROWS'][s]['eventos'],s
 bad=copy.deepcopy(n);bad['registro_fonte']['cnpj_caixa']='0';assert P['effective_old'](o,bad,1,1,'x')==(None,None)
 bad=copy.deepcopy(n);bad['registro_fonte']['asset']['ancoras'][0]['asset']='0';assert P['historical_check'](o,bad,quotes)[0]
 badq=quotes.copy();d=C['iso'](events[0]['fim']);badq[d]*=Decimal('1.001');assert P['historical_check'](o,n,badq)[0]=='evento_p4_cota_divergente'
 badq=quotes.copy();d=max(badq);badq[d]*=2;assert P['historical_check'](o,n,badq)[0]=='salto_historico_revisar'
 print(s,'4 periodos,',len(events),'eventos, 5 ancoras: OK',flush=True)
print('V937.3 6/6 aprovados; negativos bloqueados; nenhuma publicacao',flush=True)
