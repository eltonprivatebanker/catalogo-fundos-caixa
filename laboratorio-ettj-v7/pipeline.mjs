// ETTJ V7 — Node.js 20+; only authorized private execution may collect the Feed.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';

const FIELDS=['taxa_prefixadas','taxa_ipca','taxa_implicita'];
function dateOK(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d}
function validate(payload,requested,today){
 const p=Array.isArray(payload)&&payload.length===1?payload[0]:payload;
 if(!p||typeof p!=='object'||Array.isArray(p)||!dateOK(p.data_referencia)||p.data_referencia>today||(requested&&p.data_referencia!==requested)||!Array.isArray(p.ettj))throw Error('data ou estrutura incompatível');
 const seen=new Set(),rows=[];
 for(const a of p.ettj){
  const du=a.vertice_du;if(!Number.isSafeInteger(du)||du<1||du>30000||seen.has(du))throw Error('vértice inválido ou duplicado');seen.add(du);
  const q={vertice_du:du};for(const f of FIELDS){const v=a[f];if(v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<=-100||v>1000))throw Error('taxa ausente ou inválida');q[f]=v}
  if(FIELDS.every(f=>q[f]===null))throw Error('vértice sem taxas');
  const [n,r,i]=FIELDS.map(f=>q[f]);if([n,r,i].every(v=>v!==null)&&Math.abs(((1+n/100)/(1+r/100)-1)*100-i)>.02)throw Error('divergência de Fisher');
  rows.push(q)
 }
 // Do not infer a complete curve from a partial response: require key vertices and at least 10 valid triples.
 if(rows.length<19||![126,252,504,1260].every(du=>rows.some(p=>p.vertice_du===du&&FIELDS.every(f=>p[f]!==null)))||rows.filter(p=>FIELDS.every(f=>p[f]!==null)).length<10)throw Error('cobertura insuficiente para alimentação oficial');
 return {data_referencia:p.data_referencia,ettj:rows.sort((a,b)=>a.vertice_du-b.vertice_du)}
}
function merge(previous,item,today){
 if(!Array.isArray(previous))throw Error('histórico inválido');
 const m=new Map();for(const p of previous){if(p.source!=='anbima-feed')throw Error('base privada contém origem incompatível');const q=validate(p,null,today);if(m.has(q.data_referencia))throw Error('histórico duplicado');m.set(q.data_referencia,p)}
 const old=m.get(item.data_referencia);if(old){if(JSON.stringify(validate(old,null,today).ettj)!==JSON.stringify(item.ettj))throw Error('retificação conflitante: preserve e revise');return {changed:false,history:previous}}
 m.set(item.data_referencia,item);return {changed:true,history:[...m.values()].sort((a,b)=>a.data_referencia.localeCompare(b.data_referencia))}
}
function selfTest(){
 const today='2026-12-12',date='2026-12-11',p={data_referencia:date,ettj:Array.from({length:19},(_,i)=>({vertice_du:(i+1)*126,taxa_prefixadas:14,taxa_ipca:7,taxa_implicita:6.5421}))};
 const good=validate(p,date,today),item={...good,source:'anbima-feed'};
 const bad=(x,d=date)=>{try{validate(x,d,today);return false}catch{return true}};
 const assert=(v)=>{if(!v)throw Error('autoteste falhou')};
 assert(good.ettj.length===19);
 assert(bad({...p,data_referencia:'2026-02-30'}));assert(bad(p,'2026-12-10'));
 assert(bad({...p,ettj:[p.ettj[0],...p.ettj]}));
 assert(bad({...p,ettj:[{...p.ettj[0],taxa_implicita:9},...p.ettj.slice(1)]}));
 assert(bad({...p,ettj:p.ettj.slice(0,4)}));assert(bad({...p,ettj:[{...p.ettj[0],taxa_ipca:undefined},...p.ettj.slice(1)]}));
 assert(bad({...p,data_referencia:'2026-12-13'},'2026-12-13'));
 const first=merge([],item,today);assert(first.changed&&first.history.length===1);
 assert(!merge(first.history,item,today).changed);
 let conflict=false;try{merge(first.history,{...item,ettj:item.ettj.map((q,i)=>i===0?{...q,taxa_prefixadas:14.01,taxa_implicita:6.5514}:q)},today)}catch{conflict=true}assert(conflict);
 return 11
}

