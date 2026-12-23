"""Recolhe documentos prioritários da fila autenticada, sem liberar nenhum fundo."""
import argparse,hashlib,json,re,subprocess,unicodedata
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit
from urllib.request import build_opener,HTTPRedirectHandler
from collections import Counter
IDS={'6994','7876','7980','5842','8515'}
QUEUE_BLOB='be11b6924989230ff8005484c08363a53b966d13'
FLAGS=dict(homologado=False,publicar=False,aplicar=False)
TERMS=('incorporacao','cisao','amortizacao','desdobramento','grupamento','liquidacao','transformacao','reapresentacao','retificacao','mudanca de classe','cota','suspensao','fechamento','abertura','aplicac')
def need(b,msg):
    if not b:raise ValueError(msg)
def safe_url(url):
    u=urlsplit(url)
    need(u.scheme in ('http','https') and u.netloc in ('sistemas.cvm.gov.br','web.cvm.gov.br') and u.path.lower().endswith('.pdf') and not u.fragment and not u.query,'URL CVM inválida')
    return urlunsplit(('https',u.netloc,u.path,'',''))
class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        need(newurl==safe_url(newurl),'Redirecionamento não autorizado')
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def normalize(s):return ''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if not unicodedata.combining(c))
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def extract(d,root):
    sid=d['siico'];stem=sid+'-'+d['competencia']+'-'+hashlib.sha256(d['url'].encode()).hexdigest()[:10]
    out={**d,'estado':'pendente','homologado':False,'publicar':False,'aplicar':False}
    try:
        target=safe_url(d['url'])
        with build_opener(SafeRedirect()).open(target,timeout=30) as resp:
            need(resp.geturl()==safe_url(resp.geturl()),'Origem divergente')
            raw=resp.read(16*1024*1024+1)
        need(len(raw)<=16*1024*1024 and raw.startswith(b'%PDF'),'Resposta não PDF')
        pdf=root/(stem+'.pdf');pdf.write_bytes(raw)
        txt=root/(stem+'.txt');subprocess.run(['pdftotext','-layout',str(pdf),str(txt)],capture_output=True,check=True,timeout=30)
        need(txt.stat().st_size<=8*1024*1024,'Texto excessivo')
        s=txt.read_text(errors='replace');pages=s.split('\f');match=[]
        for i,p in enumerate(pages,1):
            # CNPJ deve ser encontrado como unidade, não pela concatenação de números de uma página.
            vals={re.sub(r'\D','',m) for m in re.findall(r'(?<!\d)\d{2}[.\s]?\d{3}[.\s]?\d{3}[/\s]?\d{4}[-\s]?\d{2}(?!\d)',p)}
            if d['cnpj'] in vals:match.append(i)
        out.update(estado='texto_extraido_pendente_parecer' if len(s.strip())>=100 else 'texto_insuficiente',sha256_pdf=hashfile(pdf),sha256_texto=hashfile(txt),pdf=pdf.name,texto=txt.name,cnpj_paginas=match,termos={t:len(re.findall(re.escape(t),normalize(s))) for t in TERMS if t in normalize(s)})
    except Exception as e:out.update(estado='acesso_ou_extracao_indisponivel',erro=type(e).__name__,http=getattr(e,'code',None))
    return out
def main():
    a=argparse.ArgumentParser();a.add_argument('--saida',type=Path,required=True);args=a.parse_args()
    root=Path(__file__).resolve().parent
    raw=(root/'fila-homologacao-v933-3-1.json').read_bytes()
    need(hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==QUEUE_BLOB,'Fila divergente')
    q=json.loads(raw);need(all(q.get(k) is False for k in FLAGS),'Flags divergentes')
    rows=[r for r in q['fila'] if r['siico'] in IDS];need({r['siico'] for r in rows}==IDS,'Cobertura divergente')
    args.saida.mkdir(parents=True,exist_ok=True);tasks=[]
    for r in rows:
        for d in r['documentos']:
            if (r['siico']!='8515' and d['prioridade'].startswith('alta_')) or (r['siico']=='8515' and d['escopo']=='subclasse_exata'):
                tasks.append({'siico':r['siico'],'cnpj':r['cnpj'],'competencia':d['competencia'],'prioridade':d['prioridade'],'escopo':d['escopo'],'tipo':d['tipo'],'url':safe_url(d['link'])})
    need(len(tasks)==11 and len({t['url'] for t in tasks})==11,'Escopo documental divergente')
    results=[]
    for d in tasks:
        x=extract(d,args.saida);results.append(x);print(d['siico'],d['competencia'],x['estado'],flush=True)
    report={'versao':'936.3','modo':'triagem_sem_liberacao','sha256_fila':hashlib.sha256(raw).hexdigest(),'documentos':results,'resumo':dict(Counter(x['estado'] for x in results)),**FLAGS}
    (args.saida/'resultado-documental.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
