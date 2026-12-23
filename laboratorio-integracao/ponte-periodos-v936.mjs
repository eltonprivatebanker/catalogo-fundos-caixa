import {buildPeriodView} from './modelo-periodos-v935-8.mjs';
export const HASH_PAYLOAD='4d77d4b241ecad46d3b636f9e608ec2a9abddf1ec0de8e9186e2510566941d57';
export const HASH_PUBLICADO='21ad6d0fd81e91a798565f3267e795f003b3754ea220613d6553920bc548690f';
const HASH_ASSET='62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9';
const periods=['dia','mes','ano','12m'];
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const locked=x=>x&&['homologado','publicar','aplicar'].every(k=>x[k]===false);
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const equal=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export function connectPeriods(payload,legacy,{hash,reserve=false}={}){
 assert(!reserve&&hash===HASH_PUBLICADO,'A base publicada mudou ou está em reserva. Nova auditoria necessária.');
 assert(locked(payload)&&locked(legacy)&&payload.origem.sha256_financeiro_publicado===hash&&legacy.sha256_asset===HASH_ASSET,'Origens financeiras incompatíveis.');
 const view=buildPeriodView(payload),records=legacy.registros;
 assert(Array.isArray(records)&&records.length===210&&payload.registros.length===210,'Universo comercial divergente.');
 const previous=new Map(records.map(r=>[r.siico,r]));
 assert(previous.size===210,'SIART duplicado na base publicada.');
 let preserved=0,simulated=0;
 for(const r of payload.registros){
  const old=previous.get(r.siico),source=old?.registro_fonte;
  assert(locked(old)&&locked(source)&&source.cnpj_caixa===r.cnpj&&source.nome_caixa===r.nome&&source.categoria_caixa===r.categoria&&(source.candidato?.id_subclasse||'')===r.subclasse,'Identidade divergente: '+r.siico);
  assert(old.data_referencia_financeira===r.cota_publicada.data&&equal(source.cota_data_comum,r.cota_publicada.valor),'Cota publicada divergente: '+r.siico);
  for(const p of periods){
   const period=r.periodos[p],original=source.rentabilidades[p];
   if(period.estado==='simulado'){simulated++;assert(period.referencia>old.data_referencia_financeira,'Sem avanço de referência.');}
   else{preserved++;assert(equal(period.valor,original),'Período preservado divergente: '+r.siico+' '+p);}
  }
 }
 assert(preserved===791&&simulated===49,'Cobertura financeira divergente.');
 return Object.freeze({view,summary:Object.freeze({fundos:210,periodos_preservados:preserved,periodos_simulados:simulated,fundos_simulados:26,hash,homologado:false,publicar:false,aplicar:false})});
}
export async function fetchVerifiedPayload(url,fetcher=fetch){
 assert(globalThis.crypto?.subtle&&globalThis.DecompressionStream,'Navegador sem verificação de integridade.');
 let res;try{res=await fetcher(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});}catch{throw Error('Base de períodos indisponível.');}
 assert(res.ok,'Base de períodos indisponível.');
 const s=(await res.text()).trim();assert(s.length<300000&&/^[A-Za-z0-9+/]+=*$/.test(s),'Conteúdo de períodos inválido.');
 const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 let decoded;try{decoded=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}catch{throw Error('Conteúdo de períodos corrompido.');}
 assert(decoded.byteLength<=1000000,'Base de períodos excessiva.');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',decoded)),x=>x.toString(16).padStart(2,'0')).join('');
 assert(digest===HASH_PAYLOAD,'Integridade da base de períodos divergente.');
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded));
}
