"""Consolida auditoria local, sem modificar cotas nem publicar dados.
Uso: python consolidar_auditoria_cvm.py
"""
import argparse, csv, json, hashlib
from collections import Counter
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path


def read_csv(path):
    with path.open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f, delimiter=';'))


def number(s):
    try:
        n = Decimal(s)
        return n if n.is_finite() else None
    except (InvalidOperation, TypeError, ValueError):
        return None


def unique_index(rows, key):
    out = {}
    for r in rows:
        k = key(r)
        if k in out:
            raise ValueError(f'Chave duplicada: {k}')
        out[k] = r
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--entrada', default='laboratorio_cvm')
    parser.add_argument('--saida', default=None)
    args = parser.parse_args()
    folder = Path(args.entrada)
    dest = Path(args.saida) if args.saida else folder
    names = ['cvm_candidatos.csv', 'auditoria_mesma_data.csv', 'investigacao_divergencias.csv', 'diagnostico_cvm.json', 'diagnostico_mesma_data.json', 'diagnostico_divergencias.json']
    paths = [folder / n for n in names]
    cv, au, inv = map(read_csv, paths[:3])
    reports = [json.loads(p.read_text(encoding='utf-8-sig')) for p in paths[3:]]
    for r in reports:
        if r.get('falhas') or r.get('homologado') is not False:
            raise ValueError('Relatorio com falha ou estado inesperado; revisar antes de consolidar')
    for rows, field, report in zip([cv,au,inv],['status','situacao','investigacao'],reports):
        if dict(Counter(r[field] for r in rows)) != report['situacoes']:
            raise ValueError('CSV e diagnostico nao correspondem: '+field)
    cv_counts=Counter(r['cnpj'] for r in cv)
    ci={r['cnpj']:r for r in cv if cv_counts[r['cnpj']]==1}
    key=lambda r:(r['fundo_caixa'],r['cnpj'],r['data_comparacao'])
    ai = unique_index(au,key)
    ii = unique_index(inv,key)
    if set(ii) != {key(r) for r in au if r['situacao']=='cota_divergente'}:
        raise ValueError('Investigacao nao corresponde a auditoria')
    counts=Counter(r['cnpj'] for r in au if r['cnpj'])
    result=[]
    for r in au:
        c=ci.get(r['cnpj'],{}); i=ii.get(key(r),{}); status=r['situacao']; diff=number(r['diferenca_pct']); group=status
        if status in ('cota_concordante','cota_divergente'):
            a,b=number(r['cota_caixa']),number(r['cota_cvm_mesma_data'])
            if a is None or b is None or a<=0 or b<=0 or diff is None or abs((b/a-1)*100-diff)>Decimal('0.00000001'):
                raise ValueError('Diferenca inconsistente: '+r['fundo_caixa'])
            if c.get('status')!='candidato' or counts[r['cnpj']]!=1 or c.get('data_cota')!=r['data_cvm_recente'] :
                raise ValueError('Candidato inconsistente: '+r['fundo_caixa'])
            if date.fromisoformat(c['data_cota'])<=date.fromisoformat(r['data_comparacao']):
                group='sem_avanco_cvm'
            elif status=='cota_concordante':
                if abs(diff)>Decimal(reports[1]['tolerancia_pct']):
                    raise ValueError('Tolerancia inconsistente')
                group='prioridade_exata' if a==b and c.get('tipo_identificador')=='CNPJ_FUNDO_CLASSE' else 'revisar_tolerancia_ou_identidade'
            elif i.get('investigacao')=='cota_aproximada':
                group='revisar_possivel_defasagem'
            else:
                group='revisar_divergencia_sem_correspondencia'
        row={**r,'grupo_triagem':group,'homologado':False,'publicar':False,
             'cota_cvm_recente':c.get('cota',''),'pl_cvm_recente':c.get('pl',''),
             'data_cota_cvm':c.get('data_cota',''),'subclasse_cvm':c.get('subclasse',''),
             'fonte_cvm':c.get('fonte',''),'data_cvm_mais_proxima':i.get('data_mais_proxima',''),
             'diferenca_residual_pct':i.get('dif_min_pct','')}
        for period in ('dia','mes','ano','12m'):
            row['ret_'+period]=c.get('ret_'+period,'')
            row['base_'+period]=c.get('base_'+period,'')
        result.append(row)
    priority=[r for r in result if r['grupo_triagem']=='prioridade_exata']
    summary={'versao':1,'homologado':False,'publicacao_habilitada':False,
             'coleta_cvm_em':reports[0]['gerado_em'],'registros_caixa':len(au),
             'grupos':dict(Counter(r['grupo_triagem'] for r in result)),
             'prioridade_exata':{'registros':len(priority),'datas_cvm':dict(Counter(r['data_cota_cvm'] for r in priority)),
                'retornos_disponiveis':{k:sum(bool(r['ret_'+k]) for r in priority) for k in ('dia','mes','ano','12m')}},
             'fontes_sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in paths},
             'observacao':'Triagem de laboratorio. Correspondencia de cota nao confirma identidade nem homologa rentabilidades. Percentuais do CDI nao calculados. Nenhum registro autorizado para publicacao.'}
    dest.mkdir(parents=True,exist_ok=True)
    with (dest/'triagem_integracao_cvm.csv').open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(result[0]),delimiter=';');w.writeheader();w.writerows(result)
    (dest/'diagnostico_integracao_cvm.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(summary,ensure_ascii=False,indent=2))

if __name__=='__main__':
    main()
