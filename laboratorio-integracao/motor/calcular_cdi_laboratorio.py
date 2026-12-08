"""Calcula CDI dos candidatos CVM a partir de SGS 12. Somente laboratorio."""
import argparse
import csv
import hashlib
import json
from collections import Counter
from datetime import date, datetime, timedelta
from decimal import Decimal, localcontext
from pathlib import Path
from zoneinfo import ZoneInfo
import requests

PERIODOS = ('dia', 'mes', 'ano', '12m')
API = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{}/dados'

def dt(s):
    return date.fromisoformat(s)

def serie(s, codigo, inicio, fim):
    r = s.get(API.format(codigo), params={'formato':'json', 'dataInicial':inicio.strftime('%d/%m/%Y'), 'dataFinal':fim.strftime('%d/%m/%Y')}, timeout=(15,90))
    r.raise_for_status()
    raw = r.json()
    if not isinstance(raw,list) or not raw:
        raise ValueError(f'SGS {codigo}: resposta vazia ou invalida')
    out = {}
    for x in raw:
        d = datetime.strptime(x['data'],'%d/%m/%Y').date()
        v = Decimal(str(x['valor']).replace(',','.'))
        if d in out or not inicio <= d <= fim or not v.is_finite() or v < 0 or v >= 100:
            raise ValueError(f'SGS {codigo}: observacao invalida ou duplicada em {d}')
        out[d] = v
    return out

def calcular(base, fim, retorno, cdi, calendario):
    if not base or not fim or retorno is None or retorno == '':
        return '', '', 0, 'sem_historico_fundo'
    a,b = dt(base),dt(fim)
    if a >= b:
        return '', '', 0, 'periodo_invalido'
    # Convencao de comparacao em teste: (data base, data final].
    # Nao soma taxas e nao usa CDI posterior a ultima cota.
    dias = sorted(d for d in calendario if a < d <= b)
    observados = sorted(d for d in cdi if a < d <= b)
    if not dias or b not in dias or dias != observados:
        return '', '', len(observados), 'cobertura_cdi_pendente'
    if any((v-u).days > 7 for u,v in zip([a]+dias,dias)):
        return '', '', len(dias), 'lacuna_calendario'
    with localcontext() as ctx:
        ctx.prec = 38
        fator = Decimal(1)
        for d in dias:
            fator *= 1+cdi[d]/100
        acumulado = (fator-1)*100
        ret = Decimal(retorno)
        if not ret.is_finite() or acumulado <= 0:
            return '', '', len(dias), 'retorno_ou_cdi_invalido'
        pct = ret/acumulado*100
        return str(acumulado),str(pct),len(dias),'calculado_preliminar'

