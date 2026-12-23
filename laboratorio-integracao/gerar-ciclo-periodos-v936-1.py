"""Gera candidato V936.1 rigorosamente em laboratório, a partir de um ciclo autenticado.
A prova integral é recalculada na mesma execução. Não escreve na árvore de origem.
"""
from pathlib import Path
import argparse,base64,gzip,hashlib,json,runpy,subprocess,sys
from copy import deepcopy
from zipfile import ZipFile
HERE=Path(__file__).resolve().parent
def need(ok,msg):
    if not ok: raise ValueError(msg)
def digest(x): return hashlib.sha256(x).hexdigest()
def read(p): return json.loads(p.read_bytes())
def locked(x): need(all(x.get(k) is False for k in ('homologado','publicar','aplicar')),'Modo experimental obrigatório')
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo',type=Path,required=True)
    p.add_argument('--artefato',type=Path,required=True)
    p.add_argument('--saida',type=Path,required=True)
    p.add_argument('--source-sha',required=True)
    a=p.parse_args()
    a.repo=a.repo.resolve();a.saida=a.saida.resolve()
    need(not a.saida.is_relative_to(a.repo),'Saída deve ficar fora do checkout')
    need(len(a.source_sha)==40 and all(c in '0123456789abcdef' for c in a.source_sha),'Commit fonte inválido')
    a.saida.mkdir(parents=True,exist_ok=True)
    lab=a.repo/'laboratorio-integracao'
    audit,pend,_=runpy.run_path(str(lab/'monitor-defasagem-v935-6.py'))['prepare'](a.repo,a.artefato,lab/'auditar-defasagem-v935-4.py')
    proof_path=a.saida/'prova-periodos.json'
    subprocess.run([sys.executable,str(lab/'validar-periodos-v935-7.py'),'--repo',str(a.repo),'--artefato',str(a.artefato),'--saida',str(proof_path)],check=True)
    proof=read(proof_path);locked(proof)
    need(proof['versao']=='935.7' and proof['modo']=='validacao_integral_por_periodo_laboratorio' and proof['filtro_siart'] is None,'Prova incompatível')
    for k in ('run','tentativa','referencia_cvm','sha256_financeiro_publicado','sha256_cotas'):
        need(proof[k]==audit[k],'Prova de outro ciclo: '+k)
    need({r['siico'] for r in proof['registros']}=={r['siico'] for r in pend} and len(proof['registros'])==audit['defasados'],'Cobertura da prova incompleta')
    pub=read(lab/'publicacao-v934/atual.json');locked(pub)
    need(pub['pasta']==f"run-{int(pub['run_id'])}-{int(pub['tentativa'])}",'Ponteiro inválido')
    folder=lab/'previa-seletiva-v933-4'/pub['pasta']
    mr=(folder/'manifesto-dinamico-v932-9-5.json').read_bytes()
    raw_prior=(folder/'previa-dinamica-v932-9-5.json').read_bytes()
    m=json.loads(mr);prior=json.loads(raw_prior);locked(m);locked(prior)
    need(digest(mr)==pub['sha256_manifesto'] and digest(raw_prior)==pub['sha256_payload']==m['sha256']==audit['sha256_financeiro_publicado'],'Base pública divergente')
    need(prior['resumo']==pub['resumo']==m['resumo'],'Resumo público divergente')
    for k in ('sha256_asset','referencia_publica','sha256_referencia_publica'):
        need(pub[k]==prior[k]==m[k],'Cadastro divergente')
    with ZipFile(a.artefato) as z: raw=json.loads(z.read('candidato.json'))
    locked(raw)
    q=read(a.repo/'conferencia-cvm-dados'/f"cotas-pontuais-run-{proof['run']}-{proof['tentativa']}.json")
    # A política nominal vigente só permite dia/mês, ainda que a prova de
    # janelas longas seja positiva. Não reclassificar ou promover ano/12m.
    rows=deepcopy(proof['registros'])
    for r in rows:
        for period in ('ano','12m'):
            x=r['periodos'][period]
            if x['estado']=='candidato_simulacao':
                x['estado']='preservado_politica';x['motivos']=['fora_da_politica_v936_1']
    context={k:proof[k] for k in ('run','tentativa','referencia_cvm','sha256_financeiro_publicado','sha256_cotas')}
    context.update(sha256_evidencia_v935_7=digest(proof_path.read_bytes()),sha256_artefato_origem=q['sha256_artefato'],commit_fonte=a.source_sha)
    compose=runpy.run_path(str(lab/'simular-periodos-v935-8.py'))['compose']
    out=compose(prior,raw['registros'],q['registros'],rows,context)
    need(out['resumo']['total']==audit['total'] and out['resumo']['promocoes']==0 and out['resumo']['cotas_publicadas_alteradas']==0,'Universo/flags divergentes')
    payload=(json.dumps(out,ensure_ascii=False,indent=2)+'\n').encode()
    enc=base64.b64encode(gzip.compress(payload,compresslevel=9,mtime=0))+b'\n'
    (a.saida/'simulacao-periodos.json').write_bytes(payload)
    (a.saida/'dados-periodos-v936-1.b64').write_bytes(enc)
    manifest=dict(versao='936.1',modo='homologacao_por_periodo',homologado=False,publicar=False,aplicar=False,
      run=proof['run'],tentativa=proof['tentativa'],referencia_cvm=proof['referencia_cvm'],commit_fonte=a.source_sha,
      sha256_payload=digest(payload),sha256_b64=digest(enc),sha256_financeiro_publicado=pub['sha256_payload'],sha256_asset=pub['sha256_asset'],
      sha256_prova=digest(proof_path.read_bytes()),sha256_artefato=q['sha256_artefato'],resumo=out['resumo'])
    (a.saida/'manifesto-periodos-v936-1.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('V936.1',json.dumps(manifest,ensure_ascii=False),flush=True)
if __name__=='__main__':main()