const HOST='https://api.anbima.com.br', API=HOST+'/feed/precos-indices/v1/titulos-publicos/curvas-juros';
const PUBLIC='https://www.anbima.com.br/informacoes/est-termo/CZ.asp';
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
async function request(url,options={}){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>10_000_000)throw Error('resposta acima do limite');return bytes
}
async function atomic(file,data){
 await fs.mkdir(path.dirname(file),{recursive:true,mode:0o700});const tmp=file+'.'+randomUUID()+'.tmp';
 try{await fs.writeFile(tmp,JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx'});await fs.rename(tmp,file)}finally{await fs.rm(tmp,{force:true})}
}
async function read(file){try{return JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return [];throw e}}
async function probe(){
 // A single GET of the public page, not the download POST or a historical collector.
 // Output only technical metadata, never prices or raw response.
 const bytes=await request(PUBLIC);const html=new TextDecoder('windows-1252').decode(bytes);
 const plain=html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ');
 const ref=plain.match(/\b(\d{2}\/\d{2}\/\d{4})\s+Beta\s*1/i)?.[1]||null;
 if(!ref||!/ETTJ\s+IPCA/i.test(plain)||!/ETTJ\s+PRE/i.test(plain))throw Error('página pública não reconhecida');
 console.log(JSON.stringify({status:'public_page_reached',reference:ref,checked_at:new Date().toISOString(),note:'não valida CSV nem acesso Feed'}))
}
async function collect(args){
 if(process.env.GITHUB_ACTIONS==='true')throw Error('coleta contratada bloqueada em Actions neste repositório público');
 if(!args.includes('--autorizado'))throw Error('confirme autorização contratual com --autorizado');
 const cid=process.env.ANBIMA_CLIENT_ID,secret=process.env.ANBIMA_CLIENT_SECRET;
 if(!cid||!secret)throw Error('credenciais privadas não configuradas');
 const k=args.indexOf('--data'),requested=k<0?null:args[k+1];
 if(k>=0&&(!dateOK(requested)||requested>today()))throw Error('data inválida');
 // A private location outside the repository checkout is required.
 const idx=args.indexOf('--pasta'),dir=idx<0?path.join(os.homedir(),'.ettj-privado'):path.resolve(args[idx+1]||'.');
 await fs.mkdir(dir,{recursive:true,mode:0o700});
 const realDir=await fs.realpath(dir),home=await fs.realpath(os.homedir()),rel=path.relative(home,realDir);
 if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('use uma subpasta privada no diretório pessoal');
 for(let p=realDir;;p=path.dirname(p)){try{await fs.stat(path.join(p,'.git'));throw Error('pasta dentro de repositório Git: bloqueada')}catch(e){if(e.code!=='ENOENT')throw e}if(path.dirname(p)===p)break}
 const file=path.join(realDir,'historico-feed.json'),status=path.join(realDir,'status.json'),lock=path.join(realDir,'.lock');
 const handle=await fs.open(lock,'wx',0o600);
 try{
  const previous=await read(file);
  const token=JSON.parse((await request(HOST+'/oauth/access-token',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Basic '+Buffer.from(cid+':'+secret).toString('base64')},body:JSON.stringify({grant_type:'client_credentials'})})).toString('utf8')).access_token;
  if(typeof token!=='string'||!token)throw Error('token não retornado');
  const raw=await request(API+(requested?'?data='+encodeURIComponent(requested):''),{headers:{Accept:'application/json',client_id:cid,access_token:token}});
  const parsed=validate(JSON.parse(raw.toString('utf8')),requested,today());
  const item={...parsed,source:'anbima-feed',source_url:API,imported_at:new Date().toISOString(),sha256_original:createHash('sha256').update(raw).digest('hex')};
  const result=merge(previous,item,today());
  if(result.changed)await atomic(file,result.history);
  await atomic(status,{status:'validated',checked_at:new Date().toISOString(),reference:parsed.data_referencia,latest_reference:result.history.at(-1).data_referencia,reference_count:result.history.length,vertices:parsed.ettj.length,changed:result.changed});
  console.log('Referência validada e mantida exclusivamente na pasta privada.');
 }catch(e){await atomic(status,{status:'failed',checked_at:new Date().toISOString(),message:'Coleta interrompida. Consulte acesso, formato e cobertura; histórico anterior não substituído por resposta inválida.'});throw e}
 finally{await handle.close();await fs.rm(lock,{force:true})}
}
const args=process.argv.slice(2);
try{
 if(args.includes('--self-test'))console.log(selfTest()+' testes de lógica aprovados (dados sintéticos, sem rede)');
 else if(args.includes('--probe'))await probe();
 else if(args.includes('--collect'))await collect(args);
 else throw Error('use --self-test, --probe ou --collect --autorizado [--data AAAA-MM-DD]');
}catch(e){console.error('ETTJ: '+(String(e.message).startsWith('HTTP ')?e.message:'operação não concluída; confira rede, autorização, formato ou configuração. Nenhuma taxa publicada.'));process.exitCode=1}
