"""Laboratório CVM. Gera somente candidatos e auditoria, sem publicar cotas."""
import argparse
import csv
import io
import json
import re
import zipfile
from collections import defaultdict
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from zoneinfo import ZoneInfo
import requests

URL = 'https://dados.cvm.gov.br/dados/FI/DOC/INF_DIARIO/DADOS/inf_diario_fi_{}.zip'
BR = ZoneInfo('America/Sao_Paulo')

def norm(v):
    return re.sub(r'\D', '', str(v or ''))

def valid_cnpj(v):
    v = norm(v)
    if len(v) != 14 or len(set(v)) == 1: return False
    def digit(base, weights):
        r = sum(int(x)*w for x,w in zip(base,weights)) % 11
        return 0 if r < 2 else 11-r
    return digit(v[:12],[5,4,3,2,9,8,7,6,5,4,3,2]) == int(v[12]) and digit(v[:13],[6,5,4,3,2,9,8,7,6,5,4,3,2]) == int(v[13])

def dec(v):
    try:
        n = Decimal(str(v))
        return n if n.is_finite() else None
    except (InvalidOperation, ValueError): return None

def prior_month(d): return d.replace(day=1)-timedelta(days=1)

def anniversary(d):
    try: return d.replace(year=d.year-1)
    except ValueError: return d.replace(year=d.year-1,day=28)

def months_for(d):
    recent=[d,prior_month(d)]
    anchors=list(recent)
    for x in recent:
        a=anniversary(x)
        anchors += [a,prior_month(a),date(x.year-1,12,31),prior_month(x)]
    return sorted({x.strftime('%Y%m') for x in anchors})

def read_zip(payload, ids, asof, url):
    rows=[]; schemas=[]
    with zipfile.ZipFile(io.BytesIO(payload)) as z:
        for name in z.namelist():
            if not name.lower().endswith('.csv'): continue
            with z.open(name) as f:
                reader=csv.DictReader(io.TextIOWrapper(f,encoding='latin1',newline=''),delimiter=';')
                cols=set(reader.fieldnames or [])
                idcol=next((k for k in ('CNPJ_FUNDO_CLASSE','CNPJ_FUNDO') if k in cols),None)
                if not idcol or not {'DT_COMPTC','VL_QUOTA'} <= cols:
                    raise ValueError('Schema não reconhecido: '+name)
                schemas.append({'arquivo':name,'identificador':idcol,'subclasse':'ID_SUBCLASSE' in cols})
                for r in reader:
                    cid=norm(r.get(idcol))
                    if cid not in ids: continue
                    try: dt=date.fromisoformat(r['DT_COMPTC'])
                    except (ValueError,TypeError): continue
                    quota=dec(r.get('VL_QUOTA'))
                    if dt>asof or quota is None or quota<=0: continue
                    rows.append((cid,str(r.get('ID_SUBCLASSE') or '').strip(),dt,quota,dec(r.get('VL_PATRIM_LIQ')),url,idcol))
    if not schemas: raise ValueError('ZIP sem CSV')
    return rows,schemas

def returns(rows):
    # Datas em conflito não são resolvidas arbitrariamente.
    bydate=defaultdict(set)
    for r in rows: bydate[r[2]].add((r[3],r[4]))
    if any(len(v)>1 for v in bydate.values()): return {'status':'conflito_na_serie'}
    clean=sorted({r[2]:r for r in rows}.values(),key=lambda r:r[2])
    if not clean: return {'status':'sem_cota'}
    last=clean[-1]; dt,q=last[2],last[3]
    out={'status':'candidato','data_cota':dt.isoformat(),'cota':str(q),'pl':str(last[4]) if last[4] is not None else '', 'fonte':last[5],'tipo_identificador':last[6]}
    def base(key,target,max_gap=7):
        hits=[r for r in clean if r[2]<=target and r[2]<dt]
        hit=hits[-1] if hits else None
        if hit and (target-hit[2]).days<=max_gap:
            out['base_'+key]=hit[2].isoformat(); out['ret_'+key]=str((q/hit[3]-1)*100)
        else: out['base_'+key]=''; out['ret_'+key]=''
    base('dia',dt-timedelta(days=1),3)
    base('mes',prior_month(dt)); base('ano',date(dt.year-1,12,31)); base('12m',anniversary(dt))
    return out

