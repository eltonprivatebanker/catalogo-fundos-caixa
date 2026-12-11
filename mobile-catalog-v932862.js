/* V932.8.62 — adaptador de apresentação do catálogo mobile. */
(function(){
'use strict';
const mq=matchMedia('(max-width:820px)'),root=document.documentElement,$=id=>document.getElementById(id);
let shell,cards,toolbar,status,sort,toggle,clear,observer,routeObserver,queued=false;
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
function present(card){
 const category=card.querySelector('.fund-card-list-tags .cat-badge');
 if(category&&/^ACOES$/i.test(category.textContent.trim()))mobileCopy(category,'AÇÕES');
 const page=card.querySelector('.fund-card-list-actions .fund-card-page-btn');
 if(page&&/^Página\s*[↗↑]$/i.test(page.textContent.trim()))mobileCopy(page,'Página');
 const detail=card.querySelector('.fund-card-list-actions .fund-card-detail-btn');
 if(detail&&/^(Detalhes|Ocultar)\s*[↓↑]$/i.test(detail.textContent.trim()))mobileCopy(detail,detail.textContent.trim().replace(/\s*[↓↑]$/,''));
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
 queued=false;if(!active()||!shell)return;
 refineTitle();
 syncSort();
 for(const el of copyOriginals.keys())if(!el.isConnected)copyOriginals.delete(el);
 const n=filterCount(),label='Filtros'+(n?' ('+n+')':'');
 const caption=toggle.querySelector('span');if(caption.textContent!==label)caption.textContent=label;
 clear.hidden=!(n||$('searchInput')?.value.trim());
 const raw=$('strategyCountV901')?.textContent.trim()||$('mobileCategorySelectResultV74')?.textContent.trim()||'';
 const match=raw.match(/\d[\d.]*/);
 const count=match?match[0]+' fundos encontrados':(typeof filtered!=='undefined'&&Array.isArray(filtered)?filtered.length+' fundos encontrados':'Carregando fundos…');
 const out=status.querySelector('span');if(out.textContent!==count)out.textContent=count;
 for(const el of originals.keys())if(!el.isConnected)originals.delete(el);
 cards.querySelectorAll('.fund-card-mobile-v26').forEach(present);
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function disable(){
 observer?.disconnect();observer=null;restoreCopy();open(false);toolbar?.remove();status?.remove();
 for(const [el,old] of originals){if(el.isConnected&&el.textContent===old.formatted)el.textContent=old.text;el.removeAttribute('data-mc862-sign');}
 originals.clear();cards?.querySelectorAll('.mc862Compare').forEach(b=>b.remove());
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
 observer=new MutationObserver(schedule);
 observer.observe(shell,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-pressed','data-ux928-strategies']});
 observer.observe(cards,{subtree:true,childList:true,characterData:true});
 sync();
}
function init(){
 routeObserver=new MutationObserver(enable);routeObserver.observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 mq.addEventListener('change',enable);
 document.addEventListener('input',schedule);document.addEventListener('change',schedule);document.addEventListener('click',schedule);
 document.addEventListener('elton:fund-cards-rendered',enable);
 window.addEventListener('pageshow',enable);
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('load',enable,{once:true});
 enable();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
