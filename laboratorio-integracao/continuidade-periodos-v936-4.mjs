// Concilia somente a base pública já validada com o pacote nominal V936.3.
// Nunca calcula retornos, autoriza registros pendentes ou altera os arquivos de origem.
import {buildPeriodView,decimalCompare} from './modelo-periodos-v935-8.mjs';
const P=['dia','mes','ano','12m'];
const locked=x=>x&&['homologado','publicar','aplicar'].every(k=>x[k]===false);
const flags={homologado:false,publicar:false,aplicar:false};
const need=(x,m)=>{if(!x)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const count=a=>Object.fromEntries([...a.reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map()).entries()].sort());
const quote=r=>({data:r.data_referencia_financeira,valor:r.registro_fonte.cota_data_comum});
function index(base){
 need(locked(base)&&Array.isArray(base.registros)&&base.registros.length===210,'Universo financeiro divergente');
 const m=new Map(base.registros.map(r=>[r.siico,r]));need(m.size===210,'SIART duplicado');return m;
}
function identity(shell,row){
 const s=row?.registro_fonte;
 need(locked(row)&&locked(s)&&shell.siico===row.siico&&shell.cnpj===s.cnpj_caixa&&shell.nome===s.nome_caixa&&shell.categoria===s.categoria_caixa&&shell.subclasse===(s.candidato?.id_subclasse||''),'Identidade divergente: '+shell.siico);
 need(P.every(p=>s.rentabilidades?.[p]),'Períodos de origem incompletos: '+shell.siico);
 return s;
}
const financial=r=>({quote:quote(r),periods:r.registro_fonte.rentabilidades});
function newPeriod(value){
 const valid=value.status==='calculado_preliminar';
 return {estado:valid?'preservado':'indisponivel',referencia:valid?value.fim:null,avaliacao:'ciclo_financeiro_verificado',motivos:[],valor:structuredClone(value),...flags};
}
export function rowFromVerifiedLegacy(shell,row){
 const s=identity(shell,row),c=quote(row);
 const observed=s.financeiro?.ultima_cota;
 if(c.data){
  need(observed?.data===c.data&&decimalCompare(observed.cota,c.valor)===0,'Cota CVM não coincide com a referência validada: '+shell.siico);
 }
 const periods=Object.fromEntries(P.map(p=>[p,newPeriod(s.rentabilidades[p])]));
 return {...structuredClone(shell),estado:'origem_preservada',cota_publicada:c,cota_cvm_observada:c.data?structuredClone(c):null,periodos:periods,...flags};
}
export function composePeriodPayload(template,rows){
 const groups=[];
 for(const r of rows)for(const p of P){
  const t=r.periodos[p],v=t.valor;if(!t.referencia)continue;
  let g=groups.find(g=>g.periodo===p&&g.base===v.base&&g.fim===v.fim&&g.dias_cdi===v.dias_cdi&&decimalCompare(g.cdi_pct,v.cdi_pct)===0);
  if(!g){g={periodo:p,base:v.base,fim:v.fim,cdi_pct:v.cdi_pct,dias_cdi:v.dias_cdi,total:0,siicos:[]};groups.push(g);}
  g.siicos.push(r.siico);g.total++;
 }
 const resumo={total:rows.length,fundos_simulados:rows.filter(r=>r.estado==='simulacao_parcial').length,periodos_simulados:rows.reduce((n,r)=>n+P.filter(p=>r.periodos[p].estado==='simulado').length,0),preservacao_periodos:Object.fromEntries(P.map(p=>[p,count(rows.map(r=>r.periodos[p].estado))])),referencias_por_periodo:Object.fromEntries(P.map(p=>[p,count(rows.map(r=>r.periodos[p].referencia||'indisponivel'))])),cotas_publicadas_alteradas:0,promocoes:0};
 const payload={...structuredClone(template),registros:rows,grupos_comparaveis:groups,resumo,...flags};
 // Verifica todas as 840 referências, a ausência de dados e os grupos de comparação.
 buildPeriodView(payload);return payload;
}
export function mergeVerifiedPeriods(approved,original,current){
 const before=buildPeriodView(approved);
 need(original.sha256_asset===current.sha256_asset&&original.sha256_referencia_publica===current.sha256_referencia_publica&&original.referencia_publica===current.referencia_publica,'Base comercial ou referência original divergente');
 const old=index(original),latest=index(current);
 let advancedFunds=0,advancedPeriods=0,retainedPeriods=0;
 const rows=before.catalog().map(r=>{
  const a=old.get(r.siico),b=latest.get(r.siico);
  identity(r,a);identity(r,b);
  need(same(r.cota_publicada,quote(a)),'Origem nominal diverge: '+r.siico);
  if(same(financial(a),financial(b))){
   retainedPeriods+=P.length;return r; // Conserva inclusive as retificações e períodos independentes.
  }
  need(b.estado==='avanco_simulado'&&b.data_referencia_financeira&&(!a.data_referencia_financeira||b.data_referencia_financeira>a.data_referencia_financeira),'Avanço sem nova referência: '+r.siico);
  const next=rowFromVerifiedLegacy(r,b);
  need(!r.cota_cvm_observada||next.cota_publicada.data>=r.cota_cvm_observada.data,'Retrocesso de cota observada: '+r.siico);
  for(const p of P){
   const prior=r.periodos[p],n=next.periodos[p];
   need(!prior.referencia||(n.referencia&&n.referencia>=prior.referencia),'Retrocesso ou perda do período: '+r.siico+' '+p);
   if(prior.referencia&&n.referencia===prior.referencia){
    // Uma referência igual não autoriza substituir valores divergentes.
    for(const k of ['retorno_pct','cdi_pct','percentual_cdi'])need(decimalCompare(prior.valor[k],n.valor[k])===0,'Retificação não autorizada: '+r.siico+' '+p);
    need(prior.valor.base===n.valor.base&&prior.valor.dias_cdi===n.valor.dias_cdi,'Intervalo divergente na mesma referência: '+r.siico+' '+p);
   }
   if(n.referencia&&(!prior.referencia||n.referencia>prior.referencia))advancedPeriods++;else retainedPeriods++;
  }
  advancedFunds++;return next;
 });
 need(advancedFunds>0&&advancedPeriods>0,'Novo ciclo sem avanço comprovado de rentabilidade');
 const payload=composePeriodPayload(approved,rows),view=buildPeriodView(payload);
 const reference=rows.flatMap(r=>P.map(p=>r.periodos[p].referencia||'')).sort().at(-1);
 return {view,payload,summary:{fundos:rows.length,fundos_avancados:advancedFunds,periodos_avancados:advancedPeriods,periodos_retidos:retainedPeriods,referencia_cvm:reference,retificacoes:rows.flatMap(r=>P.map(p=>r.periodos[p])).filter(t=>t.retificacao_historica).length}};
}
