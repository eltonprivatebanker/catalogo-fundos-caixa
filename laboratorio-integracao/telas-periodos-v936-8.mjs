import {connectPeriods,fetchVerifiedPayload} from './ponte-periodos-v936-3.mjs';
import {mergeVerifiedPeriods} from './continuidade-periodos-v936-4.mjs';
import {verifyPublication,newerVerifiedCycle,RELEASE} from './autorizacao-publicacao-v936-3.mjs';
import {CYCLE} from './ciclo-periodos-v936-3.mjs';
import {buildCommercial,verifiedJSON,parseLimit} from './comercial-v936-1.mjs';
import {exportRows,csv,xlsx,printHtml} from './exportar-periodos-v936-3.mjs';
import {loadMonthlyFii,monthLabel,hasDaily,FII_SOURCE} from './fii-mensal-v936-6.mjs';
export function mountPeriodWorkspace(host,shadow) {
const $=id=>shadow.getElementById(id), P=["dia","mes","ano","12m"], N={dia:"No dia",mes:"No mês",ano:"No ano","12m":"12 meses"};
let REF=CYCLE.referencia_cvm;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate=x=>x?x.split("-").reverse().join("/"):"—";
const nf=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const cf=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:6,maximumFractionDigits:8});
const pct=x=>x==null?"—":nf.format(Number(x))+"%";
const quote=x=>x==null?"—":cf.format(Number(x));
const tone=x=>x==null?"value-empty":Number(x)<0?"value-down":Number(x)>0?"value-up":"value-zero";
const displayName=f=>esc(f.nome);
// Identidade visual do Catálogo anterior: abreviação de termos jurídicos,
 // sem importar flags de experimento nem truncar nomes de produtos distintos.
