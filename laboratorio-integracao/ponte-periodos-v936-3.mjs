import {buildPeriodView} from './modelo-periodos-v935-8.mjs';
import {CYCLE} from './ciclo-periodos-v936-3.mjs';
export const HASH_PAYLOAD=CYCLE.sha256_payload;
export const HASH_PUBLICADO=CYCLE.sha256_financeiro_publicado;
const HASH_ASSET=CYCLE.sha256_asset;
const periods=['dia','mes','ano','12m'];
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const locked=x=>x&&['homologado','publicar','aplicar'].every(k=>x[k]===false);
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export function connectPeriods(payload,legacy,{hash,reserve=false}={}){
 assert(!reserve&&hash===HASH_PUBLICADO,'A base publicada mudou ou está em reserva. Nova auditoria necessária.');
 assert(locked(CYCLE)&&locked(payload)&&locked(legacy)&&payload.origem.sha256_financeiro_publicado===hash&&legacy.sha256_asset===HASH_ASSET,'Origens financeiras incompatíveis.');
 const origin=payload.origem;
 for(const k of ['run','tentativa','referencia_cvm','commit_fonte','sha256_cotas'])assert(origin[k]===CYCLE[k],'Ciclo/evidência incompatível: '+k);
 assert(origin.sha256_evidencia_v935_7===CYCLE.sha256_prova&&origin.sha256_artefato_origem===CYCLE.sha256_artefato&&equal(payload.resumo,CYCLE.resumo),'Prova/resumo incompatíveis.');
 assert(origin.sha256_retificacao_v936_3===CYCLE.sha256_retificacao&&origin.sha256_payload_anterior===CYCLE.sha256_payload_anterior,'Trilha nominal divergente.');
 const view=buildPeriodView(payload),records=legacy.registros;
 assert(Array.isArray(records)&&records.length===210&&payload.registros.length===210,'Universo comercial divergente.');
 const previous=new Map(records.map(r=>[r.siico,r]));
 assert(previous.size===210,'SIART duplicado na base publicada.');
 let preserved=0,simulated=0,fundsSim=0,retificacoes=0;
 for(const r of payload.registros){
  const old=previous.get(r.siico),source=old?.registro_fonte;
  if(r.estado==='simulacao_parcial')fundsSim++;
  assert(locked(old)&&locked(source)&&source.cnpj_caixa===r.cnpj&&source.nome_caixa===r.nome&&source.categoria_caixa===r.categoria&&(source.candidato?.id_subclasse||'')===r.subclasse,'Identidade divergente: '+r.siico);
  assert(old.data_referencia_financeira===r.cota_publicada.data&&equal(source.cota_data_comum,r.cota_publicada.valor),'Cota publicada divergente: '+r.siico);
  for(const p of periods){
   const period=r.periodos[p],original=source.rentabilidades[p];
   const nominal=p==='dia'&&CYCLE.retificacoes.includes(r.siico);
   if(nominal){const n=period.retificacao_historica;assert(period.estado==='simulado'&&period.referencia==='2026-12-21'&&n?.siart===r.siico&&n.referencia_anterior==='2026-12-08'&&n.sha256_relatorio===CYCLE.sha256_retificacao,'Retificação nominal divergente.');retificacoes++;}
   else assert(!period.retificacao_historica,'Retificação fora de escopo.');
   if(period.estado==='simulado'){simulated++;assert(period.referencia>old.data_referencia_financeira,'Sem avanço de referência.');}
   else{preserved++;assert(equal(period.valor,original),'Período preservado divergente: '+r.siico+' '+p);}
  }
 }
 assert(retificacoes===3&&preserved+simulated===CYCLE.resumo.total*periods.length&&simulated===CYCLE.resumo.periodos_simulados&&fundsSim===CYCLE.resumo.fundos_simulados,'Cobertura financeira divergente.');
 return Object.freeze({view,summary:Object.freeze({fundos:210,retificacoes,periodos_preservados:preserved,periodos_simulados:simulated,fundos_simulados:fundsSim,referencia_cvm:CYCLE.referencia_cvm,run:CYCLE.run,hash,homologado:false,publicar:false,aplicar:false})});
}
export async function fetchVerifiedPayload(url,fetcher=fetch){
 assert(globalThis.crypto?.subtle&&globalThis.DecompressionStream,'Navegador sem verificação de integridade.');
 let res;try{res=await fetcher(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});}catch{throw Error('Base de períodos indisponível.');}
 assert(res.ok,'Base de períodos indisponível.');
 const raw=await res.arrayBuffer();assert(raw.byteLength<300000,'Pacote de períodos excessivo.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
 assert(hash===CYCLE.sha256_b64,'Integridade do pacote compactado divergente.');
 const s=new TextDecoder('utf-8',{fatal:true}).decode(raw).trim();assert(/^[A-Za-z0-9+/]+=*$/.test(s),'Conteúdo de períodos inválido.');
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 let decoded;try{decoded=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}catch{throw Error('Conteúdo de períodos corrompido.');}
 assert(decoded.byteLength<=1000000,'Base de períodos excessiva.');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',decoded)),x=>x.toString(16).padStart(2,'0')).join('');
 assert(digest===HASH_PAYLOAD,'Integridade da base de períodos divergente.');
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded));
}
