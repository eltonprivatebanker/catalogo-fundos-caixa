/* V932.8.62 — adaptador de apresentação do catálogo mobile. */
(function(){
'use strict';
const mq=matchMedia('(max-width:820px)'),root=document.documentElement,$=id=>document.getElementById(id);
let shell,cards,toolbar,status,sort,toggle,clear,observer,routeObserver,queued=false,searchJump,searchObserver,countObserver,filterFooter,filterApply;
const originals=new Map(),fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
// V932.8.62.1 — alterações reversíveis apenas em elementos de apresentação.
const copyOriginals=new Map(),styleOriginals=new Map();
function mobileCopy(el,value){
 if(!el||el.textContent===value)return;
 const current=el.textContent,previous=copyOriginals.get(el);
 if(!previous||current!==previous.applied)copyOriginals.set(el,{original:current,applied:value});
 else previous.applied=value;
 el.textContent=value;
}
function mobileStyle(el,prop,value){
 if(!el)return;
 const current=el.style.getPropertyValue(prop),priority=el.style.getPropertyPriority(prop);
 let props=styleOriginals.get(el);if(!props){props=new Map();styleOriginals.set(el,props);}
 const prev=props.get(prop);
 if(prev&&current===prev.applied&&priority==='important')return;
 if(current===value&&priority==='important')return;
 el.style.setProperty(prop,value,'important');
 props.set(prop,{value:current,priority,applied:el.style.getPropertyValue(prop)});
}
function refineTitle(){
 const h=$('sec-fundos')?.querySelector('.section-title h2');
 if(!h)return;
 const label=h.querySelector('.section-title-text-v302'),icon=h.querySelector('.section-title-icon-v302');
 mobileCopy(label,'Catálogo de fundos');mobileCopy(icon,'');
 mobileStyle(h,'margin-bottom','0px');mobileStyle(h,'font-size','19px');mobileStyle(h,'font-weight','650');
 mobileStyle(icon,'background','#171b23');mobileStyle(icon,'box-shadow','none');
}
function restoreCopy(){
 for(const [el,old] of copyOriginals)if(el.isConnected&&el.textContent===old.applied)el.textContent=old.original;
 copyOriginals.clear();
 for(const [el,props] of styleOriginals)for(const [prop,old] of props)if(el.isConnected&&el.style.getPropertyValue(prop)===old.applied&&el.style.getPropertyPriority(prop)==='important'){
  if(old.value)el.style.setProperty(prop,old.value,old.priority);else el.style.removeProperty(prop);
 }
 styleOriginals.clear();
}
function active(){return mq.matches&&root.dataset.v875View==='catalogo';}
function change(el,value){if(!el)return;el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));}
function open(value){shell?.toggleAttribute('data-mc862-open',value);toggle?.setAttribute('aria-expanded',String(value));}
function filterCount(){
 return [!!$('mobileAudienceSelectV609')?.value,!!$('mobileCategorySelectV74')?.value,!!$('mobileRiskSelectV198')?.value,!!$('applicationLimitV902')?.value.trim(),!!$('toggleSemDados')?.checked,!!$('strategyToggleV901')?.classList.contains('v915-selected')].filter(Boolean).length;
}
// V932.8.67: a aplicação continua instantânea pelo motor nativo.
// O botão apenas conclui a edição e recolhe o painel.
function mountFilterFooter(){
 if(filterFooter)return;
 filterFooter=document.createElement('div');filterFooter.id='mc867FilterFooter';
 filterFooter.innerHTML='<button type="button" id="mc867FilterClear">Limpar filtros</button><button type="button" id="mc867FilterApply">Aplicar filtros</button>';
 shell.append(filterFooter);filterApply=$('mc867FilterApply');
 $('mc867FilterClear').addEventListener('click',()=>{
  if(!active())return;
  $('clearFiltersTop')?.click();schedule();
 });
 filterApply.addEventListener('click',()=>{
  if(!active())return;
  const amount=$('applicationLimitV902');
  if(amount?.getAttribute('aria-invalid')==='true'){amount.focus();return;}
  if(document.activeElement===amount)amount.blur();
  open(false);
  requestAnimationFrame(()=>{
   if(!active()||!shell)return;
   toggle?.focus({preventScroll:true});
   if(shell.getBoundingClientRect().top<0)shell.scrollIntoView({block:'start',behavior:'instant'});
   schedule();
  });
 });
}
function syncStrategyMobileStyle(){
 const shadow=$('strategyDockV912')?.shadowRoot;
 if(!shadow||shadow.getElementById('mc867StrategyStyle'))return;
 const style=document.createElement('style');style.id='mc867StrategyStyle';
 style.textContent=`@media(max-width:820px){
 :host{inset:8px!important;width:auto!important;max-width:none!important;border-color:#344155!important}
 #strategyPanelV908{gap:8px;padding:12px}
 #strategyTitleV908{font-size:16px}
 #strategyCloseV908{min-width:44px;min-height:44px;padding:0}
 #strategySearchV901{height:42px}
 #strategyOptionsV901 label{min-height:44px;align-items:center;gap:9px;padding:7px 4px}
 #strategyOptionsV901 input{width:16px;height:16px;margin:0;accent-color:#e5a93c}
 .strategy-panel-footer-v908{padding-top:8px;gap:7px;flex-wrap:nowrap}
 .strategy-panel-footer-v908 button{flex:1 1 0;min-width:0;min-height:44px}
 #strategyApplyV908{flex:1.2 1 0;background:#e5a93c;border-color:#e5a93c}
 }`;
 shadow.append(style);
}
function syncSort(){
 const native=$('mobileSortSelectV75'),app=$('applicationOrderV902');if(!native||!app||!sort)return;
 if(!sort.options.length){
  const group=document.createElement('optgroup');group.label='Rentabilidade';
  for(const opt of native.options)group.append(new Option(opt.value==='base'?'Ordenar: padrão':opt.textContent,opt.value));
  const extra=document.createElement('optgroup');extra.label='Aplicação inicial';
  for(const opt of app.options)if(['asc','desc'].includes(opt.value))extra.append(new Option(opt.textContent,'app:'+opt.value));
  sort.append(group,extra);
 }
 const val=['asc','desc'].includes(app.value)?'app:'+app.value:native.value;
 if(sort.value!==val&&Array.from(sort.options).some(o=>o.value===val))sort.value=val;
}
function rowFor(card){
 try{
  const idx=Number(card.dataset.cardIdx);
  if(!Number.isInteger(idx)||idx<0||typeof filtered==='undefined'||typeof allRows==='undefined')return null;
  const row=filtered[idx],stable=allRows.indexOf(row);
  const norm=s=>String(s||'').trim().replace(/\s+/g,' ');
  if(stable<0||norm(row?.Fundo)!==norm(card.querySelector('.fund-card-list-name')?.textContent))return null;
  return {row,stable};
 }catch(e){return null;}
}
// V932.8.62.2 — agrupa visualmente os campos existentes, sem copiar dados ou links.
function detailOrder(el,order,wide=false){
 if(!el)return;
 el.setAttribute('data-mc8622-order','');
 el.toggleAttribute('data-mc8622-wide',wide);
 mobileStyle(el,'--mc8622-order',String(order));
}
function refineDetails(card){
 const panel=card.querySelector('.fund-card-list-expanded');
 const main=card.querySelector('.fund-card-list-actions .fund-card-detail-btn');
 if(main){
  const isOpen=main.getAttribute('aria-expanded')==='true'||card.classList.contains('open');
  // O clique e o estado continuam sob responsabilidade do controlador original.
  mobileCopy(main,isOpen?'Recolher':'Detalhes');
 }
 if(!panel||!card.classList.contains('open'))return;
 const metrics=panel.querySelector('.fund-detail-list-v468');
 const facts=panel.querySelector('.fund-facts-mobile-v235');
 const hours=facts?.querySelector('.fund-operation-strip-v235');
 const grid=facts?.querySelector('.fund-facts-grid-mobile-v235');
 if(!metrics||!facts||!hours||!grid)return;
 const head=panel.querySelector('.fund-card-expanded-head');
 detailOrder(head,0,true);
 detailOrder(facts.querySelector('.fund-cnpj-row-mobile-v238'),10,true);
 const factsHead=facts.querySelector('.fund-facts-head-v154');
 detailOrder(factsHead,20,true);mobileCopy(factsHead?.querySelector('strong'),'Características');
 const norm=t=>String(t||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const labels={
  'cota':['Valor da cota',21], 'valor da cota':['Valor da cota',21],
  'inicio':['Início do fundo',22], 'inicio do fundo':['Início do fundo',22],
  'patrimonio mi':['Patrimônio líquido (R$ mi)',23], 'patrimonio liquido (r$ mi)':['Patrimônio líquido (R$ mi)',23],
  'conversao':['Conversão do resgate',43], 'conversao do resgate':['Conversão do resgate',43],
  'pagamento':['Pagamento do resgate',44], 'pagamento do resgate':['Pagamento do resgate',44]
 };
 let cotaMetric=null;
 metrics.querySelectorAll('.fund-detail-row-v468').forEach(el=>{
  const label=el.querySelector('.fund-metric-label'),spec=labels[norm(label?.textContent)];
  if(spec){mobileCopy(label,spec[0]);detailOrder(el,spec[1]);if(spec[1]===21)cotaMetric=el;}
  else detailOrder(el,29);
 });
 const item=rowFor(card);
 // O campo é a referência da própria cota CVM exibida, não a data global.
 const rawDate=String(item?.row?.['Data Rentabilidade Ref']||'').trim();
 const date=/^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)?rawDate:/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?rawDate.split('-').reverse().join('/'):'';
 const rawCota=String(item?.row?.['Cota (R$)']||'').trim();
 if(cotaMetric){
  let node=cotaMetric.querySelector('.mc8622-date');
  if(date&&rawCota&&!['—','-'].includes(rawCota)){
   if(!node){node=document.createElement('small');node.className='mc8622-date';cotaMetric.append(node);}
   const value='Ref.: '+date;if(node.textContent!==value)node.textContent=value;
  }else node?.remove();
 }
 const factLabels={
  'referencia':['Benchmark / referência',24],'benchmark / referencia':['Benchmark / referência',24],
  'estrategia':['Estratégia',25], 'tributacao':['Tributação',26],
  'novas aplicacoes':['Novas aplicações',45], 'antecipacao de resgate':['Antecipação de resgate',46]
 };
 grid.querySelectorAll('.fund-fact-mobile-v235').forEach(el=>{
  const label=el.querySelector(':scope > span'),spec=factLabels[norm(label?.textContent)];
  if(spec){mobileCopy(label,spec[0]);detailOrder(el,spec[1]);}
  else detailOrder(el,29);
 });
 Array.from(hours.children).forEach((el,i)=>{
  const label=el.querySelector(':scope > span');
  if(i===0)mobileCopy(label,'Horário de aplicação');
  if(i===1)mobileCopy(label,'Horário de resgate');
  detailOrder(el,41+i);
 });
 let liquidity=panel.querySelector('.mc8622-liquidity-head');
 if(!liquidity){liquidity=document.createElement('div');liquidity.className='mc8622-liquidity-head';liquidity.setAttribute('role','heading');liquidity.setAttribute('aria-level','4');liquidity.textContent='Movimentação e liquidez';panel.append(liquidity);}
 detailOrder(liquidity,40,true);
 detailOrder(facts.querySelector('.fund-operation-note-v235'),50,true);
 for(const el of panel.children){
  if(el===metrics||el===facts||el===head||el===liquidity||el.classList.contains('mc8622-close')||el.classList.contains('mc863-section'))continue;
  detailOrder(el,el.classList.contains('v9328-detail')?55:el.matches('.fund-card-mobile-docs,.fund-card-docs-empty')?60:el.classList.contains('fund-card-mobile-detail')?70:75,true);
 }
 const note=panel.querySelector('.fund-quick-note-title');
 if(note&&note.textContent.trim()!=='Leitura consultiva')mobileCopy(note,'Leitura consultiva');
 let close=panel.querySelector('.mc8622-close');
 if(!close){
  close=document.createElement('button');close.type='button';close.className='mc8622-close';close.textContent='↑ Recolher detalhes';
  close.addEventListener('click',event=>{
   event.preventDefault();event.stopPropagation();
   if(!active()||!card.classList.contains('open'))return;
   const trigger=card.querySelector('.fund-card-detail-btn');
   if(!trigger)return;
   trigger.click();
   requestAnimationFrame(()=>{
    if(!card.isConnected)return;
    trigger.focus({preventScroll:true});
    const bounds=card.getBoundingClientRect();
    if(bounds.top<0||bounds.bottom>window.innerHeight-64)card.scrollIntoView({block:'start',behavior:'instant'});
    schedule();
   });
  });
  panel.append(close);
 }
 detailOrder(close,90,true);
 panel.setAttribute('data-mc8622-ready','');
 refineSections(panel,card);
}
// V932.8.63 — controles de apresentação sobre os campos existentes.
const sectionSpecs=[
 ['facts','Características',20],['liquidity','Movimentação e liquidez',40],
 ['docs','Documentos oficiais',59],['reading','Leitura consultiva',69]
];
let sectionId=0;
// V932.8.65 — estado de leitura por identidade do fundo, independente do DOM.
const mobileDetailStates=new Map();
function detailKey(card){
 const item=rowFor(card);
 const name=String(item?.row?.Fundo||card.querySelector('.fund-card-list-name')?.textContent||'').trim();
 const cnpj=String(item?.row?.CNPJ||card.querySelector('.fund-cnpj-value-mobile-v238')?.textContent||'').replace(/\D/g,'');
 const code=String(card.querySelector('.fund-code-chip')?.textContent||'').trim();
 return name?JSON.stringify([cnpj,code,name]):null;
}
function detailState(card){
 const key=detailKey(card);if(!key)return null;
 if(!mobileDetailStates.has(key))mobileDetailStates.set(key,{open:card.classList.contains('open'),sections:new Map()});
 return mobileDetailStates.get(key);
}
function captureDetailIntent(event){
 if(!active()||!cards)return;
 const trigger=event.target?.closest?.('.fund-card-detail-btn');
 const card=trigger?.closest('.fund-card-mobile-v26');
 if(!card||!cards.contains(card))return;
 const state=detailState(card);if(state)state.open=!card.classList.contains('open');
 schedule();
}
function restoreDetailState(card){
 const state=detailState(card);if(!state)return;
 if(card.classList.contains('open')!==state.open)card.classList.toggle('open',state.open);
 const panel=card.querySelector('.fund-card-list-expanded'),trigger=card.querySelector('.fund-card-detail-btn');
 const hidden=String(!state.open),expanded=String(state.open);
 if(panel&&panel.getAttribute('aria-hidden')!==hidden)panel.setAttribute('aria-hidden',hidden);
 if(trigger&&trigger.getAttribute('aria-expanded')!==expanded)trigger.setAttribute('aria-expanded',expanded);
}
function refineSections(panel,card){
 const byGroup={facts:[],liquidity:[],docs:[],reading:[]};
 for(const el of panel.querySelectorAll('[data-mc8622-order]')){
  if(el.classList.contains('mc863-section'))continue;
  const n=Number(el.style.getPropertyValue('--mc8622-order'));
  const group=n>20&&n<40?'facts':n>40&&n<=50?'liquidity':n===60?'docs':n===70?'reading':null;
  if(!group)continue;
  el.setAttribute('data-mc863-group',group);
  if(!el.id){el.id='mc863-field-'+(++sectionId);el.setAttribute('data-mc863-id','');}
  byGroup[group].push(el);
 }
 for(const [key,label,order] of sectionSpecs){
  let button=panel.querySelector('.mc863-section[data-section="'+key+'"]');
  if(!byGroup[key].length){button?.remove();continue;}
  if(!button){
   button=document.createElement('button');button.type='button';button.className='mc863-section';button.dataset.section=key;
   button.textContent=label;button.setAttribute('aria-expanded',String(detailState(card)?.sections.get(key)??(key==='facts')));
   button.addEventListener('click',event=>{
    event.preventDefault();event.stopPropagation();
    if(!active())return;
    const open=button.getAttribute('aria-expanded')!=='true';
    detailState(card)?.sections.set(key,open);
    button.setAttribute('aria-expanded',String(open));panel.toggleAttribute('data-mc863-open-'+key,open);
    if(!open)requestAnimationFrame(()=>{if(button.isConnected&&button.getBoundingClientRect().top<0)button.scrollIntoView({block:'nearest',behavior:'instant'});});
   });
   panel.append(button);
  }
  const ids=byGroup[key].map(el=>el.id).join(' ');
  if(button.getAttribute('aria-controls')!==ids)button.setAttribute('aria-controls',ids);
  detailOrder(button,order,true);
  panel.toggleAttribute('data-mc863-open-'+key,button.getAttribute('aria-expanded')==='true');
 }
 panel.setAttribute('data-mc863-accordion','');
}
function clearSections(){
 if(!cards)return;
 cards.querySelectorAll('.mc863-section').forEach(el=>el.remove());
 cards.querySelectorAll('[data-mc863-group]').forEach(el=>el.removeAttribute('data-mc863-group'));
 cards.querySelectorAll('[data-mc863-id]').forEach(el=>{el.removeAttribute('id');el.removeAttribute('data-mc863-id');});
 cards.querySelectorAll('[data-mc863-accordion]').forEach(el=>{
  el.removeAttribute('data-mc863-accordion');
  for(const [key] of sectionSpecs)el.removeAttribute('data-mc863-open-'+key);
 });
}
function syncCompareCount(){
 const link=$('mf860Nav')?.querySelector('[data-v875-go="comparador"]');
 if(!mq.matches||!link)return;
 let n=0;
 try{n=typeof comparSet!=='undefined'?comparSet.size:Number($('comparNavCountV723')?.textContent)||0;}catch(e){}
 let badge=link.querySelector('.mc863-count');
 if(!n){badge?.remove();link.removeAttribute('aria-label');return;}
 if(!badge){badge=document.createElement('span');badge.className='mc863-count';badge.setAttribute('aria-hidden','true');link.append(badge);}
 if(badge.textContent!==String(n))badge.textContent=String(n);
 link.setAttribute('aria-label','Comparar · '+n+' fundo'+(n===1?' selecionado':'s selecionados'));
}
// V932.8.64 — busca integrada à navegação, nunca sobre os dados.
function syncSearchJump(){
 if(!searchJump)return;
 const nav=$('mf860Nav');
 if(nav&&searchJump.parentElement!==nav)nav.append(searchJump);
 const rect=$('searchInput')?.getBoundingClientRect();
 const visible=!!(nav&&active()&&rect&&rect.bottom<0&&!root.hasAttribute('data-mf860-keyboard'));
 if(searchJump.hidden===visible)searchJump.hidden=!visible;
}
function addSearchJump(){
 searchJump=document.createElement('button');searchJump.type='button';searchJump.id='mc863SearchJump';searchJump.hidden=true;
 searchJump.setAttribute('aria-label','Voltar à busca de fundos');searchJump.title='Voltar à busca de fundos';
 searchJump.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>';
 searchJump.addEventListener('click',()=>{
  if(!active())return;
  const input=$('searchInput');if(!input)return;
  input.scrollIntoView({block:'center',behavior:'instant'});input.focus({preventScroll:true});syncSearchJump();
 });
 const input=$('searchInput');
 if(input&&typeof IntersectionObserver!=='undefined'){
  searchObserver=new IntersectionObserver(syncSearchJump);searchObserver.observe(input);
 }
 syncSearchJump();
}
const appOriginals=new Map();
function refineCardHierarchy(card){
 const app=card.querySelector('.fund-card-list-left .application-min-v902');
 if(app&&!app.querySelector('.mc864-app-label')){
  const original=app.textContent;
  const match=original.match(/^\s*Aplicação inicial:\s*(.+)\s*$/i);
  if(match){
   const label=document.createElement('span');label.className='mc864-app-label';label.textContent='Aplicação inicial';
   const value=document.createElement('strong');value.className='mc864-app-value';value.textContent=match[1].trim();
   appOriginals.set(app,original);app.replaceChildren(label,value);
  }
 }
 const labels=card.querySelectorAll('.fund-card-perf-highlight-v68 .fund-card-perf-main-v68>small');
 for(const el of labels){
  mobileCopy(el,el.closest('.cdi')?'% do CDI em 12M':'Rentabilidade 12M');
 }
}
function restoreCardHierarchy(){
 for(const [el,value] of appOriginals)if(el.isConnected&&el.querySelector('.mc864-app-label'))el.textContent=value;
 appOriginals.clear();
}
function clearDetailPresentation(){
 if(!cards)return;
 clearSections();
 cards.querySelectorAll('.mc8622-date,.mc8622-liquidity-head,.mc8622-close').forEach(el=>el.remove());
 cards.querySelectorAll('[data-mc8622-order],[data-mc8622-wide],[data-mc8622-ready]').forEach(el=>{
  el.removeAttribute('data-mc8622-order');el.removeAttribute('data-mc8622-wide');el.removeAttribute('data-mc8622-ready');
 });
}
function present(card){
 restoreDetailState(card);
 refineCardHierarchy(card);
 refineDetails(card);
 const category=card.querySelector('.fund-card-list-tags .cat-badge');
 if(category&&/^ACOES$/i.test(category.textContent.trim()))mobileCopy(category,'AÇÕES');
 const page=card.querySelector('.fund-card-list-actions .fund-card-page-btn');
 if(page&&/^Página\s*[↗↑]$/i.test(page.textContent.trim()))mobileCopy(page,'Página');
 card.querySelectorAll('.fund-card-performance-v68 strong').forEach(el=>{
  const raw=el.textContent.trim(),isCdi=!!el.closest('.fund-card-perf-main-v68.cdi');
  if(!originals.has(el))originals.set(el,{text:raw,formatted:raw});
  const old=originals.get(el);
  if(raw!==old.formatted){old.text=raw;old.formatted=raw;}
  if(isCdi){
   const m=old.text.match(/^([+-]?\d+(?:[.,]\d+)?)\s*%\s*(?:do CDI)?$/i);
   if(m){const n=Number(m[1].replace(',','.'));if(Number.isFinite(n)){const v=fmt.format(n)+'%';old.formatted=v;if(el.textContent!==v)el.textContent=v;}}
  }
  const m=old.text.match(/^([+\-−]?\d+(?:[.,]\d+)?)\s*%/);
  const n=m?Number(m[1].replace('−','-').replace(',','.')):NaN;
  el.dataset.mc862Sign=Number.isFinite(n)&&n<0?'neg':!isCdi&&Number.isFinite(n)&&n>0?'pos':'neutral';
 });
 const actions=card.querySelector('.fund-card-list-actions');if(!actions)return;
 let b=actions.querySelector('.mc862Compare');
 const item=rowFor(card);
 if(!item||typeof comparToggle!=='function'||typeof comparSet==='undefined'){b?.remove();return;}
 if(!b){
  b=document.createElement('button');b.type='button';b.className='mc862Compare';
  b.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation();if(!active())return;
   const now=rowFor(card);if(!now)return;
   comparToggle(now.stable,now.row);schedule();
  });
  actions.insertBefore(b,actions.querySelector('.fund-card-detail-btn'));
 }
 const selected=comparSet.has(item.stable);
 const label=selected?'Selecionado':'Comparar';
 if(b.textContent!==label)b.textContent=label;
 b.setAttribute('aria-pressed',String(selected));
 b.setAttribute('aria-label',(selected?'Remover da comparação: ':'Selecionar para comparar: ')+item.row.Fundo);
}
function sync(){
 queued=false;syncCompareCount();syncSearchJump();if(!active()||!shell)return;
 refineTitle();
 syncSort();
 for(const el of copyOriginals.keys())if(!el.isConnected)copyOriginals.delete(el);
 for(const el of styleOriginals.keys())if(!el.isConnected)styleOriginals.delete(el);
 const n=filterCount(),label='Filtros'+(n?' ('+n+')':'');
 const caption=toggle.querySelector('span');if(caption.textContent!==label)caption.textContent=label;
 clear.hidden=!(n||$('searchInput')?.value.trim());
 const total=typeof filtered!=='undefined'&&Array.isArray(filtered)?filtered.length:null;
 const count=total===null?'Carregando fundos…':total.toLocaleString('pt-BR')+(total===1?' fundo encontrado':' fundos encontrados');
 const out=status.querySelector('span');if(out.textContent!==count)out.textContent=count;
 if(filterApply){
  const label=total===null?'Aplicar filtros':'Aplicar ('+total.toLocaleString('pt-BR')+')';
  if(filterApply.textContent!==label)filterApply.textContent=label;
 }
 syncStrategyMobileStyle();
 for(const el of originals.keys())if(!el.isConnected)originals.delete(el);
 for(const el of appOriginals.keys())if(!el.isConnected)appOriginals.delete(el);
 cards.querySelectorAll('.fund-card-mobile-v26').forEach(present);
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function disable(){
 observer?.disconnect();observer=null;searchObserver?.disconnect();searchObserver=null;searchJump?.remove();searchJump=null;restoreCardHierarchy();restoreCopy();clearDetailPresentation();open(false);toolbar?.remove();status?.remove();filterFooter?.remove();filterFooter=filterApply=null;
 for(const [el,old] of originals){if(el.isConnected&&el.textContent===old.formatted)el.textContent=old.text;el.removeAttribute('data-mc862-sign');}
 originals.clear();cards?.querySelectorAll('.mc862Compare').forEach(b=>b.remove());
 mobileDetailStates.clear();
 root.removeAttribute('data-mobile-catalog-v932862');shell=cards=toolbar=status=sort=toggle=clear=null;
}
function enable(){
 if(!active()){if(shell)disable();return;}
 if(shell){schedule();return;}
 const host=$('fundFilterShell'),box=$('mobileFundCards'),bar=host?.querySelector('.fund-primary-toolbar-v217');
 if(!host||!box||!bar||!$('mobileSortSelectV75')||!$('applicationOrderV902'))return;
 shell=host;cards=box;
 toolbar=document.createElement('div');toolbar.id='mc862Toolbar';
 toolbar.innerHTML='<button id="mc862Toggle" type="button" aria-expanded="false" aria-controls="mobileCategorySelectShellV74 strategyFilterV901 applicationFilterV902"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span>Filtros</span></button><select id="mc862Sort" aria-label="Ordenar fundos"></select>';
 status=document.createElement('div');status.id='mc862Status';status.innerHTML='<span aria-live="polite">Carregando fundos…</span><button id="mc862Clear" type="button" hidden>Limpar filtros</button>';
 bar.append(toolbar,status);toggle=$('mc862Toggle');sort=$('mc862Sort');clear=$('mc862Clear');
 toggle.addEventListener('click',()=>open(!shell.hasAttribute('data-mc862-open')));
 clear.addEventListener('click',()=>{$('clearFiltersTop')?.click();schedule();});
 sort.addEventListener('change',()=>{
  if(!active())return;
  const v=sort.value;
  if(v.startsWith('app:'))change($('applicationOrderV902'),v.slice(4));
  else change($('mobileSortSelectV75'),v);
  schedule();
 });
 root.setAttribute('data-mobile-catalog-v932862','');
 mountFilterFooter();
 addSearchJump();
 observer=new MutationObserver(schedule);
 observer.observe(shell,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-pressed','data-ux928-strategies']});
 observer.observe(cards,{subtree:true,childList:true,characterData:true});
 sync();
}
function init(){
 routeObserver=new MutationObserver(()=>{enable();syncCompareCount();syncSearchJump();});routeObserver.observe(root,{attributes:true,attributeFilter:['data-v875-view','data-mobile-foundation-v932860','data-mf860-keyboard']});
 const count=$('comparNavCountV723');if(count){countObserver=new MutationObserver(syncCompareCount);countObserver.observe(count,{subtree:true,childList:true,characterData:true});}
 window.addEventListener('scroll',syncSearchJump,{passive:true,capture:true});
 mq.addEventListener('change',enable);
 document.addEventListener('click',captureDetailIntent,true);
 document.addEventListener('input',schedule);document.addEventListener('change',schedule);document.addEventListener('click',schedule);
 document.addEventListener('elton:fund-cards-rendered',enable);
 window.addEventListener('pageshow',()=>{enable();syncCompareCount();});
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('load',enable,{once:true});
 enable();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
