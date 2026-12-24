#!/usr/bin/env python3
"""Triagem isolada dos três FII já vinculados no candidato CVM. Não publica."""
import argparse, csv, hashlib, io, json, re, zipfile
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path

SOURCE = 'https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_2026.zip'
TARGETS = {'17098794000170':'5859', '31887401000139':'6360', '42066916000194':'6589'}
KEYS = ('CNPJ_Fundo_Classe','Data_Referencia','Versao')
GENERAL = ('Data_Entrega','Nome_Fundo_Classe','Tipo_Fundo_Classe')
COMPLEMENT = ('Patrimonio_Liquido','Cotas_Emitidas','Valor_Patrimonial_Cotas',
              'Percentual_Rentabilidade_Efetiva_Mes','Percentual_Rentabilidade_Patrimonial_Mes',
              'Percentual_Dividend_Yield_Mes','Percentual_Amortizacao_Cotas_Mes')

def select(archive, name, fields):
    out = {}
    with archive.open(name) as raw:
        reader = csv.DictReader(io.TextIOWrapper(raw,encoding='latin-1'),delimiter=';')
        if not set(KEYS+fields).issubset(reader.fieldnames or []):
            raise ValueError('Esquema não reconhecido: '+name)
        for row in reader:
            cnpj = re.sub(r'\D','',row[KEYS[0]])
            if cnpj not in TARGETS:
                continue
            competence = date.fromisoformat(row[KEYS[1]])
            version = int(row[KEYS[2]])
            if competence.year!=2026 or competence.day!=1 or version<1:
                raise ValueError('Competência/versão não reconhecida')
            key=(cnpj,competence.isoformat(),version)
            if key in out:
                raise ValueError('Identidade/competência/versão duplicada')
            out[key]={f:row[f] for f in fields}
    return out

def decimal(text):
    try: value=Decimal(text)
    except InvalidOperation: raise ValueError('Número inválido') from None
    if not value.is_finite(): raise ValueError('Número não finito')
    return value

def audit(path):
    raw=path.read_bytes()
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        g=select(z,'inf_mensal_fii_geral_2026.csv',GENERAL)
        c=select(z,'inf_mensal_fii_complemento_2026.csv',COMPLEMENT)
    if set(g)!=set(c): raise ValueError('Versão geral/complemento sem par')
    latest={}
    for key in g:
        cnpj,dt,version=key
        latest[cnpj,dt]=max(version,latest.get((cnpj,dt),0))
    grouped=defaultdict(list)
    for (cnpj,dt),version in sorted(latest.items()):
        key=cnpj,dt,version
        row=c[key]; general=g[key]
        if not general['Nome_Fundo_Classe'].strip():
            raise ValueError('Nome cadastral vazio')
        if date.fromisoformat(general['Data_Entrega'])<date.fromisoformat(dt):
            raise ValueError('Entrega anterior à competência')
        pl,shares,quota=map(decimal,(row['Patrimonio_Liquido'],row['Cotas_Emitidas'],row['Valor_Patrimonial_Cotas']))
        if min(pl,shares,quota)<=0 or abs(pl/shares-quota)>Decimal('0.000001'):
            raise ValueError('Valor patrimonial incompatível com PL/cotas')
        grouped[cnpj].append(dict(competencia=dt[:7],data_arquivo=dt,versao=version,entrega=general['Data_Entrega'],nome_cvm=general['Nome_Fundo_Classe'],patrimonio_liquido=str(pl),cotas_emitidas=str(shares),valor_patrimonial_cota=str(quota),campos_percentuais_brutos={f:row[f] for f in COMPLEMENT[3:]}))
    if set(grouped)!=set(TARGETS):raise ValueError('Cobertura dos três FII incompleta')
    return dict(versao='936.5',modo='evidencia_mensal_separada_nao_publicar',fonte=SOURCE,sha256_zip=hashlib.sha256(raw).hexdigest(),bytes_zip=len(raw),tipo_metrica='valor_patrimonial_por_cota_mensal',periodicidade='mensal',registros=[dict(siico=TARGETS[k],cnpj=k,informes=v,ultimo=v[-1]) for k,v in sorted(grouped.items())],homologado=False,aplicar=False,publicar=False)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zip',type=Path)
    parser.add_argument('saida',type=Path)
    args=parser.parse_args()
    if args.zip.resolve()==args.saida.resolve():raise ValueError('Não sobrescrever a fonte')
    result=audit(args.zip)
    args.saida.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'fundos':len(result['registros']),'informes':sum(len(r['informes']) for r in result['registros']),'competencias':[r['ultimo']['competencia'] for r in result['registros']],'publicar':False},ensure_ascii=False))

if __name__=='__main__':main()
