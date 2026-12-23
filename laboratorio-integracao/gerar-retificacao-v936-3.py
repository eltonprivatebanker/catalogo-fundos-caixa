"""Retificação nominal, exclusivamente de um ciclo de homologação; falha fechada."""
import argparse,base64,gzip,hashlib,json,runpy
from collections import Counter
from copy import deepcopy
from decimal import Decimal as D,localcontext
from pathlib import Path
IDS=('7990','7991','7992')
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
PERIODS=('dia','mes','ano','12m')
TOL=D('0.0000001')
SOURCES={
 'anterior':('dados-periodos-v936-2.b64','a0572049bb1a8bdd0f3b4e0c06b82020622db406cdd93ed4c39d84d2a6cda7f9'),
 'prova':('evidencia-periodos-v936-2/prova-periodos-v936-2.b64','1a1322de83e159dae4917eecd17f899d951fd876cccd9def0dcbafaec16b0d9f'),
 'cdi':('evidencia-periodos-v936-2/sgs12-resposta-original.json','afe6a9deee849ff45f252be3ffe2104c9d517b897be7b1f3bcd314512a523cb2'),
 'publicada':('previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json','39c4be004b3cb5d80298ed91e2619d7c62228fc8e6e1057e398c176ca9a80d02'),
 'snapshot07':('snapshots/financeiro-v932-2.json','0fc6b25e309c891b3d1c3936cba619551dcc21353df513a10777038f8dfc5e64'),
 'snapshot08':('snapshots/financeiro-conferencia-20261208.json','e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267'),
 'candidato':('evidencia-periodos-v936-3/candidato-origem-v936-3.b64','114c905960323b48935debc0d729cb42e0a055c3506a638168a7562b04a09479'),
}
ZIP='4c98724c1ea37b4b5eb57d71be5a5aa4fa827c1b03451df14e23679f36a76790'
def digest(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
    if not x:raise ValueError(msg)
def lock(x):need(all(x.get(k) is False for k in FLAGS),'Flags inválidas')
def dump(x):return (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
def pack(b):return base64.b64encode(gzip.compress(b,compresslevel=9,mtime=0))+b'\n'
def load(lab,k):
    file,h=SOURCES[k];raw=(lab/file).read_bytes()
    if file.endswith('.b64'):raw=gzip.decompress(base64.b64decode(raw))
    need(digest(raw)==h,'Hash divergente: '+k);return json.loads(raw)
def idx(x,key):
    rows=x['registros'];r={s[key]:s for s in rows};need(len(r)==len(rows),'Chave duplicada');return r
def near(a,b):return abs(D(a)-D(b))<=TOL
def cota(r,date):
    x=r['financeiro']['ultima_cota'];need(x['data']==date,'Data da cota divergente');return x['cota']
def recalc(w,cdi):
    v=w['recalculado'];need(v['status']=='calculado_preliminar' and v['dias_cdi']==1,'Período inválido')
    need(not any(w[k] for k in ('dias_sem_cota','datas_extras','cotas_conflitantes')),'Série conflitante')
    need(w['base']==v['base'] and w['fim']==v['fim'],'Janela divergente')
    t=(D(v['cota_fim'])/D(v['cota_base'])-1)*100
    d=cdi[v['fim']]
    need(near(v['retorno_pct'],t) and near(v['cdi_pct'],d) and near(v['percentual_cdi'],t/d*100),'Cálculo divergente')
    return v
def main():
    p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,required=True);p.add_argument('--saida',type=Path,required=True);a=p.parse_args()
    need(not a.saida.resolve().is_relative_to(a.repo.resolve()),'Saída deve ficar fora do checkout')
    lab=a.repo/'laboratorio-integracao';sources={k:load(lab,k) for k in SOURCES}
    for k,v in sources.items():
        if k!='cdi':lock(v)
    cdi={x['data'][6:]+'-'+x['data'][3:5]+'-'+x['data'][:2]:D(x['valor']) for x in sources['cdi']}
    need(len(cdi)==283,'SGS incompleta')
    prev=sources['anterior'];out=deepcopy(prev);rows=idx(out,'siico')
    old=idx(sources['publicada'],'siico');proof=idx(sources['prova'],'siico')
    s07,s08,raw=(idx(sources[k],'codigo_siico') for k in ('snapshot07','snapshot08','candidato'))
    records=[];changes=[]
    with localcontext() as ctx:
        ctx.prec=40
        for sid in IDS:
            r=rows[sid];o=old[sid]['registro_fonte'];h=proof[sid];p=h['periodos']['dia'];v0=r['periodos']['dia']['valor'];v1=raw[sid]['rentabilidades']['dia'];w0=p['publicada'];w1=p['candidata']
            for item in (r,o,h,p,s07[sid],s08[sid],raw[sid],r['periodos']['dia']):lock(item)
            need(all(x['cnpj_caixa']==r['cnpj']==h['cnpj'] and x['nome_caixa']==r['nome']==h['nome'] and x['candidato']==o['candidato'] for x in (o,s07[sid],s08[sid],raw[sid])),'Identidade divergente '+sid)
            need((o['candidato']['id_subclasse'] or '')==r['subclasse']==h['subclasse'] and h['cotas_anteriores_e_candidatas_reproduzidas'] and not h['motivos_globais'],'Identidade/prova incompatível')
            anchors=[x for x in h['ancoras'] if x['resultado']=='exata' and D(x['asset'])==D(x['recoleta'])]
            need(len(anchors)>=2,'Âncoras exatas insuficientes')
            need(p['estado']=='bloqueado' and p['motivos']==['retorno_publicado_nao_reproduzido'] and p['decisao']=='sem_publicacao' and not any(p[k] for k in ('ancoras_no_intervalo','saltos_no_intervalo','saltos_arquivados_no_intervalo')),'Exceção não nominal')
            need(w0['estado']=='bloqueado' and w0['motivos']==['rentabilidade_ou_cdi_divergente'] and w1['estado']=='reproduzido_integral' and not w1['motivos'],'Prova incompatível')
            calc0=recalc(w0,cdi);calc1=recalc(w1,cdi)
            need((calc0['base'],calc0['fim'],calc1['base'],calc1['fim'])==('2026-12-07','2026-12-08','2026-12-18','2026-12-21'),'Datas não nominais')
            need(D(cota(s07[sid],calc0['base']))==D(calc0['cota_base']) and D(cota(s08[sid],calc0['fim']))==D(calc0['cota_fim'])==D(r['cota_publicada']['valor']) and D(cota(raw[sid],calc1['fim']))==D(calc1['cota_fim'])==D(r['cota_cvm_observada']['valor']),'Cotas não reproduzidas')
            need(v0==o['rentabilidades']['dia']==s08[sid]['rentabilidades']['dia'] and r['periodos']['dia']['estado']=='preservado' and v0['base']==calc0['base'] and v0['fim']==calc0['fim'] and v0['dias_cdi']==1 and near(v0['cdi_pct'],calc0['cdi_pct']) and not near(v0['retorno_pct'],calc0['retorno_pct']),'Divergência histórica não demonstrada')
            need(v1['status']=='calculado_preliminar' and all(v1[k]==calc1[k] for k in ('base','fim','dias_cdi')) and all(near(v1[k],calc1[k]) for k in ('retorno_pct','cdi_pct','percentual_cdi')),'Candidato não reproduzido')
            need(r['periodos']['mes']['estado']=='simulado' and all(r['periodos'][q]['estado']=='indisponivel' for q in ('ano','12m')),'Escopo incompatível')
            records.append(dict(siart=sid,cnpj=r['cnpj'],nome=r['nome'],identidade=o['candidato'],ancoras_exatas=anchors,periodo_anterior=deepcopy(r['periodos']['dia']),recalculo_08=calc0,candidato_21=v1,prova_candidato=calc1,causa_historica='nao_determinada',**FLAGS))
            changes.append((r,v1))
    report={'versao':'936.3','modo':'retificacao_historica_nominal_simulada','run':51269828033,'tentativa':1,'referencia_cvm':'2026-12-21','artefato_origem':17636156494,'sha256_zip_origem':ZIP,'sha256_fontes':{k:v[1] for k,v in SOURCES.items()},'registros':records,**FLAGS}
    rb=dump(report);rh=digest(rb)
    for r,v in changes:r['periodos']['dia']={'estado':'simulado','referencia':v['fim'],'avaliacao':'candidato_simulacao','motivos':[],'valor':v,'retificacao_historica':{'siart':r['siico'],'referencia_anterior':'2026-12-08','sha256_relatorio':rh},**FLAGS}
    rows=out['registros'];prior=idx(prev,'siico')
    for r in rows:
        check=deepcopy(r)
        if r['siico'] in IDS:check['periodos']['dia']=prior[r['siico']]['periodos']['dia']
        need(check==prior[r['siico']],'Campo não autorizado alterado')
    s=out['resumo'];s['periodos_simulados']=sum(t['estado']=='simulado' for r in rows for t in r['periodos'].values())
    s['preservacao_periodos']={p:dict(Counter(r['periodos'][p]['estado'] for r in rows)) for p in PERIODS}
    s['referencias_por_periodo']={p:dict(Counter(r['periodos'][p]['referencia'] or 'indisponivel' for r in rows)) for p in PERIODS}
    need(s['periodos_simulados']==52 and s['total']==210 and s['fundos_simulados']==26 and s['referencias_por_periodo']['dia']==s['referencias_por_periodo']['mes']=={'2026-12-21':199,'2026-12-08':5,'indisponivel':6} and s['promocoes']==s['cotas_publicadas_alteradas']==0,'Resumo divergente')
    out['grupos_comparaveis']=runpy.run_path(str(lab/'simular-periodos-v935-8.py'))['groups'](rows)
    out['origem'].update(sha256_retificacao_v936_3=rh,sha256_payload_anterior=SOURCES['anterior'][1])
    data=dump(out);packed=pack(data)
    previous=(lab/'ciclo-periodos-v936-2.mjs').read_text();cycle=json.loads(previous.split('Object.freeze(',1)[1].rsplit(');',1)[0])
    cycle.update(versao='936.3',sha256_payload=digest(data),sha256_b64=digest(packed),sha256_retificacao=rh,sha256_payload_anterior=SOURCES['anterior'][1],retificacoes=list(IDS),resumo=s)
    a.saida.mkdir(parents=True,exist_ok=True)
    (a.saida/'retificacao-v936-3.json').write_bytes(rb)
    (a.saida/'dados-periodos-v936-3.b64').write_bytes(packed)
    (a.saida/'ciclo-periodos-v936-3.mjs').write_bytes(b'// Ciclo nominal de homologacao; nenhuma promocao.\nexport const CYCLE=Object.freeze('+dump(cycle).rstrip()+b');\n')
    print('PASSOU: 3 retificações nominais, 837 períodos não modificados, 52 simulados, 788 preservados/indisponíveis, zero cotas alteradas ou promoções.')
if __name__=='__main__':main()
