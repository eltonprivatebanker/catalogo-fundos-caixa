// V936.9 — contrato de dados para os renderizadores nativos do Radar.
// Não monta uma nova interface, modifica o DOM ou libera a contingência antiga.
import {connectPeriods,fetchVerifiedPayload} from './ponte-periodos-v936-3.mjs';
import {mergeVerifiedPeriods} from './continuidade-periodos-v936-4.mjs';
import {verifyPublication,newerVerifiedCycle,RELEASE} from './autorizacao-publicacao-v936-3.mjs';
import {CYCLE} from './ciclo-periodos-v936-3.mjs';
import {verifiedJSON} from './comercial-v936-1.mjs';

export const PERIOD_FIELDS=Object.freeze({
 dia:'Variacao Dia (%)',mes:'Acum. Mes (%)',ano:'Acum. Ano (%)','12m':'Acum. 12M (%)'
});
const periods=Object.keys(PERIOD_FIELDS), need=(ok,msg)=>{if(!ok)throw Error(msg)};
const code=x=>String(x??'').trim().replace(/^0+(?=\d)/,'');
const cnpj=x=>String(x??'').replace(/\D/g,'');
const br=x=>x?x.split('-').reverse().join('/'):'';
const checkPeriod=p=>need(periods.includes(p),'Período inválido');
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const decimal=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isFinite(Number(x));
const copy=x=>structuredClone(x);
const quote=q=>q?.data?{data:q.data,referencia:br(q.data),valor:q.valor}:null;

function periodData(t){
 if(!t.referencia)return {disponivel:false,referencia:null,referenciaBR:'',base:null,valor:null,cdi:null,percentualCDI:null,diasCDI:null,estado:t.estado,retificacao:false};
 const v=t.valor;
 need(t.referencia===v.fim&&iso(v.base)&&iso(v.fim)&&decimal(v.retorno_pct)&&decimal(v.cdi_pct)&&decimal(v.percentual_cdi),'Referência financeira inválida');
 return {disponivel:true,referencia:t.referencia,referenciaBR:br(t.referencia),base:v.base,valor:v.retorno_pct,cdi:v.cdi_pct,percentualCDI:v.percentual_cdi,diasCDI:v.dias_cdi,estado:t.estado,retificacao:!!t.retificacao_historica};
}

// Vincula por SIART + CNPJ; nunca por posição, nome abreviado ou apenas CNPJ.
// A origem comercial nativa continua intacta, inclusive filtros, seleção e links.
export function createNativeBridge(view,rows){
 const funds=view.catalog(),fundMap=new Map(funds.map(f=>[f.siico,f]));
 need(funds.length===210&&fundMap.size===210&&Array.isArray(rows)&&rows.length===210,'Universo nativo ou canônico divergente');
 const bound=new Map(),keyByRow=new WeakMap();
 for(const r of rows){
  const id=code(r.codfundo),f=fundMap.get(id);
  need(f&&!bound.has(id)&&cnpj(r.CNPJ)===f.cnpj,'Identidade nativa divergente: '+id);
  const financial={siart:id,cnpj:f.cnpj,cotaPublicada:quote(f.cota_publicada),cotaObservada:quote(f.cota_cvm_observada),
   periodos:Object.fromEntries(periods.map(p=>[p,periodData(f.periodos[p])]))};
  bound.set(id,{row:r,financial});keyByRow.set(r,id);
 }
 need(bound.size===fundMap.size,'Cobertura nativa incompleta');
 const entry=r=>{const id=keyByRow.get(r);need(id&&bound.has(id)&&code(r.codfundo)===id&&cnpj(r.CNPJ)===bound.get(id).financial.cnpj,'Linha nativa não vinculada ou identidade alterada');return bound.get(id)};
 const ids=rs=>rs.map(r=>entry(r).financial.siart);
 const get=(r,p)=>{checkPeriod(p);return copy(entry(r).financial.periodos[p])};
 const quotes=r=>{const f=entry(r).financial;return copy({publicada:f.cotaPublicada,observada:f.cotaObservada})};
 const getById=id=>{need(bound.has(code(id)),'SIART não vinculado');return copy(bound.get(code(id)).financial)};
 // As consultas preservam o objeto da linha original, necessário aos filtros e comparSet.
 const filterReference=(rs,p,reference)=>{checkPeriod(p);need(reference==='indisponivel'||reference===null||iso(reference),'Data de filtro inválida');return rs.filter(r=>reference===null||(get(r,p).referencia||'indisponivel')===reference)};
 const compare=(rs,p)=>{checkPeriod(p);return view.compare(ids(rs),p)};
 const groupRows=(p,key,eligible=rows)=>{
  checkPeriod(p);const allowed=new Set(ids(eligible)),rank=view.ranking(p,key);
  return {grupo:rank.grupo,linhas:rank.fundos.filter(f=>allowed.has(f.siico)).map((f,i)=>({linha:bound.get(f.siico).row,resultado:{...f,posicao:i+1}}))};
 };
 // Para o catálogo, o valor e sua data são inseparáveis. Nenhum período é
 // convertido para a data global da cota; nenhum valor ausente vira zero.
 const cell=(r,p)=>{
  const v=get(r,p);
  return {campo:PERIOD_FIELDS[p],valor:v.valor,texto:v.disponivel?Number(v.valor).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%':'—',
   data:v.referenciaBR,tom:!v.disponivel?'neutral':Number(v.valor)>0?'positive':Number(v.valor)<0?'negative':'neutral',retificacao:v.retificacao};
 };
 return Object.freeze({total:bound.size,period:get,cell,quotes,financial:getById,filterReference,groups:p=>view.groups(p),compare,groupRows});
}

// Mesma cadeia de verificação já usada na publicação; sem reserva automática.
export async function loadNativeBridge(rows,{legacy,hash,run,reserve=false,fetcher=fetch,parallel=false}){
 need(!reserve,'Base de reserva não autorizada para o layout nativo');
 const newer=newerVerifiedCycle({legacy,hash,run,reserve});
 const readPayload=()=>fetchVerifiedPayload(new URL('./dados-periodos-v936-3.b64',import.meta.url),fetcher);
 const readOriginal=()=>newer?verifiedJSON(new URL('./previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json',import.meta.url),RELEASE.sha256_base,fetcher):legacy;
 // Both objects retain their independent hash checks. Desktop keeps sequential reads.
 let payload,original;
 if(parallel){[payload,original]=await Promise.all([readPayload(),readOriginal()]);}
 else{payload=await readPayload();original=await readOriginal();}
 const connected=connectPeriods(payload,original,{hash:newer?RELEASE.sha256_base:hash,reserve});
 verifyPublication(CYCLE,connected.summary);
 const view=newer?mergeVerifiedPeriods(payload,original,legacy).view:connected.view;
 return createNativeBridge(view,rows);
}
