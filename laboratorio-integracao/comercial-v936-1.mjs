// Campos operacionais da fotografia CAIXA Asset autenticada. Nunca lê rentabilidade do Asset.
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const code=x=>String(x??'').trim().replace(/^0+(?=\d)/,'');
const digits=x=>String(x??'').replace(/\D/g,'');
const text=x=>typeof x==='string'?x.trim():'';
export const fold=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
const validNum=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const unique=a=>[...new Set(a)];
function list(x){try{const a=Array.isArray(x)?x:JSON.parse(x||'[]');return Array.isArray(a)?unique(a.filter(v=>typeof v==='string').map(text).filter(Boolean)):[];}catch{return[];}}
const yn=x=>x===true?'Sim':x===false?'Não':'';
export function paymentDays(x){const m=text(x).match(/^D\s*\+\s*(\d+)\s*\(du\)$/i);return m?Number(m[1]):null;}
export function safeDocument(raw,id){
 try{const u=new URL(raw);if(u.protocol!=='https:'||u.hostname!=='www.caixa.gov.br'||u.username||u.password||u.port||u.search||u.hash||!/^\/downloads\/aplicacao-financeira-[a-z-]+\/[a-z]+_\d+\.pdf$/i.test(u.pathname))return '';
 const m=u.pathname.match(/_(\d+)\.pdf$/i);return m&&code(m[1])===id?u.href:'';
 }catch{return '';}
}
function safePage(raw){
 try{const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.hostname!=='www.caixa.gov.br'||u.username||u.password||u.port||!u.pathname.startsWith('/fundos-investimento/'))return '';u.protocol='https:';u.search='';u.hash='';return u.href;}catch{return '';}
}
const TYPES=[
 ['boletim','de_link_boletim_comercial','Boletim comercial','BC'],['lamina','de_link_lamina','Lâmina','L'],
 ['regulamento','de_link_regulamento','Regulamento','R'],['inf_comp','de_link_info_compl','Informações complementares','IC'],
 ['comunicado','de_link_fato_relevante','Comunicado','C'],['carta_mensal','de_link_carta_mensal','Carta mensal','CM'],
 ['termo','de_link_termo_adesao','Termo de adesão','TA'],['sumario','de_link_sumario','Sumário','S'],['raio_x','de_link_raio_x','Raio X','RX']
];
const SEEDS={'5202|03915910000192':'https://www.caixa.gov.br/Downloads/aplicacao-financeira-laminas-comerciais/LAC_5202.pdf','5203|03915903000190':'https://www.caixa.gov.br/Downloads/aplicacao-financeira-laminas-comerciais/LAC_5203.pdf'};
function documentLinks(m,id,cnpj,oldIndex,audit){
 const old=oldIndex?.por_cnpj?.[cnpj],matched=old&&digits(old.cnpj)===cnpj&&code(old.codfundo)===id;
 const a=audit?.entries?.[id+'|'+cnpj],seen=new Set(),docs=[];
 for(const [type,key,label,short] of TYPES){
  const registered=safeDocument(m[key],id),candidate=matched?safeDocument(old.docs?.[type],id):'';
  const url=registered||candidate;if(!url||seen.has(url))continue;seen.add(url);
  const check=a?.[type],agrees=check?.url===url;
  const verified=agrees&&check.status==='verified'||type==='boletim'&&SEEDS[id+'|'+cnpj]===url&&(!check||check.status==='unavailable');
  let state=verified?'verified':agrees&&['missing','mismatch'].includes(check.status)?check.status:registered?'registered':'candidate';
  docs.push({type,label,short,state,url:['verified','registered'].includes(state)?url:null,checked_at:agrees?text(check.checked_at):'',source:verified?'Evidência documental':registered?'Cadastro Asset':'Índice legado'});
 }
 return docs;
}
export async function verifiedJSON(url,hash,fetcher=fetch){
 const r=await fetcher(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
 assert(r.ok,'Cadastro/documentos indisponíveis');
 const bytes=await r.arrayBuffer();assert(bytes.byteLength<=3000000,'Arquivo cadastral excessivo');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 assert(digest===hash,'Integridade cadastral/documental divergente');
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export function buildCommercial(asset,funds,oldIndex,audit){
 assert(Array.isArray(asset)&&asset.length===funds.length&&oldIndex?.por_cnpj&&audit?.version===1&&audit?.entries,'Cadastro comercial/documental incompatível');
 const map=new Map(),byCode=new Map(asset.map(m=>[code(m.co_siico00||m.co_siico),m]));
 assert(byCode.size===asset.length,'SIART duplicado no cadastro');
 for(const f of funds){
  const m=byCode.get(f.siico);assert(m&&digits(m.nu_cnpj)===f.cnpj&&text(m.no_fundo)===f.nome,'Cadastro comercial diverge: '+f.siico);
  assert(m.ic_flag_exibir_portfolio===true||m.ic_flag_exibir_portfolio===1,'Fundo fora do catálogo: '+f.siico);
  map.set(f.siico,Object.freeze({
    risco:text(m.no_perfil_risco),benchmark:text(m.no_benchmark),estrategia:text(m.no_estrategia),
    publico:unique([...list(m.lista_publico_alvo),...list(m.lista_segmento)]),investidor:text(m.no_classificacao_investidor),
    captacao:m.ic_aberto_captacao===true?'Aberto':m.ic_aberto_captacao===false?'Fechado':'',
    minimo:validNum(m.vr_aplicacao_inicial),adicional:validNum(m.vr_aplicacao_adicional_minima),resgateMin:validNum(m.vr_resgate_minimo),saldoMin:validNum(m.vr_saldo_minimo),
    taxa:validNum(m.pc_taxa_adm_cliente),conversaoApp:text(m.de_conversao_aplicacao),conversaoResgate:text(m.de_conversao_resgate),pagamento:text(m.de_pagamento_resgate),dias:paymentDays(m.de_pagamento_resgate),
    carencia:m.ic_carencia===true?(text(m.dt_fim_carencia)?'Até '+text(m.dt_fim_carencia).slice(0,10):'Sim'):yn(m.ic_carencia),
    tributacao:text(m.no_classificacao_tributaria),horarioApp:text(m.de_horario_limite),horarioResgate:text(m.de_horario_resgate||m.de_horario_limite),
    adiantamento:yn(m.ic_adiantamento_resgate),modalidade:text(m.de_adiant_manual_automatico),percentualAdiantamento:validNum(m.pc_adiant_resgate),
    automatico:yn(m.ic_mov_automatica),asg:yn(m.ic_asg),razaoSocial:text(m.no_razao_social),observacao:text(m.de_observacao_qs),
    pagina:safePage(m.de_link_pagina_fundo),docs:Object.freeze(documentLinks(m,f.siico,f.cnpj,oldIndex,audit))
  }));
 }
 const selectFields=['risco','benchmark','estrategia','publico','investidor','captacao'];
 const opts=Object.fromEntries(selectFields.map(k=>[k,unique([...map.values()].flatMap(m=>k==='publico'?m[k]:m[k]?[m[k]]:[])).sort((a,b)=>a.localeCompare(b,'pt-BR'))]));
 const get=id=>map.get(String(id))||null;
 function filter(f,filter={}){
  const m=get(f.siico);if(!m)return false;
  for(const k of selectFields){const v=filter[k];if(v&&(k==='publico'?!m[k].includes(v):m[k]!==v))return false;}
  for(const [k,field] of [['maxMinimo','minimo'],['maxTaxa','taxa'],['maxDias','dias']]){
   const v=filter[k];if(v!==null&&v!==undefined&&(typeof v!=='number'||!Number.isFinite(v)||v<0||m[field]===null||m[field]>v))return false;
  }
  return true;
 }
 function search(f,query){const m=get(f.siico),q=fold(query);if(!q)return true;const hay=fold([f.nome,f.siico,f.cnpj,m?.benchmark,m?.estrategia].join(' '));return q.split(/\s+/).every(t=>hay.includes(t))||(/^[\d./-]+$/.test(q)&&digits(f.cnpj).includes(digits(q)));}
 return Object.freeze({get,filter,search,options:()=>structuredClone(opts),total:map.size});
}
export function parseLimit(raw){
 const s=String(raw??'').trim();if(!s)return null;
 // PT-BR: decimal vírgula, milhares por ponto somente em formato inequívoco.
 const r=s.replace(/\s/g,'');
 let n;
 if(/^\d+(?:,\d+)?$/.test(r)) n=Number(r.replace(',','.'));
 else if(/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(r)) n=Number(r.replace(/\./g,'').replace(',','.'));
 else if(/^\d+\.\d{1,2}$/.test(r)) n=Number(r);
 else return NaN;
 return Number.isFinite(n)&&n>=0?n:NaN;
}