function visualName(raw){
 const original=String(raw||'').replace(/\s+/g,' ').trim();
 let name=original.replace(/^CAIXA\s+/i,'')
  .replace(/\s*(?:-\s*)?RESP(?:ONSABILIDADE)?\s+(?:LTDA\.?|LIMITADA)\s*$/i,'')
  .replace(/\s+-\s*RL\s*$/i,'')
  .replace(/\b(?:FIC|FIF|FI|FUNDO DE INVESTIMENTO|COTAS DE|COTAS)\b\s*/gi,'')
  .replace(/\bFMP[-\s]+FGTS\b/gi,'FMP-FGTS')
  .replace(/\bMULTIMERCADO\b/gi,'MM').replace(/\bACOES\b/gi,'Ações')
  .replace(/\bDOLAR\b/gi,'Dólar').replace(/\bRENDA FIXA\b/gi,'RF')
  .replace(/\bREFERENCIADO\b/gi,'Ref.').replace(/\bCURTO PRAZO\b/gi,'CP')
  .replace(/\bCREDITO\b/gi,'Crédito').replace(/\bCRED\b/gi,'Créd.')
  .replace(/\bFUNCIONARIOS\b/gi,'Funcionários').replace(/\bMOVIMENTACOES\b/gi,'Mov.').replace(/\bPRIV\b/gi,'Priv.').replace(/\bMIGRACAO\b/gi,'Migração')
  .replace(/\bAUTOMATICO\b/gi,'Automático').replace(/\bCONSTRUCAO\b/gi,'Construção')
  .replace(/\bINFLACAO\b/gi,'Inflação').replace(/\bPATRIMONIO\b/gi,'Patrimônio')
  .replace(/\bINDICE\b/gi,'Índice').replace(/\bPRECOS\b/gi,'Preços')
  .replace(/\s+/g,' ').replace(/[\s–—-]+$/,'').trim();
 const keep=new Set(['RF','DI','CDI','IPCA','IMA-B','IRF-M','FMP-FGTS','ETF','BDR','MM','LP','CP','PJ','PF','RPPS','FOF','ISE-IS','IDKA','BTG','SPX','PIMCO','ARX','SEBRAE','RB','PREV','ESG','IE','FIAGRO','FII','KISU']);
 const words=name.split(' ').map(w=>{const up=w.toUpperCase();return keep.has(up)||/^(?:[IVX]+|[A-Z]*[0-9][A-Z0-9]*)$/.test(up)?up:w.slice(0,1).toUpperCase()+w.slice(1).toLowerCase()});
 return words.join(' ')||original||'—';
}
const shortName=f=>esc(visualName(f.nome));
let view,commercial,all,monthlyFii=new Map(),selected=[],page=0,active="catalogo",rankLimit=30;
let pageSize=10;
const quick={catalog:{auto:false,mono:false,fmp:false},rank:{mono:false,fmp:false}};
// Same eight identity-based exclusions as the original catalogue. No name heuristics.
const monoCnpjs=new Set(['11060594000142','04885820000169','03914671000156','59815671000153','45443475000190','30068205000170','30068271000140','30068049000147']);
const isMono=f=>f.categoria==='Ações'&&monoCnpjs.has(f.cnpj),isFmp=f=>f.categoria==='Privatização';
function quickAllows(prefix,f){const q=quick[prefix];return !q||(!(q.mono&&isMono(f))&&!(q.fmp&&isFmp(f))&&!(q.auto&&commercial.get(f.siico).automatico!=='Sim'));}
function renderQuick(prefix){const q=quick[prefix],box=$(prefix+'-quick');const definitions=[...(prefix==='catalog'?[['auto','Resgate automático',f=>commercial.get(f.siico).automatico==='Sim']]:[]),['mono','Excluir monoação',isMono],['fmp','Excluir FMP / FGTS',isFmp]];if(!box.children.length)box.innerHTML=definitions.map(([key,label,test])=>'<button type="button" data-quick="'+prefix+':'+key+'" aria-pressed="'+Boolean(q[key])+'">'+esc(label)+' <span>('+all.filter(test).length+')</span></button>').join('');for(const b of box.children)b.setAttribute('aria-pressed',String(Boolean(q[b.dataset.quick.split(':')[1]])));}
function renderCategories(){const picked=$('catalog-category').value;const cats=['',...Array.from($('catalog-category').options).map(x=>x.value).filter(Boolean)];const box=$('catalog-category-chips');if(!box.children.length)box.innerHTML=cats.map(cat=>'<button type="button" data-category="'+esc(cat)+'" aria-pressed="'+String(cat===picked)+'">'+esc(cat||'Todas')+' <span>('+(cat?all.filter(f=>f.categoria===cat).length:all.length)+')</span></button>').join('');for(const b of box.children)b.setAttribute('aria-pressed',String(b.dataset.category===picked));}
const mobile=matchMedia("(max-width:820px)");
let countedHeader=null,headerObserver=null;
function syncHeaderCount(){
 const hdr=document.getElementById("mf860Header");
 if(hdr!==countedHeader){
  headerObserver?.disconnect();countedHeader=hdr;
  if(hdr){headerObserver=new MutationObserver(syncHeaderCount);headerObserver.observe(hdr,{childList:true,subtree:true});}
 }
 const on=mobile.matches&&document.documentElement.dataset.v875View==="comparador"&&!!hdr;
 let count=document.getElementById("v936CompareCount");
 if(!on){count?.remove();host.removeAttribute("data-native-count");return;}
 const old=hdr.querySelector("#r271CompareCount");
 if(old&&old.style.getPropertyValue("display")!=="none")old.style.setProperty("display","none","important");
 if(!count){count=document.createElement("span");count.id="v936CompareCount";count.setAttribute("aria-live","polite");count.style.cssText="grid-area:meta;justify-self:end;align-self:center;color:var(--radar-accent,#82b8dc);font:650 12px/1.2 system-ui,sans-serif;white-space:nowrap";hdr.append(count);}
 const value=selected.length+" de 6";
 if(count.textContent!==value)count.textContent=value;
 host.setAttribute("data-native-count","");
}
mobile.addEventListener("change",syncHeaderCount);
function options(element,list,selectedValue){
 const previous=selectedValue??element.value;element.replaceChildren();
 list.forEach(([value,label])=>{const op=document.createElement("option");op.value=value;op.textContent=label;element.append(op);});
 if(list.some(([v])=>v===previous))element.value=previous;
}
const brl=x=>x==null?'—':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(x);
const selectFields=[['risco','Perfil de risco'],['benchmark','Benchmark'],['estrategia','Estratégia'],['publico','Segmento / público'],['investidor','Classificação do investidor'],['captacao','Captação']];
const limits=[['maxMinimo','Aplicação inicial até (R$)'],['maxTaxa','Taxa adm. até (% a.a.)'],['maxDias','Pagamento resgate até (dias úteis)']];
const filterFields=[...selectFields,...limits];
const docState={verified:'Conferido',registered:'Cadastrado no Asset',candidate:'Pendente de conferência',missing:'Não localizado',mismatch:'Divergência documental'};
const riskClass=x=>({'Conservador':'risk-low','Moderado':'risk-mid','Arrojado':'risk-high','Agressivo':'risk-max'}[x]||'');
function risk(m){return '<span class="'+riskClass(m.risco)+'">'+esc(m.risco||'Risco não informado')+'</span>';}
function commercialMeta(f){const m=commercial.get(f.siico);return '<div class="meta commercial-meta">'+risk(m)+' · '+brl(m.minimo)+' · '+(m.taxa==null?'Taxa —':pct(m.taxa)+' a.a.')+(m.captacao==='Fechado'?' · <span class="closed-label">Fechado para captação</span>':'')+'</div>';}
function docLinks(m,compact=false){
 const list=compact?m.docs.filter(d=>['boletim','lamina'].includes(d.type)&&d.url):m.docs;
 return list.map(d=>'<div class="doc-line">'+(d.url?'<a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">'+esc(d.label)+' ↗</a>':'<span>'+esc(d.label)+'</span>')+(compact?'':'<small>'+esc(docState[d.state])+(d.checked_at?' · '+fmtDate(d.checked_at.slice(0,10)):'')+'</small>')+'</div>').join('')||'<span class="value-empty">—</span>';
}
function commercialDetail(f){
 const m=commercial.get(f.siico);
 const fields=[['Perfil de risco',m.risco],['Benchmark',m.benchmark],['Estratégia',m.estrategia],['Público',m.publico.join(', ')],['Investidor',m.investidor],['Captação',m.captacao],['Aplicação inicial',brl(m.minimo)],['Aplicação adicional',brl(m.adicional)],['Resgate mínimo',brl(m.resgateMin)],['Saldo mínimo',brl(m.saldoMin)],['Taxa de administração',m.taxa==null?'—':pct(m.taxa)+' a.a.'],['Conversão da aplicação',m.conversaoApp],['Conversão do resgate',m.conversaoResgate],['Pagamento do resgate',m.pagamento],['Carência',m.carencia],['Classificação tributária',m.tributacao],['Horário de aplicação',m.horarioApp],['Horário de resgate',m.horarioResgate]];
 return '<h3>Cadastro comercial</h3><p class="data-note">Fotografia cadastral histórica. Consulte a CAIXA para condições vigentes.</p><dl class="commercial-detail">'+fields.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v||'—')+'</dd></div>').join('')+'</dl><h3>Documentos</h3><div class="document-list">'+docLinks(m)+(m.pagina?'<a href="'+esc(m.pagina)+'" target="_blank" rel="noopener noreferrer">Página oficial ↗</a>':'')+'</div>';
}
function readFilters(prefix){
 const filter=Object.fromEntries(selectFields.map(([k])=>[k,$(prefix+'-'+k).value]));
 for(const [k] of limits)filter[k]=parseLimit($(prefix+'-'+k).value);
 const invalid=limits.some(([k])=>Number.isNaN(filter[k])||(k==='maxDias'&&filter[k]!=null&&!Number.isInteger(filter[k])));
 const count=filterFields.filter(([k])=>$(prefix+'-'+k).value.trim()).length;
 $(prefix+'-filter-count').textContent=count?'('+count+')':'';
 $(prefix+'-filter-error').textContent=invalid?'Informe limites válidos. Dias úteis devem ser inteiros.':'';
 return invalid?null:filter;
}
function resetCommercial(prefix){for(const [k] of filterFields)$(prefix+'-'+k).value='';}
function filtered(prefix,list){
 const f=readFilters(prefix);return f?list.filter(x=>commercial.filter(x,f)&&quickAllows(prefix,view.getFund(x.siico)||x)):[];
}
function initCommercial(){
 const opts=commercial.options();
 for(const prefix of ['catalog','compare','rank']){
  const block=$(prefix+'-commercial-fields');
  for(const [k,label] of filterFields){
   const l=document.createElement('label');const t=document.createElement('span');t.textContent=label;l.append(t);
   const select=selectFields.some(([key])=>key===k);
   const e=document.createElement(select?'select':'input');e.id=prefix+'-'+k;
   if(select)options(e,[['','Todos'],...opts[k].map(v=>[v,v])]);else{e.type='text';e.inputMode=k==='maxDias'?'numeric':'decimal';e.placeholder=k==='maxDias'?'Ex.: 5':k==='maxTaxa'?'Ex.: 1,00':'Ex.: 1.000,00';}
   l.append(e);block.append(l);
   const rerender=()=>{if(prefix==='catalog'){page=0;renderCatalog();}else if(prefix==='compare')renderPicker();else{rankLimit=30;renderRank();}};
   e.addEventListener(select?'change':'input',rerender);
  }
  $(prefix+'-commercial-reset').onclick=()=>{resetCommercial(prefix);if(prefix==='catalog'){page=0;renderCatalog();}else if(prefix==='compare')renderPicker();else{rankLimit=30;renderRank();}};
 }
}
let catalogRows=[],rankRows=[];
function runExport(prefix,format){
 const ids=prefix==='catalog'?catalogRows.map(f=>f.siico):prefix==='compare'?[...selected]:rankRows.map(f=>f.siico);
 const status=$(prefix+'-export-status');status.textContent='';
 if(!ids.length||(prefix==='compare'&&ids.length<2)){status.textContent='Nenhum resultado para exportar.';return;}
 try{
  const rows=exportRows(view,commercial,{mode:{catalog:'Catálogo',compare:'Comparador',rank:'Rankings'}[prefix],ids,period:$('rank-period').value,group:$('rank-group').value,cycle:REF});
  if(format==='print'){
   const win=window.open('','_blank');if(!win)throw Error('Permita pop-ups para imprimir.');win.opener=null;win.document.open();win.document.write(printHtml(rows));win.document.close();return;
  }
  const data=format==='xlsx'?xlsx(rows):csv(rows);
  const blob=new Blob([data],{type:format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='radar-fundos-'+prefix+'-'+REF+'.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  status.textContent=ids.length+' fundos exportados.';
 }catch(e){status.textContent=e.message;}
}
function dateClass(t){return t.referencia&&t.referencia<REF?"stale":"";}
function metric(t){
 if(t.estado==="indisponivel")return '<span class="metric-value value-empty">—</span><span class="period-date">Indisponível</span>';
 return '<span class="metric-value '+tone(t.valor.retorno_pct)+'">'+pct(t.valor.retorno_pct)+'</span><span class="period-date '+dateClass(t)+'">'+fmtDate(t.referencia)+'</span>';
}
function quoteCell(c){return c&&c.data?'<span class="quote-val">'+quote(c.valor)+'</span><span class="quote-date">'+fmtDate(c.data)+'</span>':'<span class="value-empty">—</span><span class="quote-date">Sem cota</span>';}
// Nunca usa o informe mensal como cota diária, retorno, CDI ou dado de ranking.
function monthlyFor(f){const r=monthlyFii.get(f.siico);return r?.cnpj===f.cnpj?r:null;}
function monthlySummary(r){
 const u=r.ultimo;
 return '<div class="fii-monthly-summary" data-fii-monthly="'+esc(u.competencia)+'"><div class="fii-summary-label"><strong>Cota patrimonial</strong><span>Informe mensal CVM · '+esc(monthLabel(u.competencia))+'</span></div><span class="fii-summary-value">'+brl(Number(u.valor_patrimonial_cota))+'</span><span class="fii-summary-note">Sem série diária</span></div>';
}
function monthlyDetail(r){
 const u=r.ultimo;
 const rows=[...r.informes].reverse().map(x=>'<tr><td>'+esc(monthLabel(x.competencia))+'</td><td>'+brl(Number(x.valor_patrimonial_cota))+'</td></tr>').join('');
 const count=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}).format(Number(u.cotas_emitidas));
 return '<section class="fii-detail" aria-labelledby="fii-detail-heading"><h3 id="fii-detail-heading">Informe mensal CVM</h3><div class="fii-detail-main"><div><span class="fii-label">Cota patrimonial</span><strong data-fii-quote>'+brl(Number(u.valor_patrimonial_cota))+'</strong></div><span class="fii-competence">'+esc(monthLabel(u.competencia))+'</span></div><dl class="fii-detail-stats"><div><dt>Patrimônio líquido</dt><dd>'+brl(Number(u.patrimonio_liquido))+'</dd></div><div><dt>Cotas emitidas</dt><dd>'+count+'</dd></div></dl><details class="fii-history"><summary>Histórico de cotas patrimoniais ('+r.informes.length+' meses)</summary><table><thead><tr><th>Competência</th><th>Valor por cota</th></tr></thead><tbody>'+rows+'</tbody></table></details><p class="fii-source-note">Valor patrimonial mensal, não cotação diária · <a href="'+FII_SOURCE+'" target="_blank" rel="noopener noreferrer">Fonte CVM ↗</a></p></section>';
}
function fundButton(f,short=false){return '<button class="fund-name" data-detail="'+esc(f.siico)+'" title="'+displayName(f)+'">'+(short?shortName(f):displayName(f))+'</button>';}
function meta(f,compact=false){const m=commercial.get(f.siico);return '<div class="meta"><span class="category-tag">'+esc(f.categoria)+'</span> <span class="fund-code">SIART '+esc(f.siico)+'</span></div>'+(compact?'<div class="meta commercial-meta">'+risk(m)+(m.captacao==='Fechado'?' · <span class="closed-label">Fechado para captação</span>':'')+'</div>':commercialMeta(f));}
function cnpjLabel(f){return f.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");}
function equalQuote(f){return !!f.cota_publicada?.data&&f.cota_publicada.data===f.cota_cvm_observada?.data&&String(f.cota_publicada.valor)===String(f.cota_cvm_observada.valor);}
function compactQuotes(f){return equalQuote(f)?'<div class="quote-stack">'+quoteCell(f.cota_publicada)+'</div>':'<div class="quote-stack"><small>Publicada</small>'+quoteCell(f.cota_publicada)+'<small>CVM observada</small>'+quoteCell(f.cota_cvm_observada)+'</div>';}
function compactCommercial(f){const m=commercial.get(f.siico);return '<div class="row-commercial"><strong>'+brl(m.minimo)+'</strong><span>'+(m.taxa==null?'—':pct(m.taxa)+' a.a.')+'</span><span>'+esc(m.pagamento||'Resgate —')+'</span></div>';}
function addButton(f,mobile=false){
 const on=selected.includes(f.siico);
 return '<button class="row-add '+(on?'selected':'')+'" data-toggle="'+esc(f.siico)+'" aria-label="'+(on?'Remover ':'Adicionar ')+esc(f.nome)+' '+(on?'da':'à')+' comparação" '+(!on&&selected.length===6?'disabled':'')+'>'+(on?(mobile?'✓':'✓ Selecionado'):(mobile?'+':'+ Comparar'))+'</button>';
}
function renderDates(){
 const p=$("catalog-period").value;
 const groups=view.groups(p);
 const refs=[...new Set(groups.map(g=>g.fim))].sort().reverse();
 options($("catalog-date"),[["","Todas as datas"],...refs.map(x=>[x,fmtDate(x)]),["indisponivel","Indisponíveis"]]);
}
function renderCatalog(){
 syncCompareShortcut("catalog");renderCategories();renderQuick("catalog");
 const list=filtered("catalog",view.catalog({search:"",category:$("catalog-category").value,periodo:$("catalog-period").value,reference:$("catalog-date").value||null}).filter(r=>commercial.search(r,$("catalog-search").value)));
 const sort=$("catalog-sort").value;
 list.sort((a,b)=>{if(sort.startsWith('min-')){const x=commercial.get(a.siico).minimo,y=commercial.get(b.siico).minimo;const n=x==null?(y==null?0:1):y==null?-1:(x-y)*(sort==='min-asc'?1:-1);if(n)return n;}else if(sort==='default'){const period=$("catalog-period").value;const n=(b.periodos[period].referencia||"").localeCompare(a.periodos[period].referencia||"");if(n)return n;}return a.nome.localeCompare(b.nome,"pt-BR")||a.siico.localeCompare(b.siico);});
 catalogRows=list;
 const pages=Math.max(1,Math.ceil(list.length/pageSize));page=Math.min(page,pages-1);
 const items=list.slice(page*pageSize,(page+1)*pageSize);
 $("catalog-results").textContent=list.length+" "+(list.length===1?"fundo encontrado":"fundos encontrados");
 $("page-info").textContent="Página "+(page+1)+" de "+pages;
 $("previous").disabled=page===0;$("next").disabled=page>=pages-1;
 if(!items.length){$("catalog-list").innerHTML='<div class="empty">Nenhum fundo corresponde aos filtros.</div>';return;}
 const body=items.map(f=>{
  const m=monthlyFor(f),monthlyOnly=m&&!hasDaily(f);
  const values=monthlyOnly?'<td colspan="6" class="fii-monthly-cell">'+monthlySummary(m)+'</td>':'<td>'+compactCommercial(f)+'</td><td>'+compactQuotes(f)+'</td>'+P.map(p=>'<td data-period="'+p+'">'+metric(f.periodos[p])+'</td>').join("");
  return '<tr data-row="'+esc(f.siico)+'"><td class="fund-col">'+fundButton(f,true)+meta(f,!monthlyOnly)+'<div class="meta fund-cnpj">'+esc(cnpjLabel(f))+'</div></td>'+values+'<td class="catalog-docs">'+docLinks(commercial.get(f.siico),true)+'</td><td>'+addButton(f)+'</td></tr>';
 }).join("");
 const cards=items.map(f=>{
  const m=monthlyFor(f),monthlyOnly=m&&!hasDaily(f);
  const values=monthlyOnly?monthlySummary(m):(equalQuote(f)?'<div class="mobile-quotes single"><div class="mobile-quote"><label>Cota CVM</label>'+quoteCell(f.cota_publicada)+'</div></div>':'<div class="mobile-quotes"><div class="mobile-quote"><label>Cota publicada</label>'+quoteCell(f.cota_publicada)+'</div><div class="mobile-quote"><label>Cota CVM observada</label>'+quoteCell(f.cota_cvm_observada)+'</div></div>')+'<div class="mobile-metrics">'+P.map(p=>'<div class="mobile-metric" data-period="'+p+'"><label>'+N[p]+'</label>'+metric(f.periodos[p])+'</div>').join("")+'</div>';
  return '<article class="fund-card" data-card="'+esc(f.siico)+'"><div class="fund-card-header"><div>'+fundButton(f,true)+meta(f)+'</div>'+addButton(f,true)+'</div>'+values+'</article>';
 }).join("");
 $("catalog-list").innerHTML='<div class="table-shell catalog-desktop"><table class="catalog-table"><thead><tr><th>Fundo</th><th>Aplicação / adm. / resgate</th><th>Cota</th>'+P.map(p=>'<th>'+N[p]+'</th>').join("")+'<th>Documentos</th><th>Comparar</th></tr></thead><tbody>'+body+'</tbody></table></div><div class="mobile-cards">'+cards+'</div>';
}
function renderPicker(){
 const q=$("compare-search").value.trim().toLocaleLowerCase("pt-BR");
 const available=filtered("compare",all.filter(f=>!selected.includes(f.siico)&&commercial.search(f,q))).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
 options($("compare-pick"),[["","Selecione um fundo"],...available.map(f=>[f.siico,f.nome+" · "+f.siico])]);
 $("compare-add").disabled=selected.length>=6||!$("compare-pick").value;
}
function compareFundHeader(f){
 const m=commercial.get(f.siico),docs=m.docs.filter(d=>['boletim','lamina'].includes(d.type)&&d.url);
 const links=docs.map(d=>'<a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">'+esc(d.label)+' ↗</a>').join('');
 return '<div class="compare-fund-head"><div class="compare-head-meta"><span class="category-tag">'+esc(f.categoria)+'</span> <span class="fund-code">Cód. '+esc(f.siico)+'</span></div><button class="remove-btn" data-remove="'+esc(f.siico)+'" aria-label="Remover '+displayName(f)+'">×</button><div class="compare-head-name" title="'+displayName(f)+'">'+shortName(f)+'</div>'+(links?'<div class="compare-head-docs">'+links+'</div>':'')+'</div>';
}
function renderCompare(){
 syncHeaderCount();$("compare-count").innerHTML="<strong>"+selected.length+"</strong> de 6 fundos";
 renderPicker();$("compare-clear").disabled=!selected.length;
 if(selected.length<2){
  $("compare-notice").textContent="";
  $("compare-content").innerHTML=selected.length?'<div class="compare-single">'+compareFundHeader(view.getFund(selected[0]))+'<p>Adicione mais um fundo para comparar.</p></div>':'<div class="empty">Adicione fundos para comparar.</div>';return;
 }
 const funds=selected.map(x=>view.getFund(x));
 const comparisons=Object.fromEntries(P.map(p=>[p,view.compare(selected,p)]));
 const ok=P.filter(p=>comparisons[p].comparavel).length;
 $("compare-notice").textContent=ok+" de 4 períodos comparáveis."+(ok<4?" Datas diferentes ou dados indisponíveis não são comparados.":"");
 const header=funds.map(f=>'<th scope="col" data-compare-fund="'+esc(f.siico)+'">'+compareFundHeader(f)+'</th>').join("");
 // Quotes are displayed in one cell; differing sources remain explicit and separate.
 const quotesRows='<tr class="compare-quote"><td class="period-label">Cota</td>'+funds.map(f=>'<td>'+compactQuotes(f)+'</td>').join("")+'</tr>';
 const commercialRows=[['Perfil de risco',m=>risk(m)],['Benchmark',m=>esc(m.benchmark||'—')],['Aplicação inicial',m=>brl(m.minimo)],['Taxa adm.',m=>m.taxa==null?'—':pct(m.taxa)+' a.a.'],['Pagamento de resgate',m=>esc(m.pagamento||'—')],['Captação',m=>esc(m.captacao||'—')]].map(([label,fn])=>'<tr class="compare-commercial"><td class="period-label">'+label+'</td>'+funds.map(f=>'<td>'+fn(commercial.get(f.siico))+'</td>').join('')+'</tr>').join('');
 const rows=P.map(p=>{
  const c=comparisons[p];
  return '<tr data-comparison="'+p+'" data-compatible="'+c.comparavel+'"><td class="period-label">'+N[p]+'<span class="comparison-state '+(c.comparavel?'yes':'no')+'">'+(c.comparavel?'Comparável':'Não comparável')+'</span></td>'+funds.map(f=>{const t=f.periodos[p];const ratio=t.valor.percentual_cdi;return '<td>'+ (c.comparavel?metric(t)+(ratio==null?'':'<span class="period-cdi">'+pct(ratio)+' do CDI</span>'):'<span class="incompatible">'+(t.referencia?fmtDate(t.referencia):"Indisponível")+'</span><span class="period-date">'+(t.referencia?'Intervalo distinto':'Sem dados')+'</span>')+'</td>';}).join("")+'</tr>';
 }).join("");
 const section=label=>'<tr class="compare-section"><td>'+label+'</td>'+funds.map(()=>'<td></td>').join('')+'</tr>';
 const knownMin=funds.map(f=>commercial.get(f.siico).minimo).filter(v=>v!=null),min=knownMin.length?Math.min(...knownMin):null;
 const knownFee=funds.map(f=>commercial.get(f.siico).taxa).filter(v=>v!=null),fee=knownFee.length?Math.min(...knownFee):null;
 const stats='<div class="compare-summary">'+(min==null?'':'<div><span>Menor aplicação inicial</span><strong>'+brl(min)+'</strong></div>')+(fee==null?'':'<div><span>Menor taxa de adm.</span><strong>'+pct(fee)+' a.a.</strong></div>')+'</div>';
 $("compare-content").innerHTML=stats+'<p class="compare-scroll-hint" hidden>Deslize para comparar os fundos →</p><div class="table-shell compare-scroll" role="region" aria-label="Tabela comparativa de fundos" tabindex="0"><table class="compare-table" style="--n:'+funds.length+'"><thead><tr><th scope="col">Indicador</th>'+header+'</tr></thead><tbody>'+section('Retorno')+rows+quotesRows+section('Comercial')+commercialRows+'</tbody></table></div>';
 const sc=$("compare-content").querySelector(".compare-scroll"),hint=$("compare-content").querySelector(".compare-scroll-hint");
 function syncOverflow(){hint.hidden=sc.scrollWidth<=sc.clientWidth+2;}
 syncOverflow();requestAnimationFrame(syncOverflow);
}

function renderRankGroups(){
 const p=$("rank-period").value;
 options($("rank-group"),view.groups(p).map(g=>[g.key,fmtDate(g.base)+" a "+fmtDate(g.fim)+" · "+g.total+" fundos"]),"");
 rankLimit=30;renderRank();
}
function renderRank(){
 syncCompareShortcut("rank");renderQuick("rank");
 const p=$("rank-period").value,k=$("rank-group").value;
 if(!k){rankRows=[];$("rank-summary").textContent="Nenhum período comparável."; $("rank-content").innerHTML='<div class="empty">Sem dados.</div>';return;}
 const result=view.ranking(p,k,{category:$("rank-category").value}),g=result.grupo,rs=filtered("rank",result.fundos).map((r,i)=>({...r,posicao:i+1}));rankRows=rs;
 $("rank-count").innerHTML="<strong>"+rs.length+"</strong> fundos";
 $("rank-summary").innerHTML="<span>CDI do intervalo: <strong>"+pct(g.cdi_pct)+"</strong> · "+g.dias_cdi+(g.dias_cdi===1?" dia útil":" dias úteis")+"</span><span>"+fmtDate(g.fim)+"</span>";
 if(!rs.length){$("rank-content").innerHTML='<div class="empty">Nenhum fundo nesta categoria e intervalo.</div>';return;}
 const items=rs.slice(0,rankLimit);
 const tr=items.map(r=>{const f=view.getFund(r.siico);return '<tr data-rank="'+esc(r.siico)+'"><td>'+r.posicao+'</td><td>'+fundButton(f,true)+meta(f)+'</td><td class="rank-metric"><span class="metric-value '+tone(r.retorno)+'">'+pct(r.retorno)+'</span></td><td class="rank-metric">'+pct(r.percentual_cdi)+'</td><td>'+fmtDate(r.referencia)+'</td><td>'+addButton(f)+'</td></tr>';}).join("");
 const cards=items.map(r=>{const f=view.getFund(r.siico);return '<article class="rank-card" data-rank-card="'+esc(r.siico)+'"><span class="rank-pos">'+r.posicao+'</span><div>'+fundButton(f,true)+meta(f)+'<div class="meta">'+fmtDate(r.referencia)+' · '+pct(r.percentual_cdi)+' CDI</div></div><div class="rank-right"><span class="metric-value '+tone(r.retorno)+'">'+pct(r.retorno)+'</span><div>'+addButton(f,true)+'</div></div></article>';}).join("");
 $("rank-content").innerHTML='<div class="table-shell rank-desktop"><table class="rank-table"><thead><tr><th>Posição</th><th>Fundo</th><th>Rentabilidade</th><th>% do CDI</th><th>Referência</th><th>Comparar</th></tr></thead><tbody>'+tr+'</tbody></table></div><div class="rank-cards">'+cards+'</div>'+(rs.length>rankLimit?'<div class="paging"><button id="rank-more">Ver mais fundos ('+(rs.length-rankLimit)+')</button></div>':'');
}
function detail(id){
 const f=view.getFund(id);if(!f)return;
 $("detail-title").textContent=f.nome;
 const m=monthlyFor(f),monthlyOnly=m&&!hasDaily(f);
 $("detail-content").innerHTML=meta(f)+'<div class="meta">CNPJ '+esc(f.cnpj)+'</div>'+(monthlyOnly?"":('<div class="detail-quotes"><div class="detail-quote"><label>Cota publicada</label>'+quoteCell(f.cota_publicada)+'</div><div class="detail-quote"><label>Cota observada CVM</label>'+quoteCell(f.cota_cvm_observada)+'</div></div>'+P.map(p=>{const t=f.periodos[p];return '<div class="detail-period"><div><strong>'+N[p]+'</strong><small>'+(t.referencia?fmtDate(t.valor.base)+" a "+fmtDate(t.referencia):"Sem rentabilidade disponível")+'</small>' +(t.referencia&&t.referencia<REF?'<div class="detail-reason">Última referência disponível neste período.</div>':'')+'</div><div class="detail-value">'+metric(t)+'</div></div>';}).join("")))+(m?monthlyDetail(m):"");
 $("detail-content").insertAdjacentHTML("beforeend",commercialDetail(f));
 $("details").showModal();rememberFund(f);
}
function syncCompareShortcut(prefix){const box=$(prefix+"-compare-shortcut");box.hidden=!selected.length;box.textContent=selected.length+" selecionado"+(selected.length===1?"":"s")+" · Comparar →";}
function changeSelected(id){
 if(selected.includes(id))selected=selected.filter(x=>x!==id);
 else if(selected.length<6&&view.getFund(id))selected.push(id);
 else return;
 
 if(active==="comparador")renderCompare();else if(active==="rankings")renderRank();else renderCatalog();
}
function selectTab(id,scroll=true){
 active=id;
 shadow.querySelectorAll(".screen").forEach(x=>x.hidden=x.id!==id);
 shadow.querySelectorAll("[data-tab]").forEach(x=>x.setAttribute("aria-selected",String(x.dataset.tab===id)));
 if(id==="catalogo")renderCatalog();else if(id==="comparador")renderCompare();else renderRank();
 if(scroll)window.scrollTo({top:0,left:0,behavior:"instant"});
}
function wire(){
 shadow.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.export)runExport(...b.dataset.export.split(":"));
  if(b.dataset.tab)selectTab(b.dataset.tab);
  if(b.hasAttribute("data-go-compare"))location.hash="comparador";
  if(b.dataset.detail)detail(b.dataset.detail);
  if(b.dataset.toggle)changeSelected(b.dataset.toggle);
  if(b.hasAttribute("data-category")){$("catalog-category").value=b.dataset.category;page=0;renderCatalog();}
  if(b.dataset.quick){const [prefix,key]=b.dataset.quick.split(":");quick[prefix][key]=!quick[prefix][key];if(prefix==="catalog"){page=0;renderCatalog();}else{rankLimit=30;renderRank();}}
  if(b.dataset.remove)changeSelected(b.dataset.remove);
  if(b.id==="rank-more"){rankLimit+=30;renderRank();}
 });

 $("detail-close").onclick=()=>$("details").close();
 $("catalog-search").oninput=()=>{page=0;renderCatalog();};
 ["catalog-category","catalog-date","catalog-sort"].forEach(id=>$(id).onchange=()=>{page=0;renderCatalog();});
 $("catalog-size").onchange=()=>{pageSize=Number($("catalog-size").value);page=0;renderCatalog();};
 $("catalog-period").onchange=()=>{page=0;renderDates();renderCatalog();};
 $("catalog-reset").onclick=()=>{Object.keys(quick.catalog).forEach(k=>quick.catalog[k]=false);resetCommercial("catalog");$("catalog-sort").value="default";$("catalog-search").value="";$("catalog-category").value="";$("catalog-period").value="dia";$("catalog-date").value="";page=0;renderDates();renderCatalog();};
 $("previous").onclick=()=>{page--;renderCatalog();window.scrollTo({top:0,behavior:"instant"});};
 $("next").onclick=()=>{page++;renderCatalog();window.scrollTo({top:0,behavior:"instant"});};
 $("compare-search").oninput=renderPicker;
 $("compare-pick").onchange=()=>{$("compare-add").disabled=!$("compare-pick").value||selected.length>=6;};
 $("compare-add").onclick=()=>{if($("compare-pick").value)changeSelected($("compare-pick").value);};
 $("compare-clear").onclick=()=>{selected=[];renderCompare();};
 $("rank-period").onchange=renderRankGroups;
 $("rank-group").onchange=()=>{rankLimit=30;renderRank();};
 $("rank-category").onchange=()=>{rankLimit=30;renderRank();};
}
async function start(){
 try{
  if(!window.__v93295Input)throw Error("Carregador da base original indisponível.");
  const [payload,legacy]=await Promise.all([fetchVerifiedPayload(new URL('./dados-periodos-v936-3.b64',import.meta.url)),window.__v93295Input]);
  const hash=window.__v93295PayloadHash,run=window.__v93295Run,reserve=!!window.__v934Reserva;
  const newer=newerVerifiedCycle({legacy,hash,run,reserve});
  const original=newer?await verifiedJSON(new URL('./previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json',import.meta.url),RELEASE.sha256_base):legacy;
  const connected=connectPeriods(payload,original,{hash:newer?RELEASE.sha256_base:hash,reserve});
  const approved=verifyPublication(CYCLE,connected.summary);
  // A autorização nominal permanece limitada ao pacote exato. Os demais valores
  // provêm exclusivamente do ponteiro público que já passou pelo gate V934.1.
  const continuity=newer?mergeVerifiedPeriods(payload,original,legacy):null;
  view=continuity?continuity.view:connected.view;all=view.catalog();
  REF=continuity?.summary.referencia_cvm||CYCLE.referencia_cvm;
  const [asset,oldDocs,docAudit,fiiData]=await Promise.all([
   verifiedJSON(new URL('./base-comercial-v932-2/fundos.json',import.meta.url),'62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9'),
   verifiedJSON(new URL('./publicacao-periodos-v936-3/documentos-caixa.json',import.meta.url),'98154eaf929a17df52ed9aee7092db9bbf1d7877576d5a6ea1c845845a956843'),
   verifiedJSON(new URL('./auditoria_documentos_v9276.json',import.meta.url),'695a1676c4e92dd1050d4ffb8f91dda1dc521b0edab553c5781d54b28157b94a'),
   loadMonthlyFii(all).catch(e=>{console.warn('[Radar Fundos] Informe mensal indisponível',e);return new Map();})
  ]);
  monthlyFii=fiiData;
  commercial=buildCommercial(asset,all,oldDocs,docAudit);initCommercial();
  window.__V936_AUDIT__=continuity?Object.freeze({...connected.summary,...continuity.summary,run,hash,base_nominal:connected.summary.hash}):connected.summary;window.__V936_PUBLICACAO__=approved;
  $("cycle-date").textContent=fmtDate(REF);
  $("cycle-footer").textContent="Fontes: CVM e BCB · As datas de referência variam por fundo e período. Cadastro comercial histórico: confirme as condições vigentes. Não utilizar para contratação.";
  const cats=[...new Set(all.map(x=>x.categoria))].filter(Boolean).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  ["catalog-category","rank-category"].forEach(id=>options($(id),[["","Todas"],...cats.map(c=>[c,c])]));
  renderDates();renderRankGroups();wire();syncRoute();
  $("load-status").hidden=true;$("workspace").hidden=false;host.dataset.ready="true";consumeHomeRequest();
 }catch(e){console.warn("[Radar Fundos] Falha na validação dos dados",e);$("load-status").textContent="Dados indisponíveis no momento. ";const retry=document.createElement("button");retry.type="button";retry.textContent="Tentar novamente";retry.addEventListener("click",()=>location.reload());$("load-status").append(retry);$("load-status").classList.add("error");$("load-status").setAttribute("role","alert");$("workspace").hidden=true;host.dataset.ready="false";}
}
function rememberFund(f){
 try{
  const key=JSON.stringify([f.siico,f.cnpj]),name='radar_recentes_v1';
  const stored=JSON.parse(localStorage.getItem(name)||'[]');
  const old=Array.isArray(stored)?stored.filter(x=>typeof x==='string'&&x!==key):[];
  localStorage.setItem(name,JSON.stringify([key,...old].slice(0,5)));
 }catch(_){}
}
function consumeHomeRequest(){
 const req=window.__V936_HOME_PENDING__;
 if(!req||!view||host.dataset.ready!=='true'||document.documentElement.dataset.v875View!=='catalogo')return;
 delete window.__V936_HOME_PENDING__;
 $('catalog-reset').click();$('catalog-search').value=req.q;page=0;renderCatalog();
 if(req.id&&view.getFund(req.id)){const f=view.getFund(req.id);if(f.cnpj===req.cnpj)detail(req.id);}
 else $('catalog-search').focus({preventScroll:true});
}
window.addEventListener('radar-v936-home-query',consumeHomeRequest);
function syncRoute(){
 const route=document.documentElement.dataset.v875View;
 if(!view)return;
 syncHeaderCount();
 const id=["comparador","rankings"].includes(route)?route:"catalogo";
 if($("details").open)$("details").close();
 selectTab(id,false);consumeHomeRequest();
}
new MutationObserver(syncRoute).observe(document.documentElement,{attributes:true,attributeFilter:["data-v875-view"]});
start();
}