def self_test():
    cid='17322725000107'
    assert valid_cnpj(cid) and not valid_cnpj('0'*14)
    def row(d,q): return (cid,'',date.fromisoformat(d),Decimal(q),Decimal('10'),'teste','CNPJ_FUNDO_CLASSE')
    sample=[row('2025-12-04','90'),row('2025-12-31','95'),row('2026-11-30','100'),row('2026-12-03','101'),row('2026-12-04','102')]
    r=returns(sample)
    assert r['data_cota']=='2026-12-04' and Decimal(r['ret_mes'])==2
    assert r['base_ano']=='2025-12-31' and r['base_12m']=='2025-12-04' and r['base_dia']=='2026-12-03'
    assert returns(sample+[row('2026-12-04','103')])['status']=='conflito_na_serie'
    assert returns([row('2026-12-04','102')])['ret_mes']==''
    assert {'202511','202512','202611','202612'} <= set(months_for(date(2026,12,7)))
    assert anniversary(date(2024,2,29))==date(2023,2,28)
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w') as z:
        z.writestr('teste.csv','CNPJ_FUNDO_CLASSE;ID_SUBCLASSE;DT_COMPTC;VL_QUOTA;VL_PATRIM_LIQ\n17.322.725/0001-07;A;2026-12-04;102;1000\n17.322.725/0001-07;B;2026-12-04;103;2000\n17.322.725/0001-07;A;2026-12-08;999;1000\n')
    rr,_=read_zip(b.getvalue(),{cid},date(2026,12,7),'teste')
    assert len(rr)==2 and {r[1] for r in rr}=={'A','B'}
    print('Testes sintéticos aprovados.')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lista',default='fundos_caixa.json');p.add_argument('--saida',default='laboratorio_cvm');p.add_argument('--self-test',action='store_true')
    args=p.parse_args(); self_test()
    if args.self_test:return
    target=Path(args.saida).resolve(); prod=Path('saida').resolve()
    if target==prod or prod in target.parents:raise ValueError('Laboratório não pode gravar em saida/')
    catalog=json.loads(Path(args.lista).read_text(encoding='utf-8-sig')); ids=defaultdict(list)
    for x in catalog:
        cid=norm(x.get('nu_cnpj'))
        if valid_cnpj(cid):ids[cid].append(str(x.get('no_fundo') or ''))
    if not ids:raise ValueError('Lista sem CNPJs válidos')
    today=datetime.now(BR).date(); errors={}; schemas={}; series=defaultdict(list)
    with requests.Session() as session:
        session.headers['User-Agent']='CatalogoFundosCVM-laboratorio/1.0'
        for month in months_for(today):
            url=URL.format(month)
            try:
                print('Consultando',month,flush=True)
                with session.get(url,timeout=(15,90)) as res:
                    res.raise_for_status(); rows,schemas[month]=read_zip(res.content,ids,today,url)
                for r in rows:series[(r[0],r[1],r[6])].append(r)
            except Exception as e:errors[month]=str(e)
    output=[]
    for cid,names in sorted(ids.items()):
        matches=[(k,v) for k,v in series.items() if k[0]==cid]
        if not matches:output.append({'cnpj':cid,'nome_catalogo':' | '.join(names),'status':'sem_cota','subclasse':''})
        for (_,sub,_),rows in matches:
            item={'cnpj':cid,'nome_catalogo':' | '.join(names),'subclasse':sub,**returns(rows)}
            if item['status']=='candidato':
                if len(matches)>1:item['status']='identidade_ambigua'
                elif len(names)>1:item['status']='cadastro_compartilhado'
                elif item.get('data_cota','')[:7] not in {today.strftime('%Y-%m'),prior_month(today).strftime('%Y-%m')}:item['status']='historico_antigo'
            output.append(item)
    target.mkdir(parents=True,exist_ok=True)
    fields=['cnpj','nome_catalogo','subclasse','status','data_cota','cota','pl','fonte','tipo_identificador']+[s+'_'+k for k in ('dia','mes','ano','12m') for s in ('base','ret')]
    with (target/'cvm_candidatos.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields,delimiter=';');w.writeheader();w.writerows(output)
    counts={s:sum(x['status']==s for x in output) for s in sorted({x['status'] for x in output})}
    report={'gerado_em':datetime.now(BR).isoformat(),'homologado':False,'cnpjs_lista':len(ids),'situacoes':counts,'arquivos_lidos':schemas,'falhas':errors,'metodologia':'Variação de cota. Mês e ano: encerramento anterior; 12m: aniversário de 12 meses. Datas efetivas explícitas. Sem %CDI; sem publicação.'}
    (target/'diagnostico_cvm.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False))
    if not series:raise SystemExit('Nenhuma série obtida; verificar diagnóstico')

if __name__=='__main__':main()