def self_test():
    a,b,c = map(dt,['2026-12-01','2026-12-02','2026-12-03'])
    taxas={a:Decimal('0.9'),b:Decimal('0.1'),c:Decimal('0.2')}
    ac,p,n,st=calcular(a.isoformat(),c.isoformat(),'0.3002',taxas,set(taxas))
    assert Decimal(ac)==Decimal('0.3002') and Decimal(p)==100 and n==2
    assert calcular(a.isoformat(),c.isoformat(),'0.3',{b:taxas[b]},set(taxas))[3]=='cobertura_cdi_pendente'
    assert calcular('',c.isoformat(),'',taxas,set(taxas))[3]=='sem_historico_fundo'
    assert Decimal(calcular(b.isoformat(),c.isoformat(),'-0.1',taxas,set(taxas))[1])==-50
    print('Testes sinteticos do CDI aprovados.')

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--self-test',action='store_true')
    p.add_argument('--pasta',default='laboratorio_cvm')
    args=p.parse_args()
    self_test()
    if args.self_test:return
    pasta=Path(args.pasta).resolve()
    if pasta.name!='laboratorio_cvm':raise ValueError('Use exclusivamente a pasta laboratorio_cvm')
    origem=pasta/'triagem_integracao_cvm.csv'
    raw=origem.read_bytes()
    with origem.open(encoding='utf-8-sig',newline='') as f:
        rd=csv.DictReader(f,delimiter=';'); campos=list(rd.fieldnames or []); rows=list(rd)
    required={'grupo_triagem','data_cota_cvm','cnpj','homologado','publicar'}|{k+'_'+p for p in PERIODOS for k in ('base','ret')}
    if not required<=set(campos) or not rows:raise ValueError('Estrutura da triagem invalida')
    if any(r['homologado'].lower()!='false' or r['publicar'].lower()!='false' for r in rows):raise ValueError('Triagem deve estar bloqueada para publicacao')
    prioritarios=[r for r in rows if r['grupo_triagem']=='prioridade_exata']
    if not prioritarios:
        extra=[k+'_'+p for p in PERIODOS for k in ('cdi_acum','pct_cdi','dias_cdi','status_cdi')]
        for row in rows:
            row.update({k:('fora_prioridade' if k.startswith('status_') else '') for k in extra})
        with (pasta/'triagem_com_cdi.csv').open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.DictWriter(f,fieldnames=campos+extra,delimiter=';');w.writeheader();w.writerows(rows)
        report={'gerado_em':datetime.now(ZoneInfo('America/Sao_Paulo')).isoformat(),'total':len(rows),'prioritarios':0,'situacoes':{},'homologado':False,'publicar':False,'observacao':'Nenhum candidato prioritario nesta coleta; CDI nao consultado.'}
        (pasta/'diagnostico_cdi.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
        return
    if len({r['cnpj'] for r in prioritarios})!=len(prioritarios):raise ValueError('CNPJ repetido nos prioritarios')
    inicio=min(dt(r['base_'+p]) for r in prioritarios for p in PERIODOS if r['base_'+p])
    fim=max(dt(r['data_cota_cvm']) for r in prioritarios if r['data_cota_cvm'])
    if (fim-inicio).days>730 or fim>datetime.now(ZoneInfo('America/Sao_Paulo')).date():raise ValueError('Intervalo inesperado')
    print(f'Consultando BCB SGS 12 e SGS 11: {inicio} a {fim}')
    with requests.Session() as s:
        cdi=serie(s,12,inicio,fim)
        selic=serie(s,11,inicio,fim)
    if set(cdi)!=set(selic):
        raise ValueError('Calendarios SGS 12 e SGS 11 divergem; revisar datas antes de calcular')
    extra=[k+'_'+p for p in PERIODOS for k in ('cdi_acum','pct_cdi','dias_cdi','status_cdi')]
    counts={p:Counter() for p in PERIODOS}
    for r in rows:
        for p in PERIODOS:
            if r['grupo_triagem']=='prioridade_exata':
                res=calcular(r['base_'+p],r['data_cota_cvm'],r['ret_'+p],cdi,set(selic));counts[p][res[3]]+=1
            else:res=('','',0,'fora_prioridade')
            for k,v in zip(('cdi_acum','pct_cdi','dias_cdi','status_cdi'),res):r[k+'_'+p]=v
    report={'gerado_em':datetime.now(ZoneInfo('America/Sao_Paulo')).isoformat(),'fonte':'BCB SGS 12 (% ao dia); SGS 11 apenas para conferencia de datas','inicio_consulta':inicio.isoformat(),'fim_consulta':fim.isoformat(),'observacoes_cdi':len(cdi),'sha256_triagem':hashlib.sha256(raw).hexdigest(),'total':len(rows),'prioritarios':len(prioritarios),'situacoes':counts,'homologado':False,'publicar':False,'convencao':'base exclusiva, data final inclusiva; capitalizacao composta; percentual CDI = retorno fundo / retorno CDI x 100. Calendario conferido com SGS 11, nao substitui calendario oficial B3 nem homologacao da convencao.'}
    out=pasta/'triagem_com_cdi.csv'; tmp=out.with_suffix('.tmp')
    with tmp.open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=campos+extra,delimiter=';');w.writeheader();w.writerows(rows)
    tmp.replace(out)
    out=pasta/'diagnostico_cdi.json';tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8');tmp.replace(out)
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
