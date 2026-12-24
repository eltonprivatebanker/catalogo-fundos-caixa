// Informação patrimonial mensal independente da série diária e dos retornos.
import {verifiedJSON} from './comercial-v936-1.mjs';
export const FII_SOURCE='https://dados.cvm.gov.br/dataset/fii-doc-inf_mensal';
const ZIP='https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_2026.zip';
const ZIP_HASH='6889119068d1aad456fa695670df54b037e479802cf36a604fb1f8c4c7652dbb';
const EVIDENCE_HASH='37bbd17741b7fa92c196e804fdb3930055f3ae7dc9ef6b9fb744b865d087d5aa';
export const EXPECTED=Object.freeze({'5859':'17098794000170','6360':'31887401000139','6589':'42066916000194'});
const months=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const periods=['dia','mes','ano','12m'];
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const decimal=v=>typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))&&Number(v)>0;
export function monthLabel(month){const [y,m]=month.split('-');return months[Number(m)-1]+'/'+y;}
export function hasDaily(f){
 return !!(f.cota_publicada?.data||f.cota_cvm_observada?.data||periods.some(p=>f.periodos?.[p]?.estado!=='indisponivel'));
}
function validDate(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;}
export function validateMonthlyFii(data,funds){
 check(data?.tipo==='cota_patrimonial_mensal_fii'&&data.periodicidade==='mensal'&&data.fonte===ZIP&&data.sha256_zip===ZIP_HASH&&data.sha256_evidencia===EVIDENCE_HASH,'Fonte mensal não reconhecida.');
 check(Array.isArray(data.fundos)&&data.fundos.length===3,'Inventário mensal incompatível.');
 const result=new Map();
 for(const r of data.fundos){
  check(Object.hasOwn(EXPECTED,r.siico)&&EXPECTED[r.siico]===r.cnpj&&!result.has(r.siico),'Vínculo mensal incorreto.');
  const fund=funds.filter(f=>f.siico===r.siico);
  check(fund.length===1&&fund[0].cnpj===r.cnpj&&!(fund[0].subclasse||'')&&fund[0].categoria==='Investimento Imobiliário','Identidade cadastral do FII divergente.');
  check(Array.isArray(r.informes)&&r.informes.length===11,'Histórico mensal incompleto.');
  const rows=r.informes.map((x,i)=>{
   const expected='2026-'+String(i+1).padStart(2,'0');
   check(x.competencia===expected&&validDate(x.entrega)&&x.entrega>=expected+'-01'&&Number.isInteger(x.versao)&&x.versao>=1,'Competência ou versão mensal divergente.');
   check(['patrimonio_liquido','cotas_emitidas','valor_patrimonial_cota'].every(k=>decimal(x[k])),'Valor patrimonial inválido.');
   check(Math.abs(Number(x.patrimonio_liquido)/Number(x.cotas_emitidas)-Number(x.valor_patrimonial_cota))<=0.000001,'Valor patrimonial inconsistente.');
   return Object.freeze({...x});
  });
  result.set(r.siico,Object.freeze({cnpj:r.cnpj,informes:Object.freeze(rows),ultimo:rows.at(-1)}));
 }
 return result;
}
export async function loadMonthlyFii(funds,fetcher=fetch){
 const data=await verifiedJSON(new URL('./fii-mensal-v936-6.json',import.meta.url),DATA_HASH,fetcher);
 return validateMonthlyFii(data,funds);
}

const DATA_HASH='9734396a69037f7afda3100764c006b3c5c807b62af2363567e6a8dafabf7600';
