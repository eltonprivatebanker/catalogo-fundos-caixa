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
 const heading=h.closest('.section-title');if(heading){mobileStyle(heading,'position','absolute');mobileStyle(heading,'width','1px');mobileStyle(heading,'height','1px');mobileStyle(heading,'min-height','0px');mobileStyle(heading,'max-height','1px');mobileStyle(heading,'clip-path','inset(50%)');mobileStyle(heading,'overflow','hidden');mobileStyle(heading,'margin','0px');mobileStyle(heading,'padding','0px');}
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
function open(value){shell?.toggleAttribute('data-mc862-open',value);toggle?.setAttribute('aria-expanded',String(value));if(filterFooter)filterFooter.hidden=!value;}
// V932.8.117 — exclusões independentes da análise, somente mobile.
let exclusionBox=null,autoQuick=null;
const autoSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/></svg>';
function autoApi(){return window.__mobileAutoR135;}
function syncAutoQuick(){
 if(!autoQuick)return;
 const api=autoApi(),n=root.dataset.r332CatalogData==='ready'?api?.count():null,on=!!api?.active();
 mc120SetAttr(autoQuick,'aria-pressed',String(on));
 const label='Movimentação automática'+(Number.isInteger(n)?' · '+n+' '+(n===1?'fundo elegível':'fundos elegíveis'):'');
 mc120SetAttr(autoQuick,'aria-label',label);
 const value=Number.isInteger(n)?String(n):'—',out=$('mc135AutoCount');
 if(out&&out.textContent!==value)out.textContent=value;
 autoQuick.disabled=!api;
 if(api&&autoQuick.title!==api.source)autoQuick.title=api.source;
}
function mountAutoQuick(){
 autoQuick=document.createElement('button');autoQuick.id='mc135Auto';autoQuick.type='button';
 autoQuick.innerHTML=autoSvg+'<span class="mc135-label">Mov. automática</span><span id="mc135AutoCount" aria-hidden="true">—</span>';
 autoQuick.setAttribute('aria-pressed','false');
 autoQuick.addEventListener('click',()=>{if(!active())return;const api=autoApi();if(!api)return;mc120Expanded=null;api.set(!api.active());schedule();});
 syncAutoQuick();return autoQuick;
}
function makeAutoMark(short=false){
 const mark=document.createElement('span');mark.className='mc135AutoMark';
 mark.innerHTML=autoSvg+'<span>'+(short?'Mov. automática':'Movimentação automática')+'</span>';
 mark.title=autoApi()?.source||'Movimentação automática';
 mark.setAttribute('aria-label','Movimentação automática');return mark;
}
function presentAuto(card){
 const tags=card.querySelector('.fund-card-list-tags'),mark=tags?.querySelector('.mc135AutoMark');
 const item=rowFor(card),eligible=!!(item&&autoApi()?.eligible(item.row));
 if(!eligible||(autoApi()?.active()&&!card.classList.contains('open'))){mark?.remove();return;}
 if(tags&&!mark)tags.append(makeAutoMark());
}
/* R376 — atalho único Aplicação até 18h, somente catálogo mobile. */
const r373Labels={all:'Todos os horários',apply18:'Até 18h'};
function r373Parse(value){
 const m=String(value??'').trim().match(/^(\d{1,2})[:hH](\d{2})$/);
 if(!m||Number(m[1])>23||Number(m[2])>59)return null;
 return Number(m[1])*60+Number(m[2]);
}
function r373Limit(row,op){
 const meta=row?.__fundosMeta;
 const key=op==='apply'?'de_horario_limite':'de_horario_resgate';
 if(meta&&Object.prototype.hasOwnProperty.call(meta,key))return r373Parse(meta[key]);
 return r373Parse(row?.[op==='apply'?'Horário Limite Aplicação':'Horário Limite Resgate']);
}
function r373Captacao(row){
 const v=row?.__fundosMeta?.ic_aberto_captacao;
 if(typeof v==='boolean')return v;
 const status=String(row?.['Status de Captação']||'').trim().toLowerCase();
 return status==='aberto para captação'?true:status==='fechado para captação'?false:null;
}
function r373Eligible(row){
 const limit=r373Limit(row,'apply');
 return limit!==null&&limit>=1080&&r373Captacao(row)===true;
}
function r373Format(n){return n===null?'s/ horário':String(Math.floor(n/60)).padStart(2,'0')+'h'+(n%60?String(n%60).padStart(2,'0'):'');}
function r373Description(row){return 'Aplic. até '+r373Format(r373Limit(row,'apply'));}
let r373Mode='all',r373Button=null;
function r373Active(){return mq.matches&&r373Mode==='apply18';}
function r373Text(row){return r373Active()&&row?r373Description(row):'';}
function r373Refresh(){mc120Expanded=null;window.applyFilter?.();schedule();}
function r373Set(mode,refresh=true){
 if(!Object.hasOwn(r373Labels,mode))return;
 const changed=mode!==r373Mode;r373Mode=mode;
 if(changed&&refresh)r373Refresh();else schedule();
}
window.__mobileHoursR373=Object.freeze({active:r373Active,allows:row=>!r373Active()||r373Eligible(row),set:r373Set,mode:()=>r373Mode});
function r373Sync(){
 if(!r373Button)return;
 const on=r373Active();
 mc120SetAttr(r373Button,'aria-pressed',String(on));
 // Theme roles are applied directly to this isolated control, overriding legacy startup colors.
 const ink=on?'var(--radar-primary-ink)':'var(--radar-text)';
 const face=on?'var(--radar-primary)':'var(--radar-control)';
 const border=on?'var(--radar-primary)':'var(--radar-border)';
 const put=(el,k,v)=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!=='important')el.style.setProperty(k,v,'important');};
 put(r373Button,'background',face);put(r373Button,'border-color',border);put(r373Button,'opacity','1');
 for(const el of [r373Button,...r373Button.querySelectorAll('span,svg')]){put(el,'color',ink);put(el,'-webkit-text-fill-color',ink);put(el,'opacity','1');}
 for(const el of r373Button.querySelectorAll('svg'))put(el,'stroke','currentColor');

}
// R377 — geometry belongs to the mobile toolbar; use theme-responsive CSS variables.
// Explicit inline geometry avoids older high-specificity two-column rules on this inherited toolbar.
function r377Layout(){
 toolbar.dataset.r377Quick='';
 const put=(el,props)=>{if(el)for(const [k,v] of Object.entries(props))el.style.setProperty(k,v,'important');};
 put(toolbar,{display:'flex','flex-wrap':'nowrap','align-items':'center',gap:'var(--r377-gap,6px)',width:'100%','max-width':'100%','min-width':'0','overflow-x':'auto','overflow-y':'hidden','box-sizing':'border-box',padding:'0',margin:'var(--r381-before-gap,6px) 0 var(--r377-after-gap,10px)'});
 const buttons=[...toolbar.querySelectorAll(':scope > #mc862Toggle,:scope > #mc135Auto,:scope > #r373Hours')];
 for(const button of buttons){
  put(button,{display:'flex',flex:'1 0 auto',width:'auto','min-width':'0','max-width':'none','height':'44px','min-height':'44px','max-height':'44px','box-sizing':'border-box','border-radius':'var(--mds-radius,8px)','align-items':'center','justify-content':'center',gap:'var(--r377-inner-gap,3px)',padding:'0 var(--r377-pad,3px)',margin:'0','font-size':'var(--r377-font,11px)','white-space':'nowrap','line-height':'1.2'});
  // R380: equalize the actual pseudo-element face, not just the touch area.
  put(button,{'--mds-touch':'44px','--mds-filter-visual':'44px'});
  if(button.id==='r373Hours')button.style.removeProperty('display'); // Mobile CSS owns visibility across the desktop breakpoint.
  for(const label of button.querySelectorAll(':scope > span:not(.mc167-filter-count)'))put(label,{flex:'0 0 auto','white-space':'nowrap','font-size':'inherit','min-width':'0',margin:'0',padding:'0'});
  for(const icon of button.querySelectorAll(':scope > svg'))put(icon,{width:'var(--r377-icon,13px)',height:'var(--r377-icon,13px)',flex:'0 0 var(--r377-icon,13px)',margin:'0'});
 }
 put(toolbar.querySelector('.mc167-filter-count'),{'min-width':'16px',width:'auto',height:'16px',padding:'0 3px','font-size':'10px',flex:'0 0 auto',margin:'0'});
 put(toolbar.querySelector('#mc862Sort'),{display:'none'});
}
function r373Mount(){
 r373Button=document.createElement('button');r373Button.type='button';r373Button.id='r373Hours';
 r373Button.title='Fundos com captação aberta e limite de aplicação às 18h ou posterior (Brasília), conforme cadastro. Confirme no canal.';
 r373Button.setAttribute('aria-label','Fundos com aplicação até 18h');
 r373Button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Até 18h</span><svg class="r375-hours-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
 toolbar.append(r373Button);
 r377Layout();
 r373Button.addEventListener('click',()=>{if(active())r373Set(r373Active()?'all':'apply18');});
 r373Sync();
}
function r373Unmount(){r373Button?.remove();r373Button=null;cards?.querySelectorAll('.r373-hour-mark').forEach(x=>x.remove());}
// R380: shared compact operational line. Inline theme roles outrank legacy gold list marks.
function r380Mark(mark){
 const props={display:'inline-flex','align-items':'center',gap:'3px',padding:'0',margin:'0',border:'0',background:'transparent',color:'var(--radar-muted)','-webkit-text-fill-color':'var(--radar-muted)',font:'550 10px/1.35 Inter,system-ui,sans-serif','white-space':'nowrap','flex':'0 0 auto'};
 for(const [k,v] of Object.entries(props))if(mark.style.getPropertyValue(k)!==v||mark.style.getPropertyPriority(k)!=='important')mark.style.setProperty(k,v,'important');
}
// R382: distinguish the application cut-off from automatic movement.
function r382HourContent(mark,value){
 let label=mark.querySelector('.r382-hour-label');
 if(!label){
  mark.innerHTML='<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" class="r382-hour-clock"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span class="r382-hour-label"></span>';
  label=mark.querySelector('.r382-hour-label');
 }
 const text=value.replace(/^Aplic\. até /,'Até ');
 if(label.textContent!==text)label.textContent=text;
 const aria=value.replace(/^Aplic\. /,'Aplicação ');if(mark.getAttribute('aria-label')!==aria)mark.setAttribute('aria-label',aria);
}
function r380Operations(parent,marks){
 let group=parent.querySelector(':scope > .r380-operations');
 if(!marks.length){group?.remove();return;}
 if(!group){group=document.createElement('span');group.className='r380-operations';parent.append(group);}
 const paired=marks.some(m=>m.classList.contains('mc135AutoMark'))&&marks.some(m=>m.classList.contains('r373-hour-mark'));
 for(const mark of marks){
  r380Mark(mark);
  if(mark.classList.contains('r373-hour-mark')){
   let dot=mark.querySelector('.r382-operation-separator');
   if(paired&&!dot){dot=document.createElement('span');dot.className='r382-operation-separator';dot.setAttribute('aria-hidden','true');dot.textContent='·';mark.prepend(dot);}
   else if(!paired)dot?.remove();
  }
  if(mark.parentElement!==group)group.append(mark);
 }
}
function r373Card(card){
 const tags=card.querySelector('.fund-card-list-tags');if(!tags)return;
 let mark=tags.querySelector('.r373-hour-mark');
 const value=r373Text(rowFor(card)?.row);
 if(!value){mark?.remove();mark=null;}
 else {if(!mark){mark=document.createElement('span');mark.className='r373-hour-mark';tags.append(mark);}
  r382HourContent(mark,value);}
 r380Operations(tags,[tags.querySelector('.mc135AutoMark'),mark].filter(Boolean));
}
const exclusionState=window.__mobileExclusionsV9328117.catalog; // V932.8.117.1: limpar categoria isoladamente preserva exclusões.
function publishExclusions(){window.dispatchEvent(new Event('mobile-exclusions-v9328119'));}
function syncComparatorExclusions(){
 if(!mq.matches)return;
 for(const [id,key] of [['comparWorkspaceSearchV723','workspace'],['comparPickerSearch','picker'],['comparQuickAddSearchV724','quick']]){
  const input=$(id),parent=input?.closest('label')||input?.parentElement;if(!parent||!parent.parentElement)continue;
  let button=$('mc119-comparator-'+key);
  if(!button){button=document.createElement('button');button.type='button';button.id='mc119-comparator-'+key;button.className='mobile119-exclude mc119-comparator';button.textContent='Ocultar monoação e FMP';button.setAttribute('aria-label','Ocultar fundos monoação e FMP');button.addEventListener('click',()=>{if(!mq.matches)return;const next=!(exclusionState.mono&&exclusionState.fmp);exclusionState.mono=exclusionState.fmp=next;publishExclusions();});parent.after(button);}
  const both=exclusionState.mono&&exclusionState.fmp;button.setAttribute('aria-pressed',String(both));button.dataset.partial=String(!both&&(exclusionState.mono||exclusionState.fmp));
 }
}
function refreshComparatorExclusions(){
 syncComparatorExclusions();
 if(typeof comparWorkspaceRenderV723==='function'&&root.dataset.v875View==='comparador')comparWorkspaceRenderV723({preserveScroll:true});
 if(typeof comparPickerRenderV721==='function'&&$('comparPickerOverlay')?.classList.contains('open'))comparPickerRenderV721();
 if(typeof comparQuickAddRenderV724==='function'&&$('comparQuickAddV724')&&!$('comparQuickAddV724').hidden)comparQuickAddRenderV724();
}
let r345ExclusionRows=null,r345ExclusionCounts={mono:null,fmp:null};
function syncExclusions(){
 const rules=window.__mobileExclusionsV9328117;
 const rows=typeof allRows!=='undefined'&&Array.isArray(allRows)?allRows:null;
 if(rows!==r345ExclusionRows){
  r345ExclusionRows=rows;r345ExclusionCounts={mono:null,fmp:null};
  if(rows&&rules){r345ExclusionCounts.mono=rows.filter(rules.isMono).length;r345ExclusionCounts.fmp=rows.filter(rules.isFmp).length;}
 }
 for(const key of ['mono','fmp']){
  const c=$('mc117-'+key),n=$('mc118-count-'+key);
  if(c)c.checked=exclusionState[key];
  if(n){const count=r345ExclusionCounts[key];
   const text=count===null?'':String(count);if(n.textContent!==text)n.textContent=text;
   n.title='Quantidade no catálogo completo';}
 }
}
function mountExclusions(){
 exclusionBox=document.createElement('fieldset');exclusionBox.id='mc117Exclusions';
 const legend=document.createElement('legend');legend.textContent='Excluir da visualização';exclusionBox.append(legend);
 for(const [key,label] of [['mono','Fundos monoação'],['fmp','FMP / FGTS']]){
  const row=document.createElement('label'),c=document.createElement('input'),t=document.createElement('span');
  c.type='checkbox';c.id='mc117-'+key;c.checked=exclusionState[key];t.textContent=label;
  c.addEventListener('change',()=>{if(!active())return;exclusionState[key]=c.checked;publishExclusions();});
  const count=document.createElement('small');count.id='mc118-count-'+key;count.style.cssText='margin-left:auto;color:var(--radar-muted);font:500 12px/1.3 Inter,system-ui,sans-serif;flex:none';count.setAttribute('aria-hidden','true');row.append(c,t,count);exclusionBox.append(row);
 }
 shell.append(exclusionBox);syncExclusions();
}
function resetExclusions(){if(!mq.matches)return;exclusionState.mono=exclusionState.fmp=false;syncExclusions();publishExclusions();}
function filterCount(){
 return [!!$('mobileAudienceSelectV609')?.value,!!$('mobileCategorySelectV74')?.value,!!$('mobileRiskSelectV198')?.value,!!$('applicationLimitV902')?.value.trim(),!!$('toggleSemDados')?.checked,!!$('strategyToggleV901')?.classList.contains('v915-selected'),(exclusionState.mono||exclusionState.fmp),!!autoApi()?.active(),r373Active()].filter(Boolean).length;
}
// V932.8.67: a aplicação continua instantânea pelo motor nativo.
// O botão apenas conclui a edição e recolhe o painel.
function mountFilterFooter(){
 if(filterFooter)return;
 filterFooter=document.createElement('div');filterFooter.id='mc867FilterFooter';filterFooter.hidden=!shell.hasAttribute('data-mc862-open');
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
 #strategyOptionsV901 input{width:16px;height:16px;margin:0;accent-color:var(--radar-accent,#82b8dc)}
 .strategy-panel-footer-v908{padding-top:8px;gap:7px;flex-wrap:nowrap}
 .strategy-panel-footer-v908 button{flex:1 1 0;min-width:0;min-height:44px}
 #strategyApplyV908{flex:1.2 1 0;background:var(--radar-accent,#82b8dc);background-image:none;color:var(--radar-accent-ink,#102334);border-color:var(--radar-accent,#82b8dc)}
 }`;
 shadow.append(style);
}
// V932.8.68 — os seletores nativos continuam sendo a fonte de estado.
const mc868Triggers=new Map();
let mc868Dialog=null,mc868Invoker=null,mc870Chips=null,mc870Pager=null,mc870PaginationObserver=null;
const mc868Metrics=[['base','Padrão do catálogo'],['dia','Dia'],['mes','Mês'],['ano','Ano'],['m12','12 meses'],['cdi','% do CDI em 12M'],['app','Aplicação inicial']];
function mc868SortOptions(){
 const native=$('mobileSortSelectV75');if(!native)return;
 for(const [value,label] of [['mes_asc','Menor rentabilidade no mês'],['dia_asc','Menor rentabilidade no dia']]){
  if(!Array.from(native.options).some(o=>o.value===value))native.add(new Option(label,value));
 }
}
function mc868Mode(value){
 if(value==='base'||!value)return ['base','desc'];
 if(value.startsWith('app:'))return ['app',value.slice(4)];
 const [metric,dir]=value.split('_');return [metric,dir==='asc'?'asc':'desc'];
}
function mc868SortValue(metric,dir){return metric==='base'?'base':metric==='app'?'app:'+dir:metric+'_'+dir;}
function r349OptionLabel(opt){const label=opt?.textContent.trim()||'Todos';return label==='RF Curto'?'RF curto prazo':label;}
function mc868Label(select){
 if(select!==sort)return r349OptionLabel(select.selectedOptions[0]);
 const [metric,dir]=mc868Mode(select.value);
 const name={dia:'Dia',mes:'Mês',ano:'Ano',m12:'12 meses',cdi:'% CDI 12M',app:'Aplic. inicial'}[metric]||'Padrão';
 return metric==='base'?'Ordenar: padrão':name+(dir==='asc'?' ↑':' ↓');
}
function mc868Button(label,cls=''){
 const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;
}
function mc868Close(restore=true,fromHistory=false){
 const dialog=mc868Dialog,invoker=mc868Invoker;mc868Dialog=mc868Invoker=null;
 if(dialog&&!fromHistory)window.__mobileHistoryV932875?.close('catalog-dialog');
 if(dialog?.open)dialog.close();
 dialog?.remove();
 if(restore&&invoker?.isConnected)invoker.focus({preventScroll:true});
}
// R336 — the list already has period shortcuts; show only its current return criterion.
function mc336SortChoices(metric,compact){
 if(!compact)return mc868Metrics;
 const period=mc335PeriodItems.some(p=>p[0]===metric)?metric:'m12';
 const label=mc335PeriodItems.find(p=>p[0]===period)[1];
 return [[period,'Rentab. · '+label],...mc868Metrics.filter(([key])=>['base','cdi','app'].includes(key))];
}
function mc868Open(select,invoker,title){
 if(!active()||!select||!invoker)return;
 mc868Close(false);
 const dialog=document.createElement('dialog');dialog.id='mc868Dialog';dialog.setAttribute('aria-labelledby','mc868DialogTitle');
 const panel=document.createElement('div');panel.className='mc868-panel';
 const compact=select===sort&&mc120Mode==='lista';
 if(select===sort)dialog.dataset.mc871Sort='';if(compact)dialog.dataset.r336Compact='';
 const head=document.createElement('header');const h=document.createElement('h2');h.id='mc868DialogTitle';h.textContent=title;
 const close=mc868Button('×','mc868-close');close.setAttribute('aria-label','Fechar sem aplicar');close.addEventListener('click',()=>mc868Close());head.append(h,close);
 const body=document.createElement('div');body.className='mc868-body';
 const footer=document.createElement('footer');footer.className='mc868-footer';
 const direction=document.createElement('div');direction.className='mc870-direction';
 let value=select.value,[metric,dir]=mc868Mode(value);
 const sortChoices=mc336SortChoices(metric,compact);
 function makeOption(label,selected,onClick){
  const b=mc868Button(label,'mc868-option');b.setAttribute('aria-pressed',String(selected));
  b.addEventListener('click',onClick);return b;
 }
 function render(){
  const scroll=body.scrollTop;
  body.replaceChildren();direction.replaceChildren();direction.hidden=true;
  if(select===sort){
   const cap=document.createElement('p');cap.className='mc868-caption';cap.textContent='Critério';body.append(cap);
   for(const [key,label] of sortChoices){
    if(!Array.from(select.options).some(o=>o.value===mc868SortValue(key,'desc')||o.value===mc868SortValue(key,'asc')))continue;
    body.append(makeOption(label,metric===key,()=>{metric=key;if(!Array.from(select.options).some(o=>o.value===mc868SortValue(metric,dir)))dir='desc';render();body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});}));
   }
   if(metric!=='base'){
    const cap=document.createElement('p');cap.className='mc868-caption';cap.textContent='Sentido da ordenação';direction.hidden=false;direction.append(cap);
    const choices=document.createElement('div');choices.className='mc868-directions';
    for(const [key,label] of [['desc','Maior para menor'],['asc','Menor para maior']]){
     const b=makeOption(label,dir===key,()=>{dir=key;render();direction.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});});
     b.disabled=!Array.from(select.options).some(o=>o.value===mc868SortValue(metric,key));choices.append(b);
    }
    direction.append(choices);
   }else if(!compact){
    const hint=document.createElement('p');hint.className='mc871-sort-hint';hint.textContent='Escolha um critério para definir o sentido da ordenação.';direction.hidden=false;direction.append(hint);
   }
  }else{
   for(const opt of select.options)if(!opt.disabled)body.append(makeOption(r349OptionLabel(opt),value===opt.value,()=>{value=opt.value;render();}));
  }
  body.scrollTop=scroll;
 }
 const cancel=mc868Button('Cancelar','mc868-cancel');cancel.addEventListener('click',()=>mc868Close());
 const apply=mc868Button('Aplicar','mc868-primary');
 apply.addEventListener('click',()=>{
  if(!active()){mc868Close(false);return;}
  const chosen=select===sort?mc868SortValue(metric,dir):value;
  if(Array.from(select.options).some(o=>o.value===chosen)&&select.value!==chosen)change(select,chosen);
  mc868Close();schedule();
 });
 footer.append(cancel,apply);panel.append(head,body,direction,footer);dialog.append(panel);document.body.append(dialog);
 mc868Dialog=dialog;mc868Invoker=invoker;
 dialog.addEventListener('cancel',e=>{e.preventDefault();mc868Close();});
 dialog.addEventListener('click',e=>{if(e.target===dialog)mc868Close();});
 render();
 try{dialog.showModal();close.focus({preventScroll:true});window.__mobileHistoryV932875?.open('catalog-dialog',()=>mc868Close(true,true));}catch(e){mc868Close();}
}
function mc868SyncMenus(){
 if(!active()||!shell)return;
 for(const [select,title] of [[sort,'Ordenar fundos'],[$('mobileCategorySelectV74'),'Selecionar categoria'],[$('mobileRiskSelectV198'),'Selecionar perfil de risco']]){
  if(!select||!select.parentElement)continue;
  let b=mc868Triggers.get(select);
  if(!b?.isConnected){
   b=mc868Button('','mc868-trigger');b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',title);
   if(select===sort){b.id='r349Sort';status.insertBefore(b,mc120Control);}else select.after(b);select.setAttribute('data-mc868-native','');mc868Triggers.set(select,b);
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();mc868Open(select,b,title);});
  }
  const label=mc868Label(select);
   if(select===sort){
    const [metric,dir]=mc868Mode(select.value);
    const visible=metric==='base'||(mc120Mode==='lista'&&mc335PeriodItems.some(p=>p[0]===metric))?'Ordenar':label.replace(/ [↑↓]$/,'');
    const key=metric+':'+dir+':'+visible;
    if(b.dataset.mc167Sort!==key){
     const glyph=metric==='base'?'M4 5h16M7 10h10M10 15h4':dir==='asc'?'M7 20V4m-4 4 4-4 4 4M14 8h7M14 13h5M14 18h3':'M7 4v16m-4-4 4 4 4-4M14 6h7M14 11h5M14 16h3';
     b.innerHTML='<svg class="mc167-sort-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyph+'"/></svg><span class="mc167-sort-label"></span>';
     b.querySelector('.mc167-sort-label').textContent=visible;
     b.dataset.mc167Sort=key;
     b.setAttribute('aria-label','Ordenar fundos: '+label.replace(/ [↑↓]$/,'')+(metric==='base'?'':dir==='asc'?', menor para maior':', maior para menor'));b.title=b.getAttribute('aria-label');
    }
   }else if(b.textContent!==label)b.textContent=label;
 }

}
function mc868RestoreMenus(){
 mc868Close(false);
 for(const [select,b] of mc868Triggers){select.removeAttribute('data-mc868-native');b.remove();}
 mc868Triggers.clear();
}
function syncSort(){
 const native=$('mobileSortSelectV75'),app=$('applicationOrderV902');if(!native||!app||!sort)return;
 mc868SortOptions();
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
  if(stable<0||!row)return null;
  // R348 — immutable native identity survives cosmetic changes (PETROBRAS → Petrobras).
  // The displayed name is never used to associate a new native card with financial data.
  const code=s=>String(s??'').replace(/\D/g,'').replace(/^0+(?=\d)/,'');
  const digits=s=>String(s??'').replace(/\D/g,'');
  if(card.hasAttribute('data-r348-siart')||card.hasAttribute('data-r348-cnpj')){
   const sid=card.dataset.r348Siart,id=card.dataset.r348Cnpj;
   if(!/^\d+$/.test(sid||'')||!/^\d{14}$/.test(id||'')||code(row.codfundo)!==sid||digits(row.CNPJ)!==id)return null;
  }else{
   // Compatibility with older/contingency cards: normalize only visual spelling and verify code when present.
   const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase();
   if(norm(row.Fundo)!==norm(card.querySelector('.fund-card-list-name')?.textContent))return null;
   const chip=card.querySelector('.fund-code-chip')?.textContent;
   if(chip&&code(row.codfundo)&&code(chip)!==code(row.codfundo))return null;
  }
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
// V932.8.69 — formatação exclusivamente visual; os valores de origem não mudam.
function mc869Patrimonio(raw){
 let millions;
 if(typeof raw==='number')millions=raw;
 else{
  const str=String(raw??'').trim().replace(/\s/g,'');
  if(!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(str))return null;
  millions=Number(str.replace(/\./g,'').replace(',','.'));
 }
 if(!Number.isFinite(millions)||millions<0)return null;
 const reais=millions*1e6;
 if(!Number.isFinite(reais))return null;
 const scale=reais>=1e9?[1e9,' bi']:reais>=1e6?[1e6,' mi']:reais>=1e3?[1e3,' mil']:[1,''];
 return 'R$ '+fmt.format(reais/scale[0])+scale[1];
}
function mc869Prazo(raw){
 const match=String(raw??'').trim().match(/^D\+\s*(\d+)\s*\(\s*(du|dc|dias úteis|dias corridos)\s*\)$/i);
 if(!match)return null;
 const unit=/^(du|dias úteis)$/i.test(match[2])?'dias úteis':'dias corridos';
 return 'D+'+Number(match[1])+' ('+unit+')';
}
// R178 — apresentação operacional mobile; não altera os dados da carteira.
function mc178Horario(raw){
 const v=String(raw??'').trim();
 if(!v||/^(?:[-—–]+|n\/a|null|undefined|não informad[oa]|não se aplica)$/i.test(v))return 'Não informado';
 const m=v.match(/^(\d{1,2})(?:(?:\s*[:hH]\s*)(\d{2})|[hH])?$/);
 if(m&&Number(m[1])<=23&&Number(m[2]||0)<=59)return String(Number(m[1])).padStart(2,'0')+'h'+(Number(m[2]||0)?m[2]:'');
 return v;
}
function mc178Prazo(raw){
 const v=String(raw??'').trim();
 if(!v||/^(?:[-—–]+|\(\s*(?:du|dc|dias úteis|dias corridos)\s*\)|não informad[oa])$/i.test(v))return 'Não informado';
 const p=mc869Prazo(v);
 return p?p.replace(/ \(dias úteis\)$/,''):v;
}
// R179 — hierarquia operacional, exclusivamente na apresentação mobile.
function mc179StatusRow(el,value){
 for(const [prop,v] of Object.entries({'flex-direction':'row','align-items':'center','justify-content':'space-between','gap':'8px','padding':'5px 0','border-bottom':'1px solid var(--radar-divider,#273447)'}))mobileStyle(el,prop,v);
 mobileStyle(value,'text-align','right');
 mobileStyle(value,'flex-shrink','0');
 mobileStyle(value,'max-width','53%');
}
// R242 — formatação monetária apenas visual, sem arredondar a precisão da cota.
function mc242Cota(raw){
 const text=String(raw??'').trim().replace(/^R\$\s*/,'');
 const m=text.match(/^(\d+|\d{1,3}(?:\.\d{3})+)(?:,(\d+))?$/);
 const decimal=m?null:text.match(/^(\d+)\.(\d+)$/);
 if(!m&&!decimal)return null;
 const integer=(m?m[1]:decimal[1]).replace(/\./g,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
 const fraction=(m?m[2]:decimal[2])||'00';
 // R265.2: six decimal places in the commercial mobile UI, using decimal strings.
 const digits=integer.replace(/\./g,'')+fraction.padEnd(7,'0').slice(0,7);
 const rounded=BigInt(digits.slice(0,-1))+(Number(digits.slice(-1))>=5?1n:0n);
 const result=rounded.toString().padStart(7,'0');
 return 'R$ '+result.slice(0,-6).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+result.slice(-6);
}
// R244 — Boletim Comercial dentro dos documentos, sem alterar a base ou o desktop.
// R246 — índice documental independente do filtro de documentos homologados.
let mc246Index=null,mc246Audit=null,mc246Loading=false;
function mc246LoadDocs(){
 if(mc246Loading||mc246Index||!mq.matches||!['catalogo','rankings','comparador'].includes(root.dataset.v875View)&&!$('comparOverlay')?.classList.contains('open'))return;
 mc246Loading=true;
 const read=async path=>{const r=await fetch(new URL(path,document.baseURI),{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);return r.json();};
 Promise.all([read('fundos_caixa.json'),read('laboratorio-integracao/auditoria_documentos_v9276.json')]).then(([index,audit])=>{
  if(!index.por_cnpj||audit.version!==1||!audit.entries)throw Error('Índice documental incompatível');
  mc246Index=index.por_cnpj;mc246Audit=audit.entries;
 }).catch(()=>{}).finally(()=>{mc246Loading=false;if(active())schedule();if(r248Dialog?.open)r248RenderDocs();r249CompareDocs();});
}
function mc244Boletim(row,card){
 const digits=v=>String(v??'').replace(/\D/g,'');
 const canonical=v=>String(v??'').trim().replace(/^0+(?=\d)/,'');
 const chip=card?.querySelector('.fund-code-chip')?.textContent||'';
 const code=canonical(mc136ProductCode(row,card)?.value||chip.match(/SIART\s+(\d+)/i)?.[1]);
 const cnpj=digits(row?.CNPJ)||digits(card?.querySelector('.fund-cnpj-value-mobile-v238')?.textContent);
 if(!/^\d{1,12}$/.test(code)||!/^\d{14}$/.test(cnpj))return null;
 const validUrl=raw=>{try{const u=new URL(raw);const m=u.pathname.match(/^\/downloads\/aplicacao-financeira-laminas-comerciais\/LAC_(\d+)\.pdf$/i);return u.protocol==='https:'&&u.hostname==='www.caixa.gov.br'&&!u.username&&!u.password&&!u.port&&m&&canonical(m[1])===code?u.href:'';}catch(e){return '';}};
 const isBoletim=d=>d?.csvKey==='doc_boletim'||/boletim comercial|l[aâ]mina comercial/i.test(String(d?.label||''));
 const key=code+'|'+cnpj;
 const audit=mc246Audit?.[key]?.boletim||(typeof v9276DocAudit!=='undefined'?v9276DocAudit[key]?.boletim:null);
 if(['missing','mismatch'].includes(audit?.status))return null;
 let docs=[];
 if(row){try{if(typeof v9276DocumentInfo==='function')docs=v9276DocumentInfo(row).list||[];}catch(e){}}
 if(docs.some(d=>isBoletim(d)&&['missing','mismatch'].includes(d.state)))return null;
 const entry=docs.find(d=>isBoletim(d)&&validUrl(d.url)&&['verified','registered','candidate'].includes(d.state));
 const old=mc246Index?.[cnpj]||(typeof _fundosDocMap!=='undefined'?_fundosDocMap[cnpj]:null);
 const matched=old&&digits(old.cnpj)===cnpj&&canonical(old.codfundo)===code;
 const legacy=matched?validUrl(old.docs?.boletim):'';
 const registered=validUrl(row?.doc_boletim)||validUrl(row?.__fundosMeta?.de_link_boletim_comercial);
 const quick=validUrl(card?.querySelector('.fund-card-boletim-quick-btn')?.href);
 const url=validUrl(entry?.url)||registered||legacy||quick;
 // Evidência manual específica: o usuário abriu o PDF CAIXA LAC_6445.
 if(key==='6445|29157520000194')return {url:'https://www.caixa.gov.br/Downloads/aplicacao-financeira-laminas-comerciais/LAC_6445.pdf',evidence:'Documento conferido no celular',pending:false};
 if(!url)return null;
 const verified=entry?.state==='verified'||(audit?.status==='verified'&&validUrl(audit.url)===url);
 return {url,evidence:verified?'Documento verificado':'Link cadastrado · verificação pendente',pending:!verified};
}
function mc244Clear(card){
 card.querySelectorAll('.mc244-boletim,.mc244-docs-host,.mc245-docs-list').forEach(n=>n.remove());
 card.removeAttribute('data-mc244-boletim');
}
function mc244Sync(card){
 const panel=card.querySelector('.fund-card-list-expanded');
 if(!panel)return;
 const doc=mc244Boletim(rowFor(card)?.row,card);
 if(!doc){if(card.hasAttribute('data-mc244-boletim'))mc244Clear(card);return;}
 // R259: o acesso rápido ao mesmo PDF é suficiente; preservar fallback quando ausente.
 const quick=card.querySelector('.fund-card-list-actions .r256-quick-doc');
 let link=panel.querySelector('.mc244-boletim');
 if(quick?.href===doc.url){link?.remove();card.setAttribute('data-mc244-boletim','');return;}
 if(!link){
  link=document.createElement('a');link.className='fund-card-doc-pill mc244-boletim r249-commercial';
  link.target='_blank';link.rel='noopener';
  const title=document.createElement('span');title.textContent='Boletim Comercial ↗';
  const note=document.createElement('small');note.className='mc246-doc-note';link.append(title,note);
  link.addEventListener('click',e=>e.stopPropagation());
 }
 if(link.parentNode!==panel)panel.append(link);
 if(card.classList.contains('open'))detailOrder(link,15,true);
 if(link.getAttribute('href')!==doc.url)link.setAttribute('href',doc.url);
 if(link.title!==doc.evidence)link.title=doc.evidence;
 const note=link.querySelector('.mc246-doc-note');
 // R247: fonte visível; situação de auditoria mantida no title e no atributo técnico.
 if(note){const label='PDF · Fonte CAIXA';if(note.textContent!==label)note.textContent=label;note.hidden=false;}
 link.dataset.documentAudit=doc.pending?'pending':'confirmed';
 card.setAttribute('data-mc244-boletim','');
}
function r265Duplicate(el,hide){
 if(!el)return;
 if(hide){el.setAttribute('data-r265-duplicate','');mobileStyle(el,'display','none');}
 else if(el.hasAttribute('data-r265-duplicate')){
  el.removeAttribute('data-r265-duplicate');
  const props=styleOriginals.get(el),old=props?.get('display');
  if(old&&el.style.getPropertyValue('display')===old.applied&&el.style.getPropertyPriority('display')==='important'){
   if(old.value)el.style.setProperty('display',old.value,old.priority);else el.style.removeProperty('display');
  }
  props?.delete('display');
 }
}
// R351 — explanations use the same verified preview identity; no new financial values.
const r351PeriodLabels={dia:'Dia',mes:'Mês',ano:'Ano','12m':'12M'};
function r351MissingGroups(row,source,hasReturn){
 const result=new Map();
 for(const p of Object.keys(r351PeriodLabels)){
  if(hasReturn(row,p))continue;
  const f=source?.registro_fonte;
  const state=f?.rentabilidades?.[p]?.status;
  let reason='Sem rentabilidade disponível na referência atual.';
  if(state==='historico_insuficiente')reason='Histórico insuficiente para completar o período.';
  else if(f?.financeiro?.status==='fonte_especifica_necessaria_FII')reason='FII: valor patrimonial mensal não equivale à rentabilidade do período.';
  else if(f?.status==='classe_pre_operacional')reason='Pré-operacional: sem histórico de cotas confirmado.';
  else if(f?.financeiro?.status==='identidade_pendente')reason='Em validação: conciliação cadastral e financeira pendente.';
  if(!result.has(reason))result.set(reason,[]);
  result.get(reason).push(r351PeriodLabels[p]);
 }
 return [...result].map(([reason,periods])=>({reason,periods}));
}
function r351MissingDetail(card,panel){
 const row=rowFor(card)?.row;if(!row||typeof r351CatalogHasReturn!=='function')return;
 const sid=String(row.codfundo??'').replace(/^0+(?=\d)/,''),cnpj=String(row.CNPJ??'').replace(/\D/g,'');
 const source=typeof v93295Preview!=='undefined'&&v93295Preview?.registros?.find(x=>String(x.siico)===sid&&x.registro_fonte?.cnpj_caixa===cnpj);
 const groups=r351MissingGroups(row,source,r351CatalogHasReturn);
 let note=panel.querySelector(':scope > .r351-missing-detail');
 if(!groups.length){note?.remove();return;}
 if(!note){note=document.createElement('div');note.className='r351-missing-detail';note.setAttribute('role','note');panel.prepend(note);}
 const sig=JSON.stringify(groups);
 if(note.dataset.signature!==sig){
  note.dataset.signature=sig;
  note.replaceChildren(...groups.map(({periods,reason})=>{const line=document.createElement('p');const label=document.createElement('strong');label.textContent=periods.join(' · ')+': ';line.append(label,document.createTextNode(reason));return line;}));
 }
 detailOrder(note,5,true);
}
function r351SyncFilterLabel(){
 if(typeof r351CatalogPeriod!=='function')return;
 const period=r351PeriodLabels[r351CatalogPeriod()]||'12M';
 mobileCopy($('mobileNoDataRowV442')?.querySelector('.mobile-no-data-text-v442'),'Ocultar sem rentabilidade · '+period);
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
 r351MissingDetail(card,panel);
 const metrics=panel.querySelector('.fund-detail-list-v468');
 const facts=panel.querySelector('.fund-facts-mobile-v235');
 const hours=facts?.querySelector('.fund-operation-strip-v235');
 const grid=facts?.querySelector('.fund-facts-grid-mobile-v235');
 if(!metrics||!facts||!hours||!grid)return;
 const head=panel.querySelector('.fund-card-expanded-head');
 detailOrder(head,0,true);
 const cnpjRow=facts.querySelector('.fund-cnpj-row-mobile-v238');
 detailOrder(cnpjRow,10,true);
 const copy=cnpjRow?.querySelector('.fund-cnpj-copy-mobile-v238');
 for(const prop of ['width','height','min-width','min-height','max-width','max-height'])mobileStyle(copy,prop,'var(--mds-touch,44px)');
 mobileStyle(copy,'padding','0px');mobileStyle(copy,'border-radius','var(--mds-radius,7px)');
 mobileStyle(panel,'row-gap','2px');mobileStyle(panel,'padding-bottom','4px');
 mobileStyle(panel,'column-gap','12px');
 const factsHead=facts.querySelector('.fund-facts-head-v154');
 detailOrder(factsHead,20,true);mobileCopy(factsHead?.querySelector('strong'),'Características');
 const norm=t=>String(t||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const labels={
  'cota':['Valor da cota',21], 'valor da cota':['Valor da cota',21],
  'inicio':['Data de início',22], 'inicio do fundo':['Data de início',22], 'data de inicio':['Data de início',22],
  'patrimonio mi':['Patrimônio líquido (R$ mi)',23], 'patrimonio liquido (r$ mi)':['Patrimônio líquido (R$ mi)',23], 'patrimonio liquido':['Patrimônio líquido (R$ mi)',23],
  'conversao':['Cotização do resgate',43], 'conversao do resgate':['Cotização do resgate',43], 'cotizacao do resgate':['Cotização do resgate',43],
  'pagamento':['Liquidação do resgate',44], 'pagamento do resgate':['Liquidação do resgate',44], 'credito do resgate':['Liquidação do resgate',44], 'liquidacao do resgate':['Liquidação do resgate',44]
 };
 let cotaMetric=null;
 metrics.querySelectorAll('.fund-detail-row-v468').forEach(el=>{
  const label=el.querySelector('.fund-metric-label'),spec=labels[norm(label?.textContent)];
  if(spec){
   detailOrder(el,spec[1]===22?24:spec[1]);if(spec[1]===21)cotaMetric=el;
   if(spec[1]>=21&&spec[1]<=23){mobileStyle(el,'gap','2px');mobileStyle(el,'padding','0px');}
   const value=el.querySelector('.fund-metric-value');
   if(spec[1]===21&&value&&!value.children.length){
     mobileCopy(label,spec[0]);
     const raw=copyOriginals.get(value)?.original??value.textContent;
     const formatted=mc242Cota(raw);
     if(formatted)mobileCopy(value,formatted);
    }else if(spec[1]===23&&value){
    const raw=copyOriginals.get(value)?.original??value.textContent;
    const formatted=mc869Patrimonio(raw);
    mobileCopy(label,formatted?'Patrimônio líquido':spec[0]);
    if(formatted)mobileCopy(value,formatted);
   }else{
    mobileCopy(label,spec[0]);
    if((spec[1]===43||spec[1]===44)&&value){
     const raw=copyOriginals.get(value)?.original??value.textContent;
     mobileCopy(value,mc178Prazo(raw));
    }
   }
  }else detailOrder(el,29);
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
   const value='Data da cota: '+date;if(node.textContent!==value)node.textContent=value;
  }else node?.remove();
  const summary=card.querySelector('.r256-commercial-summary');
  const summaryValue=summary?.querySelector('[data-r265-quote] strong')?.textContent.trim();
  const metricValue=cotaMetric.querySelector('.fund-metric-value');
  const metricRaw=copyOriginals.get(metricValue)?.original??metricValue?.textContent;
  const same=!!(date&&rawCota&&summaryValue&&summaryValue===mc242Cota(rawCota)&&mc242Cota(metricRaw)===summaryValue&&summary?.querySelector('.r265-reference')?.textContent.includes(date));
  // Also handle native formatting that uses a different decimal display for the same row.
  const summaryMatchesRow=!!(date&&rawCota&&summaryValue&&summaryValue===mc242Cota(rawCota)&&summary?.querySelector('.r265-reference')?.textContent==='Data da cota: '+date);
  const sameDisplay=!!(metricRaw&&mc242Cota(metricRaw)===summaryValue);
  r265Duplicate(cotaMetric,same||summaryMatchesRow&&sameDisplay);
 }
 const factLabels={
  'referencia':['Benchmark / referência',24],'benchmark / referencia':['Benchmark / referência',24],'benchmark':['Benchmark / referência',24],
  'estrategia':['Estratégia',25], 'tributacao':['Tributação',26],
  'novas aplicacoes':['Novas aplicações',45], 'aberto para aplicacoes':['Novas aplicações',45], 'antecipacao de resgate':['Antecipação de resgate',46]
 };
 grid.querySelectorAll('.fund-fact-mobile-v235').forEach(el=>{
  const label=el.querySelector(':scope > span'),spec=factLabels[norm(label?.textContent)];
  if(spec){
   mobileCopy(label,spec[1]===24?'Benchmark':spec[0]);detailOrder(el,spec[1]===24?26:spec[1]===26?27:spec[1],spec[1]===45||spec[1]===46);
   if(spec[1]>=24&&spec[1]<=26){mobileStyle(el,'gap','2px');mobileStyle(el,'padding','0px');}
   const value=el.querySelector(':scope > strong');
   if(spec[1]===25){
    const category=card.querySelector('.fund-card-list-tags .cat-badge')?.textContent;
    const strategy=norm(value?.textContent);r265Duplicate(el,!!strategy&&strategy===norm(category));
   }
   if(spec[1]===26&&value&&!value.children.length){
    const tax={'LONGO PRAZO':'Longo prazo','CURTO PRAZO':'Curto prazo','AÇÕES':'Ações','ACOES':'Ações','ISENTO':'Isento','ISENTA':'Isenta'};
    const formatted=tax[value.textContent.trim().toUpperCase()];
    if(formatted)mobileCopy(value,formatted);
   }
   if((spec[1]===45||spec[1]===46)&&value){
    mc179StatusRow(el,value);
    const positive=el.classList.contains('status-positive'),negative=el.classList.contains('status-negative');
    mobileStyle(value,'color',positive?'var(--radar-positive,#34d399)':negative&&spec[1]===45?'var(--radar-negative,#f87171)':'var(--radar-muted,#aebbd0)');
    for(const node of value.childNodes){
     if(node.nodeType!==3)continue;
     const raw=copyOriginals.get(node)?.original??node.textContent, key=norm(raw);
     if(spec[1]===45&&positive&&key==='sim')mobileCopy(node,'Permitidas');
     if(spec[1]===45&&negative&&key==='nao')mobileCopy(node,'Não permitidas');
     if(spec[1]===46&&negative&&['nao','nao disponivel','indisponivel'].includes(key))mobileCopy(node,'Indisponível');
    }
   }
   if(spec[1]===46&&value){
    if(el.classList.contains('status-negative')||/^(?:não disponível|não se aplica|não)$/i.test(value.textContent.replace(/^[●○]\s*/, '').trim())){
     mobileStyle(value,'color','var(--radar-muted,#aebbd0)');
     value.querySelectorAll('i').forEach(dot=>mobileStyle(dot,'color','var(--radar-muted,#aebbd0)'));
    }
    for(const node of value.childNodes){
     if(node.nodeType!==3)continue;
     const raw=node.textContent;
     if(/^\s*Sim\s*·\s*Automático\s*·\s*\d+(?:,\d+)?%\s*$/i.test(raw))mobileCopy(node,raw.replace(/^\s*Sim\s*·\s*/i,''));
    }
   }
  }else detailOrder(el,29);
 });
 Array.from(hours.children).forEach((el,i)=>{
  const label=el.querySelector(':scope > span');
  if(i===0)mobileCopy(label,'Limite para aplicação');
  if(i===1)mobileCopy(label,'Limite para resgate');
  const value=el.querySelector(':scope > strong');
  if(value&&!value.children.length){
   const raw=copyOriginals.get(value)?.original??value.textContent;
   mobileCopy(value,mc178Horario(raw));
  }
  detailOrder(el,41+i);
 });
 let liquidity=panel.querySelector('.mc8622-liquidity-head');
 if(!liquidity){liquidity=document.createElement('div');liquidity.className='mc8622-liquidity-head';liquidity.setAttribute('role','heading');liquidity.setAttribute('aria-level','4');liquidity.textContent='Movimentação e liquidez';panel.append(liquidity);}
 detailOrder(liquidity,40,true);
 const row=item?.row,flag=row?.__fundosMeta?.ic_mov_automatica;
 const rawAuto=norm(row?.['Movimentação Automática']??row?.['Movimentacao Automatica']);
 const autoState=typeof flag==='boolean'?flag:rawAuto==='sim'?true:rawAuto==='nao'?false:null;
 let autoFact=panel.querySelector('.mc137Liquidity');
 if(!autoFact){autoFact=document.createElement('div');autoFact.className='mc137Liquidity';autoFact.innerHTML='<span>Movimentação automática</span><strong></strong>';panel.append(autoFact);}
 const autoText=autoState===true?'Disponível':autoState===false?'Indisponível':'Não informada';
 if(autoFact.lastElementChild.textContent!==autoText)autoFact.lastElementChild.textContent=autoText;
 const attr=String(autoState);if(autoFact.dataset.eligible!==attr)autoFact.dataset.eligible=attr;
 detailOrder(autoFact,47,true);
 mc179StatusRow(autoFact,autoFact.lastElementChild);
 mobileStyle(autoFact.firstElementChild,'margin-bottom','0px');
 mobileStyle(autoFact.lastElementChild,'color',autoState===true?'var(--radar-positive,#34d399)':'var(--radar-muted,#aebbd0)');
 let unitNote=panel.querySelector('.mc179UnitNote');
 if(!unitNote){unitNote=document.createElement('small');unitNote.className='mc179UnitNote';unitNote.textContent='Prazos em dias úteis, salvo indicação de dias corridos.';panel.append(unitNote);}
 detailOrder(unitNote,48,true);
 mobileStyle(unitNote,'font-size','11px');mobileStyle(unitNote,'color','var(--radar-muted,#aebbd0)');mobileStyle(unitNote,'line-height','1.4');
 const operationNote=facts.querySelector('.fund-operation-note-v235');
 detailOrder(operationNote,50,true);
 mobileCopy(operationNote,'Após o horário-limite, as solicitações poderão ser processadas no próximo dia útil.'+(row?.__fundosMeta?' Fonte: cadastro comercial CAIXA Asset.':''));
 for(const el of panel.children){
  if(el.classList.contains('mc244-boletim')||el===metrics||el===facts||el===head||el===liquidity||el===autoFact||el===unitNote||el.classList.contains('mc8622-close')||el.classList.contains('mc863-section')||el.classList.contains('mc123DetailContext')||el.classList.contains('r256-legal')||el.classList.contains('r256-official-page'))continue;
  detailOrder(el,el.classList.contains('v9328-detail')?55:el.matches('.fund-card-mobile-docs,.fund-card-docs-empty')?60:el.classList.contains('fund-card-mobile-detail')?70:75,true);
 }
 const note=panel.querySelector('.fund-quick-note-title');
 if(note&&note.textContent.trim()!=='Leitura consultiva')mobileCopy(note,'Leitura consultiva');
 let close=panel.querySelector('.mc8622-close');
 if(!close){
  close=document.createElement('button');close.type='button';close.className='mc8622-close';close.innerHTML='<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15 6-6 6 6"/></svg><span>Recolher detalhes</span>';
  close.addEventListener('click',event=>{
   event.preventDefault();event.stopPropagation();
   if(!active()||!card.classList.contains('open'))return;
   const trigger=card.querySelector('.fund-card-detail-btn');
   if(!trigger)return;
   trigger.click();schedule();
  });
  panel.append(close);
 }
 detailOrder(close,90,true);
 mobileStyle(close,'gap','6px');mobileStyle(close,'margin','0px');mobileStyle(close,'height','44px');mobileStyle(close,'min-height','44px');mobileStyle(close,'padding','0px 8px');mobileStyle(close,'border','0');mobileStyle(close,'background','transparent');
 panel.setAttribute('data-mc8622-ready','');
 const docs=panel.querySelector('.fund-card-docs-list'),official=panel.querySelector('.fund-card-docs-page-v235'),quick=card.querySelector('.fund-card-list-actions .fund-card-page-btn');
 if(docs&&official&&quick?.href&&official.href===quick.href){if(card.hasAttribute('data-r256-doc'))mobileStyle(official,'display','inline-flex');else mobileStyle(official,'display','none');}
 if(docs&&official&&official.parentNode!==docs){docs.append(official);}
 if(docs){mobileStyle(docs,'gap','5px');mobileStyle(docs,'margin','2px 0');for(const link of docs.querySelectorAll(':scope > a')){if(!link.classList.contains('mc244-boletim'))mobileStyle(link,'grid-column','auto');}}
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
 const code=mc136ProductCode(item?.row,card)?.value||'';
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
 const state=detailState(card);if(state){state.open=!card.classList.contains('open');if(mc120Mode==='lista')mc120Expanded=state.open?detailKey(card):null;if(!state.open)mc123ReturnToFund(detailKey(card));}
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
  if(el.classList.contains('mc863-section')||el.hasAttribute('data-r265-duplicate'))continue;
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
  mobileStyle(button,'height','44px');mobileStyle(button,'min-height','44px');mobileStyle(button,'padding','0px');mobileStyle(button,'margin','0px');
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
 // R155: um único retorno no rodapé; nada flutua sobre os resultados.
 if(!searchJump.hidden)searchJump.hidden=true;
 if(!active())return;
 mc122ScheduleSticky();
 const footer=$('mc121PageControl')?.closest('.pagination-row');
 if(footer&&!footer.querySelector('#mc154FooterTop')){
  const b=document.createElement('button');b.id='mc154FooterTop';b.type='button';
  b.setAttribute('aria-label','Voltar ao topo do catálogo');b.title='Voltar ao topo do catálogo';
  b.innerHTML=searchJump.innerHTML+'<span>Voltar ao topo</span>';
  b.addEventListener('click',ev=>{
   if(!active())return;
   // O listener legado V108 também captura botões do rodapé; não o acionar.
   ev.stopPropagation();mc156Sequence++;
   ($('topo')||$('searchInput'))?.scrollIntoView({block:'start',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  footer.append(b);
 }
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
   const label=document.createElement('span');label.className='mc864-app-label';label.textContent='Aplicação mínima inicial';
   const value=document.createElement('strong');value.className='mc864-app-value';value.textContent=match[1].trim();
   appOriginals.set(app,original);app.replaceChildren(label,value);
  }
 }
 mobileCopy(card.querySelector('.fund-card-perf-short-v68>span:nth-child(3)>small'),'No ano');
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
 cards.querySelectorAll('.mc8622-date,.mc8622-liquidity-head,.mc8622-close,.mc137Liquidity,.mc179UnitNote,.r351-missing-detail').forEach(el=>el.remove());
 cards.querySelectorAll('[data-mc8622-order],[data-mc8622-wide],[data-mc8622-ready]').forEach(el=>{
  el.removeAttribute('data-mc8622-order');el.removeAttribute('data-mc8622-wide');el.removeAttribute('data-mc8622-ready');
 });
}

// R257 — resumo comercial: fallback exclusivamente no cadastro do mesmo produto.
function r257Minimum(row,display){
 const v=String(display??'').trim();
 if(v&&!/^(?:[—-]|não informado|indisponível)$/i.test(v))return v;
 const raw=String(row?.['Aplicacao Minima (R$)']??'').trim().replace(/^R\$\s*/,'');
 if(!/^\d+(?:[.,]\d+)?$/.test(raw))return '—';
 const number=Number(raw.replace(',','.'));
 return Number.isFinite(number)&&number>=0?number.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
}
function r256Summary(card){
 const row=rowFor(card)?.row,left=card.querySelector('.fund-card-list-left'),app=left?.querySelector('.application-min-v902'),name=left?.querySelector('.fund-card-list-name');
 if(!left)return;
 if(name){
  const full=name.textContent.trim();
  const short=row?mc297DisplayName(full,row):(mc297Names.get(mc297Key(full))||full);
  let n=left.querySelector('.r256-short-name');
  if(short&&short!==full){if(!n){n=document.createElement('div');n.className='r256-short-name';name.after(n);}if(n.textContent!==short)n.textContent=short;card.setAttribute('data-r256-short','');}
  else{n?.remove();card.removeAttribute('data-r256-short');}
 }
 if(!row)return;
 const cota=mc242Cota(String(row['Cota (R$)']??'').trim()),rawDate=String(row['Data Rentabilidade Ref']??'').trim();
 const date=/^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)?rawDate:/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?rawDate.split('-').reverse().join('/'):'';
 const initial=r257Minimum(row,app?.querySelector('.mc864-app-value')?.textContent.trim());
 const point=left.querySelector('.v9352-quote[data-data-cota][data-data-serie]');
 const seriesDiff=!!(point?.dataset.dataCota&&point.dataset.dataSerie&&point.dataset.dataCota!==point.dataset.dataSerie);
 const sig=JSON.stringify([initial,cota,date,seriesDiff,'R388']);
 let summary=left.querySelector('.r256-commercial-summary');
 if(!summary){summary=document.createElement('div');summary.className='r256-commercial-summary';if(app)app.after(summary);else left.append(summary);}
 if(summary.dataset.signature!==sig){
  const field=(label,value,note)=>{const box=document.createElement('div'),l=document.createElement('small'),v=document.createElement('strong');l.textContent=label;v.textContent=value;box.append(l,v);if(note){const n=document.createElement('small');n.textContent=note;box.append(n);}return box;};
  const initialField=field('Aplicação mínima inicial',initial),quoteField=field(seriesDiff&&date?'Cota em '+date.slice(0,5):'Valor da cota',cota||'—');
  quoteField.setAttribute('data-r265-quote','');
  const reference=document.createElement('small');reference.className='r265-reference';reference.textContent=cota?(date?(seriesDiff?'Referência da rentabilidade: ':'Data da cota: ')+date:'Data da cota não informada'):'Cota não disponível';
  summary.replaceChildren(initialField,quoteField,...(seriesDiff&&date?[]:[reference]));summary.dataset.signature=sig;
 }
 card.setAttribute('data-r256-summary','');if(app)mobileStyle(app,'display','none');card.toggleAttribute('data-r256-cota',!!(cota&&date));

}
function r256Legal(card){
 const row=rowFor(card)?.row,panel=card.querySelector('.fund-card-list-expanded'),full=String(row?.['Razão Social']||row?.Fundo||card.querySelector('.fund-card-list-name')?.textContent||'').trim();
 if(!panel||!full||!card.classList.contains('open'))return;
 let legal=panel.querySelector('.r256-legal');
 if(!legal){legal=document.createElement('div');legal.className='r256-legal';panel.append(legal);}
 if(legal.textContent!==full)legal.textContent=full;detailOrder(legal,1,true);
 mobileStyle(legal,'font-size','11px');mobileStyle(legal,'font-weight','450');mobileStyle(legal,'line-height','1.35');mobileStyle(legal,'margin','0px');
}
function r256QuickDoc(card){
 const actions=card.querySelector('.fund-card-list-actions'),panel=card.querySelector('.fund-card-list-expanded');
 if(!actions||!panel)return;
 const page=actions.querySelector('.fund-card-page-btn'),doc=mc244Boletim(rowFor(card)?.row,card);
 let quick=actions.querySelector('.r256-quick-doc');
 if(!doc){quick?.remove();card.removeAttribute('data-r256-doc');return;}
 if(!quick){quick=document.createElement('a');quick.className='r256-quick-doc';quick.target='_blank';quick.rel='noopener';quick.textContent='Boletim Comercial';quick.addEventListener('click',e=>e.stopPropagation());actions.prepend(quick);}
 if(quick.getAttribute('href')!==doc.url)quick.href=doc.url;
 if(quick.textContent!=='Boletim')quick.textContent='Boletim';quick.setAttribute('aria-label','Boletim Comercial');
 if(quick.title!==doc.evidence)quick.title=doc.evidence;quick.dataset.documentAudit=doc.pending?'pending':'confirmed';
 const existing=panel.querySelector('.fund-card-docs-page-v235');
 let official=panel.querySelector('.r256-official-page');
 if(page?.href&&!existing&&!official){official=document.createElement('a');official.className='r256-official-page';official.href=page.href;official.target='_blank';official.rel='noopener';official.textContent='Página oficial do fundo ↗';official.addEventListener('click',e=>e.stopPropagation());const docs=panel.querySelector('.fund-card-docs-list');if(docs)docs.append(official);else{panel.append(official);detailOrder(official,60,true);}}
 if(official&&page?.href&&official.getAttribute('href')!==page.href)official.href=page.href;
 card.toggleAttribute('data-r256-doc',!!(existing||official||!page));
}
function r256Clean(){
 if(!cards)return;
 cards.querySelectorAll('.r256-commercial-summary,.r256-short-name,.r256-legal,.r256-quick-doc,.r256-official-page').forEach(n=>n.remove());
 cards.querySelectorAll('[data-r256-summary],[data-r256-cota],[data-r256-short],[data-r256-doc]').forEach(n=>{for(const k of ['summary','cota','short','doc'])n.removeAttribute('data-r256-'+k);});
 cards.querySelectorAll('[data-r265-duplicate]').forEach(n=>r265Duplicate(n,false));
}

/* R313 — shared performance date only when all four native references agree. */
function r313CommonReference(refs){
 const periods=['dia','mes','ano','12m'];
 if(refs.length!==periods.length)return '';
 const byPeriod=new Map(refs.map(r=>[r.period,String(r.date||'').trim()]));
 if(byPeriod.size!==periods.length||periods.some(p=>!byPeriod.has(p)))return '';
 const date=byPeriod.get('dia');
 return /^\d{2}\/\d{2}\/\d{4}$/.test(date)&&periods.every(p=>byPeriod.get(p)===date)?date:'';
}
function r313PerformanceReference(card){
 const perf=card.querySelector('.fund-card-performance-v68');if(!perf)return;
 const refs=Array.from(perf.querySelectorAll('.radar-ref[data-period]'),el=>({period:el.dataset.period,date:el.textContent}));
 const date=r313CommonReference(refs);let shared=perf.querySelector(':scope > .r313-performance-reference');
 if(!date){perf.removeAttribute('data-r313-shared-ref');shared?.remove();return;}
 if(!shared){shared=document.createElement('div');shared.className='r313-performance-reference';perf.append(shared);}
 const label='Rentabilidades · '+date;if(shared.textContent!==label)shared.textContent=label;
 if(perf.dataset.r313SharedRef!==date)perf.dataset.r313SharedRef=date;
}
function r313RestoreReferences(){
 if(!cards)return;
 cards.querySelectorAll('.r313-performance-reference').forEach(n=>n.remove());
 cards.querySelectorAll('[data-r313-shared-ref]').forEach(n=>n.removeAttribute('data-r313-shared-ref'));
}

// R322: format native decimal and already-formatted Brazilian percentages idempotently.
function r322RatioText(raw){
 const m=String(raw||'').trim().match(/^([+−-]?(?:\d{1,3}(?:\.\d{3})+,\d+|\d+(?:[.,]\d+)?))\s*%\s*(?:do CDI)?$/i);
 if(!m)return null;
 const n=Number(m[1].replace('−','-').replace(/\.(?=[\d.]+,)/g,'').replace(',','.'));
 return Number.isFinite(n)?fmt.format(n)+'%':null;
}
function present(card){
 r313PerformanceReference(card);
 restoreDetailState(card);
 presentAuto(card);r373Card(card);
 const code=mc136ProductCode(rowFor(card)?.row,card),chip=card.querySelector('.fund-code-chip');
 if(code&&chip)mobileCopy(chip,mc161CodeText(code));
 refineCardHierarchy(card);
 r256Summary(card);
 r256QuickDoc(card);
 mc244Sync(card);
 r256Legal(card);
 refineDetails(card);
 const risk=card.querySelector('.fund-card-list-tags .perfil-chip');
 if(risk){
  const key=risk.textContent.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const level={conservador:'conservador',moderado:'moderado',arrojado:'arrojado'}[key];
  if(level){if(risk.dataset.mc871Risk!==level)risk.dataset.mc871Risk=level;}else risk.removeAttribute('data-mc871-risk');
 }
 const category=card.querySelector('.fund-card-list-tags .cat-badge');
 if(category&&/^ACOES$/i.test(category.textContent.trim()))mobileCopy(category,'AÇÕES');
 // R315: presentation only; normalization still resolves the canonical FMP category.
 if(category?.classList.contains('cat-FMP')){
  const original=copyOriginals.get(category);
  if(root.dataset.radarPreset==='classic'&&root.hasAttribute('data-mobile-foundation-v932860')){
   if(mc297Key(original?.original??category.textContent)===mc297Key('FUNDOS MUTUOS DE PRIVATIZACAO'))mobileCopy(category,'Fundos Mútuos de Privatização');
  }else if(original&&original.applied==='Fundos Mútuos de Privatização'){
   if(category.textContent===original.applied)category.textContent=original.original;
   copyOriginals.delete(category);
  }
 }
 const page=card.querySelector('.fund-card-list-actions .fund-card-page-btn');
 if(page){let isOfficial=false;try{isOfficial=/(?:^|\.)caixa\.gov\.br$|(?:^|\.)caixaasset\.com\.br$/.test(new URL(page.href).hostname.toLowerCase());}catch(_){}if(/^Página(?:\s+oficial)?\s*[↗↑]?$/i.test(page.textContent.trim())){mobileCopy(page,isOfficial?'Página oficial':'Página');}}
 card.querySelectorAll('.fund-card-performance-v68 strong').forEach(el=>{
  const raw=el.textContent.trim(),isCdi=!!el.closest('.fund-card-perf-main-v68.cdi');
  if(!originals.has(el))originals.set(el,{text:raw,formatted:raw});
  const old=originals.get(el);
  if(raw!==old.formatted){old.text=raw;old.formatted=raw;}
  if(isCdi){
   const v=r322RatioText(old.text);
   if(v!==null){old.formatted=v;if(el.textContent!==v)el.textContent=v;}
  }
  const m=old.text.match(/^([+\-−]?\d+(?:[.,]\d+)?)\s*%/);
  const n=m?Number(m[1].replace('−','-').replace(',','.')):NaN;
  el.dataset.mc862Sign=isCdi?'neutral':Number.isFinite(n)&&n<0?'neg':Number.isFinite(n)&&n>0?'pos':'neutral';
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
 mc120SetAttr(b,'aria-pressed',String(selected));
 mc120SetAttr(b,'aria-label',(selected?'Remover da comparação: ':'Selecionar para comparar: ')+item.row.Fundo);
 for(const action of actions.querySelectorAll(':scope > :is(.r256-quick-doc,.fund-card-page-btn,.mc862Compare,.fund-card-detail-btn)')){
  mobileStyle(action,'flex-direction','row');mobileStyle(action,'align-items','center');mobileStyle(action,'justify-content','center');mobileStyle(action,'gap','var(--mds-gap,4px)');
 }
}
// V932.8.70: resumo removível dos filtros e paginação mobile sem substituir o motor.
// V932.8.120 — modo compacto usa os mesmos cards, dados, ações e paginação nativos.
const mc120Storage='catalogo-caixa-mobile-view-v1';
const mc122SortKey='catalogo-caixa-mobile-sort-v1';let mc122SortReady=false,mc122DesktopSort=null,mc122Frame=0,mc122Shift=0;
function mc122ApplySort(v){const app=$('applicationOrderV902'),native=$('mobileSortSelectV75');if(!app||!native)return;if(v.startsWith('app:'))change(app,v.slice(4));else{if(['asc','desc'].includes(app.value))change(app,'');change(native,v);}}
function mc122InitSort(){if(!active()||!sort||mc122SortReady)return;syncSort();if(!sort.options.length)return;mc122SortReady=true;mc122DesktopSort={native:$('mobileSortSelectV75')?.value,app:$('applicationOrderV902')?.value};let saved;try{saved=localStorage.getItem(mc122SortKey);}catch(e){}if(saved&&Array.from(sort.options).some(o=>o.value===saved)&&saved!==sort.value){sort.value=saved;mc122ApplySort(saved);}}
function mc122RestoreSort(){if(mq.matches||!mc122SortReady)return;mc122SortReady=false;const prev=mc122DesktopSort;mc122DesktopSort=null;if(!prev)return;const app=$('applicationOrderV902'),native=$('mobileSortSelectV75');if(!app||!native)return;if(['asc','desc','cdi_asc','cdi_desc'].includes(prev.app)){if(app.value!==prev.app)change(app,prev.app);}else if(native.value!==prev.native||app.value!==prev.app){if(app.value!==prev.app)change(app,prev.app||'');if(prev.native!=null)change(native,prev.native);}}
// R155: cabeçalho único, limitado à lista, mesmo se um ancestral impedir sticky nativo.
function mc122Sticky(){
 mc122Frame=0;
 if(!active()||!mc121Head||mc121Head.hidden||!cards)return;
 const hr=mc121Head.getBoundingClientRect(),lr=cards.getBoundingClientRect();
 if(!hr.height||!lr.height)return;
 const viewportTop=Math.max(0,window.visualViewport?.offsetTop||0);
 const top=viewportTop;
 const baseTop=hr.top-mc122Shift;
 const desired=Math.max(0,Math.min(top-baseTop,lr.bottom-hr.height-baseTop));
 const shift=Math.round(desired*100)/100;
 if(shift!==mc122Shift){
  mc122Shift=shift;
  mc121Head.style.setProperty('transform',shift?'translateY('+shift+'px)':'none','important');
 }
 const past=baseTop<top&&lr.bottom<=top+hr.height;
 if(mc121Head.hasAttribute('data-mc154-clipped')!==past)mc121Head.toggleAttribute('data-mc154-clipped',past);
 const first=mc121Head.firstElementChild;
 if(first){if(first.textContent!=='Fundo')first.textContent='Fundo';first.classList.remove('mc123Context');first.removeAttribute('title');}
}
function mc123ReturnToFund(key){
 if(!key)return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!active()||!cards)return;
  const card=Array.from(cards.querySelectorAll('.fund-card-mobile-v26')).find(c=>detailKey(c)===key);if(!card)return;
  const list=mc120Mode==='lista',target=list?card.querySelector('.mc120Row'):card.querySelector('.fund-card-detail-btn');
  const anchor=list?target:card;if(!target||!anchor)return;
  const rect=anchor.getBoundingClientRect(),nav=$('mf860Nav'),bottom=nav?.getBoundingClientRect().top||window.innerHeight-56;
  const top=list&&mc121Head&&!mc121Head.hidden?mc121Head.getBoundingClientRect().height+6:8;
  target.focus({preventScroll:true});
  if(rect.top<top||rect.top+Math.min(rect.height,44)>bottom){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;anchor.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});}
  mc122ScheduleSticky();
 }));
}
function mc122ScheduleSticky(){if(!mc122Frame&&active()&&mc120Mode==='lista')mc122Frame=requestAnimationFrame(mc122Sticky);}
let mc120Mode='cards',mc120Control=null,mc120Expanded=null;
let mc121Head=null,mc121PageControl=null,mc121DesktopSize=null,mc121Applying=false;
// R342: default leve em ambos os modos; escolhas explícitas anteriores continuam válidas.
const mc121Sizes={cards:[5,10,25],lista:[5,10,25,50,100,9999]},mc121Prefs={cards:5,lista:5};
for(const key of Object.keys(mc121Sizes)){try{const n=Number(localStorage.getItem(mc120Storage+'-page-'+key));if(mc121Sizes[key].includes(n))mc121Prefs[key]=n;}catch(e){}}
function mc121NativeSize(){return typeof perPage==='number'?perPage:Number($('perPage')?.value);}
function mc121ApplySize(n){const native=$('perPage');if(!native||!Array.from(native.options).some(o=>Number(o.value)===n)||mc121Applying)return; if(mc121NativeSize()===n){native.value=String(n);return;}mc121Applying=true;try{native.value=String(n);native.dispatchEvent(new Event('change',{bubbles:true}));}finally{mc121Applying=false;}}
// R380: temporary single page for small results, never persist an automatic preference.
let r380PageAuto=false;
function r380AllHours(){return active()&&r373Active()&&root.dataset.r332CatalogData==='ready'&&typeof filtered!=='undefined'&&filtered.length>0&&filtered.length<=10;}
function mc121UseSize(){if(!active())return;if(mc121DesktopSize===null)mc121DesktopSize=mc121NativeSize();r380PageAuto=r380AllHours();mc121ApplySize(r380PageAuto?Math.max(10,mc121Prefs[mc120Mode]):mc121Prefs[mc120Mode]);}
function r380SyncPage(){const on=r380AllHours();if(on!==r380PageAuto)mc121UseSize();}
function mc121RestoreDesktop(){if(mq.matches||mc121DesktopSize===null)return;const n=mc121DesktopSize;mc121DesktopSize=null;if(Number.isFinite(n))mc121ApplySize(n);}
function mc121PageSync(){
 const native=$('pageBtns');if(!native)return;
 if(!mc121PageControl||!mc121PageControl.isConnected){
  const wrap=document.createElement('div');wrap.id='mc121PageControl';
  const label=document.createElement('span');label.textContent='Por página';
  const select=document.createElement('select');select.hidden=true;select.setAttribute('aria-label','Fundos por página');
  const trigger=document.createElement('button');trigger.type='button';trigger.className='r345-page-size';trigger.setAttribute('aria-haspopup','dialog');
  trigger.addEventListener('click',ev=>{ev.stopPropagation();mc868Open(select,trigger,'Fundos por página');});
  select.addEventListener('change',()=>{if(!active())return;const n=Number(select.value);if(!mc121Sizes[mc120Mode].includes(n))return;mc121Prefs[mc120Mode]=n;try{localStorage.setItem(mc120Storage+'-page-'+mc120Mode,String(n));}catch(e){}mc120Expanded=null;mc121UseSize();schedule();});
  wrap.append(label,select,trigger);native.before(wrap);mc121PageControl=wrap;
 }
 const auto=r380AllHours();if(auto)mc121PageControl.style.setProperty('display','none','important');else mc121PageControl.style.removeProperty('display');
 const sel=mc121PageControl.querySelector('select'),trigger=mc121PageControl.querySelector('button');
 if(sel.dataset.mode!==mc120Mode){sel.replaceChildren(...mc121Sizes[mc120Mode].map(n=>new Option(n===9999?'Todos':String(n),String(n))));sel.dataset.mode=mc120Mode;}
 if(sel.value!==String(mc121Prefs[mc120Mode]))sel.value=String(mc121Prefs[mc120Mode]);
 const text=sel.selectedOptions[0]?.textContent||'5';
 if(trigger.textContent!==text)trigger.textContent=text;
 mc120SetAttr(trigger,'aria-label','Fundos por página: '+text);
}

try{if(localStorage.getItem(mc120Storage)==='lista')mc120Mode='lista';}catch(e){}
function mc120SetAttr(el,name,value){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value);}
function mc120Mount(){
 mc120Control=document.createElement('div');mc120Control.id='mc120View';mc120Control.setAttribute('role','group');mc120Control.setAttribute('aria-label','Visualização dos fundos');
 for(const [key,label] of [['cards','Cards'],['lista','Lista']]){
  const b=document.createElement('button');b.type='button';b.dataset.mode=key;b.setAttribute('aria-label','Visualizar em '+label);b.title=label;b.innerHTML=key==='cards'?'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg><span>Cards</span>':'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" stroke-linecap="round"/></svg><span>Lista</span>';
  b.addEventListener('click',()=>{if(!active()||mc120Mode===key)return;mc120Mode=key;mc120Expanded=null;try{localStorage.setItem(mc120Storage,key);}catch(e){}mc121UseSize();sync();});
  mc120Control.append(b);
 }
 status.append(mc120Control);
}
// R335 — direct period shortcuts for the mobile list, using the existing sort event.
const mc335PeriodItems=[['dia','Dia'],['mes','Mês'],['ano','Ano'],['m12','12M']];
let mc335Periods=null;
function mc335PeriodSync(ready){
 if(!cards||!sort)return;
 if(!mc335Periods?.isConnected){
  mc335Periods=document.createElement('div');mc335Periods.id='mc335Periods';mc335Periods.setAttribute('role','group');mc335Periods.setAttribute('aria-label','Período de rentabilidade');
  for(const [metric,label] of mc335PeriodItems){
   const b=document.createElement('button');b.type='button';b.dataset.period=metric;b.setAttribute('aria-label',metric==='m12'?'12 meses':label);
   const face=document.createElement('span');face.textContent=label;b.append(face);
   b.addEventListener('click',()=>{
    if(!active()||mc120Mode!=='lista'||mc335Periods.hidden||b.disabled)return;
    const [current,direction]=mc868Mode(sort.value);
    if(current===metric)return;
    const wanted=mc868SortValue(metric,direction);
    if(!Array.from(sort.options).some(o=>o.value===wanted))return;
    change(sort,wanted); // Existing handler persists the selection, applies sort and schedules sync.
    mc335PeriodSync(true);
   });
   mc335Periods.append(b);
  }
 }
 const anchor=mc121Head?.isConnected?mc121Head:cards;
 if(mc335Periods.nextElementSibling!==anchor)anchor.before(mc335Periods);
 mc335Periods.hidden=!ready||mc120Mode!=='lista';
 const [,direction]=mc868Mode(sort.value);
 // R399: destaque o período exibido, independentemente do critério de ordenação.
 const displayed=mc121Keys().keys[0];
 for(const b of mc335Periods.children){
  mc120SetAttr(b,'aria-pressed',String(b.dataset.period===displayed));
  const wanted=mc868SortValue(b.dataset.period,direction);
  const disabled=!Array.from(sort.options).some(o=>o.value===wanted);
  if(b.disabled!==disabled)b.disabled=disabled;
 }
}
// R334 — second numeric column always contains CDI for the displayed return period.
function mc121Keys(){const [metric,dir]=mc868Mode(sort?.value);const keys={dia:['dia','cdiDia'],mes:['mes','cdiMes'],ano:['ano','cdiAno'],m12:['m12','cdi'],cdi:['m12','cdi'],app:['app','cdi'],base:['m12','cdi']}[metric]||['m12','cdi'];return {metric,dir,keys};}
const mc121Labels={dia:'Dia',mes:'Mês',ano:'Ano',m12:'12M',cdi:'% CDI',cdiDia:'% CDI',cdiMes:'% CDI',cdiAno:'% CDI',app:'Aplic. inicial'};
const mc334CdiPeriods={cdi:'12m',cdiDia:'dia',cdiMes:'mes',cdiAno:'ano'};
const mc334CdiLabels={'12m':'12M',dia:'Dia',mes:'Mês',ano:'Ano'};
// R297 — aliases exclusivamente de exibição, identificados pela denominação do produto.
// Não altera a linha de dados, a razão social, os códigos nem a busca.
const mc297Names=new Map([
 [
  "CAIXA FMP FGTS CL ABSOLUTO",
  "FMP-FGTS CL Absoluto"
 ],
 [
  "CAIXA FMP FGTS PETROBRAS III",
  "FMP-FGTS Petrobras III"
 ],
 [
  "CAIXA FIF ACOES PETROBRAS PRE SAL",
  "Petrobras Pré-Sal Ações"
 ],
 [
  "CAIXA FMP FGTS VALE DO RIO DOCE II",
  "FMP-FGTS Vale do Rio Doce II"
 ],
 [
  "CAIXA FMP FGTS PETROBRAS II",
  "FMP-FGTS Petrobras II"
 ],
 [
  "CAIXA FMP FGTS ELETROBRAS MIGRACAO",
  "FMP-FGTS Eletrobras Migração"
 ],
 [
  "CAIXA FIF ACOES VALE DO RIO DOCE",
  "Vale do Rio Doce Ações"
 ],
 [
  "CAIXA FIF ACOES PETROBRAS",
  "Petrobras Ações"
 ],
 [
  "CAIXA FMP FGTS VALE DO RIO DOCE I",
  "FMP-FGTS Vale do Rio Doce I"
 ],
 [
  "CAIXA FMP FGTS PETROBRAS IV",
  "FMP-FGTS Petrobras IV"
 ],
 [
  "CAIXA FMP FGTS VALE DO RIO DOCE MIGRACAO",
  "FMP-FGTS Vale do Rio Doce Migração"
 ],
 [
  "CAIXA SEGURIDADE II FIF ACOES",
  "Seguridade II Ações"
 ],
 [
  "CAIXA FIF ACOES ELETROBRAS",
  "Eletrobras Ações"
 ],
 [
  "CAIXA FMP FGTS ELETROBRAS",
  "FMP-FGTS Eletrobras"
 ],
 [
  "CAIXA FIF ACOES PETROBRAS PLUS",
  "Petrobras Plus Ações"
 ],
 [
  "CAIXA FIF ACOES BANCO DO BRASIL PLUS",
  "Banco do Brasil Plus Ações"
 ],
 [
  "CAIXA FIF ACOES CAIXA SEGURIDADE",
  "Ações Seguridade"
 ]
]);
function mc297Key(raw){return String(raw??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim().replace(/\s+(?:RESP LTDA|RESPONSABILIDADE LIMITADA)$/,'').trim();}
function mc297DisplayName(full,row){
 if(typeof window.__radarMobileFundNameR300==='function')return window.__radarMobileFundNameR300(full,row);
 const alias=mc297Names.get(mc297Key(row?.Fundo))||mc297Names.get(mc297Key(full));
 if(alias)return alias;
 try{if(row&&typeof catalogShortFundNameV594==='function')return mc121Name(catalogShortFundNameV594(row.Fundo)||full);}catch(e){}
 return mc121Name(full);
}
function mc121Name(value){return String(value||'').replace(/\bMercurio\b/gi,'Mercúrio').replace(/\bOab\b/gi,'OAB').replace(/\bSenar\b/gi,'SENAR').replace(/\bPetrobr[aá]s\b/gi,'Petrobras').replace(/\bRef\s+(?=DI\b)/gi,'Ref. ').replace(/\bFunc\s+(?=RF\b)/gi,'Func. ').replace(/\s*[-–—]+\s*$/,'').replace(/\bInflacao\b/gi,'Inflação').replace(/\bPatrimonio\b/gi,'Patrimônio').replace(/\bNivel\b/gi,'Nível').replace(/\bInd\.?\s*de\s*Precos\b/gi,'Índ. de Preços').replace(/\bPrecos\b/gi,'Preços').replace(/\bAcao\b/gi,'Ação').replace(/\bAcoes\b/gi,'Ações').replace(/\bCredito\b/gi,'Crédito').replace(/\bDolar\b/gi,'Dólar').replace(/\bTp\b/g,'TP').replace(/\bIdka\b/gi,'IDKA').replace(/\bCred\.?\s*Priv\.?/gi,'Créd. Priv.').replace(/\s+/g,' ').trim();}
function mc121Category(value){const raw=String(value||'');const n=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();const labels={'ACOES':'Ações','RENDA FIXA':'Renda fixa','RENDA FIXA SIMPLES':'RF simples','RENDA FIXA REFERENCIADO':'RF referenciado','RENDA FIXA CURTO PRAZO':'RF curto prazo','MULTIMERCADO':'Multimercado','CAMBIAL':'Cambial','FUNDO DE INDICE':'Fundo de índice','FUNDOS MUTUOS DE PRIVATIZACAO':'FMP','FMP / PRIVATIZACAO':'FMP','PRIVATIZACAO':'FMP'};return labels[n]||raw;}
function mc121Header(){
 if(!mc121Head||!mc121Head.isConnected){mc121Head=document.createElement('div');mc121Head.id='mc121ListHead';mc121Head.setAttribute('role','group');mc121Head.setAttribute('aria-label','Ordenação das colunas da lista');cards.before(mc121Head);mc122Shift=0;}
 const {metric,dir,keys}=mc121Keys(),sig=JSON.stringify([metric,dir,keys]);
 if(mc121Head.dataset.signature!==sig){
  const focused=mc121Head.contains(document.activeElement)?document.activeElement.dataset.metric:null;
  mc121Head.dataset.signature=sig;mc121Head.replaceChildren();const name=document.createElement('span');name.textContent='Fundo';mc121Head.append(name);
  for(const key of keys){
   const period=mc334CdiPeriods[key],label=key==='cdi'&&metric==='app'?'% CDI 12M':mc121Labels[key];
   // Only 12M CDI is a supported sort criterion; other ratios are informational.
   if(period&&key!=='cdi'){const n=document.createElement('span');n.dataset.metric=key;n.textContent=label;n.title='Percentual do CDI no período: '+mc334CdiLabels[period];n.setAttribute('aria-label',n.title);mc121Head.append(n);continue;}
   const n=document.createElement('button');n.type='button';n.dataset.metric=key;n.className=key===metric?'mc121Sorted':'';n.textContent=label;if(key===metric){n.append(' ');const arrow=document.createElement('span');arrow.className='mc336-sort-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent=dir==='asc'?'↑':'↓';n.append(arrow);n.title='Toque para inverter a ordenação';}const accessible=period?'% CDI 12M':label;
   n.setAttribute('aria-label',accessible+(key===metric?(dir==='asc'?', crescente. Inverter para decrescente':', decrescente. Inverter para crescente'):', ordenar do maior para o menor'));n.setAttribute('aria-pressed',String(key===metric));n.addEventListener('click',()=>{if(!active()||mc120Mode!=='lista'||!sort)return;const [current,direction]=mc868Mode(sort.value);const wanted=mc868SortValue(key,current===key&&direction==='desc'?'asc':'desc');if(Array.from(sort.options).some(o=>o.value===wanted)){mc120Expanded=null;change(sort,wanted);schedule();}});mc121Head.append(n);
  }
  const end=document.createElement('span');end.setAttribute('aria-hidden','true');mc121Head.append(end);
  if(focused)mc121Head.querySelector('button[data-metric="'+focused+'"]')?.focus({preventScroll:true});
 }
 mc121Head.hidden=mc120Mode!=='lista'||!cards.querySelector('.fund-card-mobile-v26');if(mc121Head.hidden){mc122Shift=0;mc121Head.style.removeProperty('transform');mc121Head.style.removeProperty('--mc122-shift');mc121Head.removeAttribute('data-mc154-clipped');}else mc122ScheduleSticky();
}
function mc334CdiMetric(row,period,ret){
 const n=row&&ret?.value!=='—'&&typeof v927CdiRatio==='function'?v927CdiRatio(row,period):null;
 return {label:'% CDI '+mc334CdiLabels[period],value:Number.isFinite(n)?fmt.format(n===0?0:n)+'%':'—',sign:'neutral'};
}
function mc120Metrics(card,row=rowFor(card)?.row){
 const read=(label,selector)=>{const el=card.querySelector(selector);return {label,value:el?.textContent.trim()||'—',sign:el?.dataset.mc862Sign||'neutral'};};
 const map={
  dia:read('Dia','.fund-card-perf-short-v68>span:nth-child(1)>strong'),
  mes:read('Mês','.fund-card-perf-short-v68>span:nth-child(2)>strong'),
  ano:read('No ano','.fund-card-perf-short-v68>span:nth-child(3)>strong'),
  m12:read('12M','.fund-card-perf-highlight-v68>span:not(.cdi)>strong'),
  app:{label:'Aplic. inicial',value:r257Minimum(row,card.querySelector('.mc864-app-value')?.textContent.trim()),sign:'neutral'}
 };
 const {keys}=mc121Keys(),ratioKey=keys[1],period=mc334CdiPeriods[ratioKey];
 map.cdi=mc334CdiMetric(row,'12m',map.m12);
 if(ratioKey!=='cdi')map[ratioKey]=mc334CdiMetric(row,period,map[period]);
 return {primary:keys.map(k=>map[k]),extra:['dia','mes','ano','m12','cdi'].filter(k=>!keys.includes(k)).map(k=>map[k]),appShown:keys.includes('app')};
}
// R136: nunca infere um código SIART a partir do CNPJ ou do nome.
function mc136ProductCode(row,card){
 const valid=v=>{const s=String(v??'').trim();return /^\d{1,12}$/.test(s)?s:'';};
 for(const key of ['Código SIART','Codigo SIART','SIART']){
  const value=valid(row?.[key]);if(value)return {value,label:'SIART'};
 }
 const meta=row?.__fundosMeta;
 // R162: prefer the catalog product code consistently with mobile rankings.
 const catalogCode=valid(row?.codfundo)||valid(meta?.codfundo);
 if(catalogCode)return {value:catalogCode,label:'SIART'};
 for(const raw of [meta?.co_siico00,row?.co_siico00,meta?.co_siico,row?.co_siico,row?.['Código SIICO'],row?.['Codigo SIICO'],row?.SIICO]){
  const value=valid(raw);if(value)return {value,label:'SIICO'};
 }
 for(const key of ['Código do Produto','Codigo do Produto','Código Produto','Codigo Produto','Código do Fundo','Codigo do Fundo']){
  const value=valid(row?.[key]);if(value)return {value,label:'Código cadastral'};
 }
 const chip=card?.querySelector('.fund-code-chip');
 const raw=copyOriginals.get(chip)?.original??chip?.textContent??'';
 const value=valid(raw.trim().replace(/^(?:Cód\.|SIART|SIICO)\s*/i,''));
 return value?{value,label:'Código cadastral'}:null;
}
function mc161CodeText(code){return (code.label==='SIICO'?'SIICO':'SIART')+' '+(typeof radarCodeDisplay==='function'?radarCodeDisplay(code.value):String(code.value).replace(/^0+(?=\d)/,'').padStart(4,'0'));}
function mc120Row(card){
 const key=detailKey(card);if(!key)return;
 let b=card.querySelector(':scope > .mc120Row');
 if(!b){b=document.createElement('button');b.type='button';b.className='mc120Row';card.prepend(b);
  b.addEventListener('click',()=>{
   if(!active()||mc120Mode!=='lista')return;
   const currentKey=detailKey(card);if(!currentKey)return;
   const collapsing=mc120Expanded===currentKey&&card.classList.contains('open');
   mc120Expanded=collapsing?null:currentKey;
   const state=detailState(card);if(state){state.open=!collapsing;restoreDetailState(card);}
   sync();if(collapsing)mc123ReturnToFund(currentKey);
  });
 }
 const full=card.querySelector('.fund-card-list-name')?.textContent.trim()||'Fundo';
 const item=rowFor(card);
 const short=mc297DisplayName(full,item?.row);
 const category=mc121Category(card.querySelector('.fund-card-list-tags .cat-badge')?.textContent.trim()||'');
 const selected=!!(item&&typeof comparSet!=='undefined'&&comparSet.has(item.stable));
 const {primary:metrics,extra,appShown}=mc120Metrics(card,item?.row);
 const expanded=mc120Expanded===key;
 const state=detailState(card);if(state&&state.open!==expanded){state.open=expanded;restoreDetailState(card);}
 card.toggleAttribute('data-mc120-expanded',expanded);card.toggleAttribute('data-mc121-app-shown',appShown);
 let complement=card.querySelector(':scope > .mc121Complement');if(expanded){if(!complement){complement=document.createElement('div');complement.className='mc121Complement';card.querySelector('.fund-card-performance-v68')?.before(complement);}const sig=JSON.stringify(extra);if(complement.dataset.signature!==sig){complement.dataset.signature=sig;complement.replaceChildren(...extra.map(m=>{const cell=document.createElement('span'),label=document.createElement('small'),value=document.createElement('strong');label.textContent=m.label;value.textContent=m.value;value.className='mc120-'+m.sign;cell.append(label,value);return cell;}));}}else complement?.remove();
 const details=card.querySelector('.fund-card-list-expanded');if(details&&expanded&&card.classList.contains('open')){let n=details.querySelector(':scope > .mc123DetailContext');if(!n){n=document.createElement('div');n.className='mc123DetailContext';details.prepend(n);}const legal=String(item?.row?.['Razão Social']||item?.row?.Fundo||full).trim();if(n.textContent!==legal)n.textContent=legal;detailOrder(n,0,true);const head=details.querySelector('.fund-card-expanded-head');if(head)detailOrder(head,1,true);}
 mc120SetAttr(b,'aria-expanded',String(expanded));mc120SetAttr(b,'aria-label',(expanded?'Recolher ':'Expandir ')+full);
 const eligible=!!(item&&autoApi()?.eligible(item.row)&&!autoApi()?.active());
 const productCode=mc136ProductCode(item?.row,card);
 const hour=r373Text(item?.row);
 const sig=JSON.stringify([short,category,selected,metrics,expanded,eligible,productCode,hour]);
 if(b.dataset.signature===sig)return;
 b.dataset.signature=sig;
 const node=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const name=node('span','mc120Identity'),meta=node('span','mc136Meta');
 meta.append(node('small','mc120Category',category+(selected?' · Selecionado':'')));
 if(productCode){const code=node('span','mc136Code',mc161CodeText(productCode));code.title=productCode.label==='SIICO'?'SIICO':'SIART';code.setAttribute('aria-label',code.title+' '+productCode.value);meta.append(code);}
 name.append(node('strong','mc120Name',short),meta);
 const op=[];if(eligible)op.push(makeAutoMark(true));if(hour){const mark=node('small','r373-hour-mark');r382HourContent(mark,hour);op.push(mark);}r380Operations(name,op);
 const cells=metrics.map(m=>{const n=node('span','mc120Metric');n.append(node('strong','mc120-'+m.sign,m.value));n.setAttribute('aria-label',m.label+': '+m.value);return n;});
 // R383: reserve the compact operational line across the grid when both attributes exist.
 // This prevents a second line inside the narrow identity column without shrinking text.
 const operations=name.querySelector(':scope > .r380-operations');
 if(op.length===2&&operations){
  operations.style.setProperty('grid-column','1 / -1','important');
  operations.style.setProperty('grid-row','2','important');
  b.style.setProperty('row-gap','2px','important');
  b.replaceChildren(name,...cells,node('span','mc120Chevron',expanded?'⌃':'⌄'),operations);
 }else{
  b.style.removeProperty('row-gap');
  b.replaceChildren(name,...cells,node('span','mc120Chevron',expanded?'⌃':'⌄'));
 }
}
function mc120Sync(){
 if(!mc120Control||!cards)return;
 for(const b of mc120Control.querySelectorAll('button'))mc120SetAttr(b,'aria-pressed',String(b.dataset.mode===mc120Mode));
 cards.toggleAttribute('data-mc120-list',mc120Mode==='lista');
 // Cada linha já foi preparada por r322PrepareCard no mesmo sync.
 if(mc120Mode!=='lista')mc121CleanRows();mc121Header();mc121PageSync();
}
function mc121CleanRows(){cards?.querySelectorAll('.mc120Row,.mc121Complement,.mc121Official,.mc123DetailContext').forEach(n=>n.remove());cards?.querySelectorAll('[data-mc120-expanded],[data-mc121-app-shown]').forEach(n=>{n.removeAttribute('data-mc120-expanded');n.removeAttribute('data-mc121-app-shown');});}
function mc120Disable(){mc335Periods?.remove();mc335Periods=null;mc120Control?.remove();mc120Control=null;mc120Expanded=null;cards?.removeAttribute('data-mc120-list');mc121CleanRows();mc121Head?.remove();mc121Head=null;mc122Shift=0;if(mc122Frame){cancelAnimationFrame(mc122Frame);mc122Frame=0;}mc121PageControl?.remove();mc121PageControl=null;}
function mc870SyncChips(){
 if(!mc870Chips)return;
 const entries=[];
 if(!(exclusionState.mono&&exclusionState.fmp)){
  if(exclusionState.mono)entries.push({id:'mc117-mono',label:'Sem monoação'});
  if(exclusionState.fmp)entries.push({id:'mc117-fmp',label:'Sem FMP / FGTS'});
 }
 for(const id of ['mobileAudienceSelectV609','mobileCategorySelectV74','mobileRiskSelectV198']){
  const el=$(id);if(el?.value)entries.push({id,label:el.selectedOptions[0]?.textContent.trim()||el.value});
 }
 const amount=$('applicationLimitV902');
 if(amount?.value.trim()&&amount.getAttribute('aria-invalid')!=='true')entries.push({id:'applicationClearV902',label:'Até R$ '+amount.value.trim().replace(/^R\$\s*/,'')});
 if($('toggleSemDados')?.checked)entries.push({id:'toggleSemDados',label:'Ocultar sem retorno · '+(typeof r351CatalogPeriod==='function'?r351PeriodLabels[r351CatalogPeriod()]:'12M')});
 try{for(const value of JSON.parse($('strategyToggleV901')?.dataset.ux928Strategies||'[]'))if(typeof value==='string')entries.push({id:'strategyToggleV901',label:value,value});}catch(e){}
 const sig=JSON.stringify(entries);
 if(mc870Chips.dataset.signature===sig)return;
 mc870Chips.dataset.signature=sig;mc870Chips.hidden=!entries.length;
 mc870Chips.replaceChildren();
 for(const entry of entries){
  const button=document.createElement('button');button.type='button';button.className='mc870-chip';
  const label=document.createElement('span');label.textContent=entry.label;
  const cross=document.createElement('span');cross.textContent='×';cross.setAttribute('aria-hidden','true');
  button.append(label,cross);button.setAttribute('aria-label','Remover filtro: '+entry.label);
  button.addEventListener('click',()=>{
   if(!active())return;
   const el=$(entry.id);if(!el)return;
   if(entry.id==='strategyToggleV901')el.dispatchEvent(new CustomEvent('ux928-remove-strategy',{detail:entry.value}));
   else if(entry.id==='toggleSemDados'||entry.id==='applicationClearV902'||entry.id.startsWith('mc117-'))el.click();
   else change(el,'');
   schedule();
  });
  mc870Chips.append(button);
 }
}
// R185: preserve o rodapé visível na troca de página, mesmo com alturas diferentes.
let mc156Sequence=0;
function mc156ChangePage(target,keyboard){
 const seq=++mc156Sequence;
 const pager=mc870Pager;
 if(!pager?.isConnected||!cards?.isConnected)return;
 const viewport=window.visualViewport;
 const nav=$('mf860Nav');
 const before=pager.getBoundingClientRect();
 const top=Math.max(0,viewport?.offsetTop||0);
 const bottom=Math.min(top+(viewport?.height||window.innerHeight),nav?.getBoundingClientRect().top??Infinity);
 const desired=Math.max(top+4,Math.min(before.top,bottom-before.height-8));
 const scrollRoot=document.scrollingElement||document.documentElement;
 const oldAnchor=scrollRoot.style.getPropertyValue('overflow-anchor');
 const oldPriority=scrollRoot.style.getPropertyPriority('overflow-anchor');
 scrollRoot.style.setProperty('overflow-anchor','none','important');
 const restore=()=>{
  if(oldAnchor)scrollRoot.style.setProperty('overflow-anchor',oldAnchor,oldPriority);
  else scrollRoot.style.removeProperty('overflow-anchor');
 };
 function align(){
  if(!active()||seq!==mc156Sequence||Number(currentPage)!==target||!mc870Pager?.isConnected||mc870Pager.hidden)return;
  const rect=mc870Pager.getBoundingClientRect();
  const vtop=Math.max(0,window.visualViewport?.offsetTop||0);
  const vbottom=Math.min(vtop+(window.visualViewport?.height||window.innerHeight),$('mf860Nav')?.getBoundingClientRect().top??Infinity);
  const goal=Math.max(vtop+4,Math.min(desired,vbottom-rect.height-8));
  const delta=rect.top-goal;
  if(Math.abs(delta)>1)window.scrollBy({top:delta,left:0,behavior:'instant'});
  mc122Sticky();
 }
 try{
  mc120Expanded=null;
  window.changeFundPageV168(target);
  // A renderização nativa segura a altura antiga por 220 ms; liberar antes
  // da primeira pintura evita um segundo deslocamento quando a lista encolhe.
  cards.style.removeProperty('min-height');
  sync();
  if(mc121Head){
   mc122Shift=0;mc121Head.style.removeProperty('transform');
   mc121Head.removeAttribute('data-mc154-clipped');
  }
  align();
  if(keyboard&&mc870Pager?.isConnected&&!mc870Pager.contains(document.activeElement)){
   mc870Pager.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
  }
 }finally{restore();}
 schedule();
}
function mc870SyncPagination(){
 const native=$('pageBtns'),result=$('resultInfo');
 if(!native||!result||typeof filtered==='undefined'||typeof currentPage==='undefined'||typeof perPage==='undefined')return;
 const total=perPage===9999?1:Math.ceil(filtered.length/perPage),page=Math.min(Math.max(1,currentPage),Math.max(1,total));
 if(!mc870Pager||!mc870Pager.isConnected){
  mc870Pager=document.createElement('div');mc870Pager.id='mc870Pager';mc870Pager.setAttribute('role','navigation');mc870Pager.setAttribute('aria-label','Paginação dos fundos');native.after(mc870Pager);
 }
 const footer=native.closest('.pagination-row');
 const ready=root.dataset.r332CatalogData==='ready';
 const count=ready?filtered.length:0;
 if(footer){mc120SetAttr(footer,'data-r345-pagination',count<=1?'none':total<=1?'single':'multi');mc120SetAttr(footer,'data-r345-top',count>5?'show':'hide');}
 const sig='r345/'+page+'/'+total+'/'+Number(count>1);
 if(mc870Pager.dataset.signature!==sig){
  const focused=mc870Pager.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
  mc870Pager.dataset.signature=sig;mc870Pager.replaceChildren();mc870Pager.hidden=count<=1||total<=1;mc870Pager.toggleAttribute('data-r338-single',total<=1);
  if(count>1&&total>1){
   function btn(label,target,disabled=false,selected=false,aria=''){
    const b=document.createElement('button');b.type='button';b.className='page-btn'+(selected?' active':'');b.textContent=label;b.disabled=disabled;
    if(aria)b.setAttribute('aria-label',aria);if(selected)b.setAttribute('aria-current','page');
    if(!disabled&&!selected)b.addEventListener('click',ev=>{
     if(!active()||typeof window.changeFundPageV168!=='function')return;
     // O paginador mobile é o único dono da rolagem. V108 escuta click no document.
     ev.stopPropagation();
     mc156ChangePage(target,ev.detail===0);
    });
    mc870Pager.append(b);
   }
   // R154: geometria constante em qualquer página.
   if(total>1){btn('«',1,page===1,false,'Primeira página');btn('‹',page-1,page===1,false,'Página anterior');}
   const current=document.createElement('span');current.className='mc154-page-current';
   current.textContent='Página '+page+' de '+Math.max(1,total);current.setAttribute('aria-current','page');
   current.setAttribute('aria-label','Página '+page+' de '+total);current.setAttribute('tabindex','-1');mc870Pager.append(current);
   if(total>1){btn('›',page+1,page===total,false,'Próxima página');btn('»',total,page===total,false,'Última página');}
   if(focused){const same=Array.from(mc870Pager.querySelectorAll('button:not(:disabled)')).find(b=>b.getAttribute('aria-label')===focused);(same||current).focus({preventScroll:true});}
  }
 }
 const prior=copyOriginals.get(result);const raw=prior&&result.textContent===prior.applied?prior.original:result.textContent;
 if(/^Resultado:\s*[\d.]+\s+fundos?\s+encontrados?\s*·\s*exibindo\s+\d+[–-]\d+$/i.test(raw)&&filtered.length&&perPage!==9999){
  const start=(page-1)*perPage+1,end=Math.min(page*perPage,filtered.length);
  mobileCopy(result,start+'–'+end+' de '+filtered.length.toLocaleString('pt-BR')+' fundos');
 }
}
let mc137SearchOriginal=null;
function mc137SearchCopy(){const input=$('searchInput');if(!input)return;if(mc137SearchOriginal?.input!==input)mc137SearchOriginal={input,placeholder:input.getAttribute('placeholder'),aria:input.getAttribute('aria-label')};const label='Nome, SIART, CNPJ ou benchmark';mc120SetAttr(input,'placeholder',label);mc120SetAttr(input,'aria-label','Buscar fundo por nome, SIART, CNPJ ou benchmark');}
function mc137SearchRestore(){if(!mc137SearchOriginal)return;const {input,placeholder,aria}=mc137SearchOriginal;for(const [key,val,applied] of [['placeholder',placeholder,'Nome, SIART, CNPJ ou benchmark'],['aria-label',aria,'Buscar fundo por nome, SIART, CNPJ ou benchmark']]){if(input.getAttribute(key)!==applied)continue;if(val===null)input.removeAttribute(key);else mc120SetAttr(input,key,val);}mc137SearchOriginal=null;}
// R322: only direct native-card replacement triggers pre-paint presentation.
// Deep mutations from our own enhancements are handled by the existing coalesced sync.
function r322PrepareCard(card){
 // R347: category/detail decoration must never prevent the selected list view.
 let failed=false;
 try{present(card);}catch(error){
  failed=true;console.warn('Radar: apresentação do cartão mobile',error);
 }
 if(mc120Mode==='lista'){
  try{mc120Row(card);}catch(error){
   failed=true;console.warn('Radar: linha compacta mobile',error);
  }
 }
 card.setAttribute('data-r322-presented',failed?'fallback':'');
}
function r322CardsMutated(records){
 if(active()&&cards&&records.some(r=>r.type==='childList'&&r.target===cards&&Array.from(r.addedNodes).some(n=>n.nodeType===1&&n.matches('.fund-card-mobile-v26')))){
  cards.toggleAttribute('data-mc120-list',mc120Mode==='lista');
  for(const card of cards.querySelectorAll(':scope > .fund-card-mobile-v26:not([data-r322-presented])'))r322PrepareCard(card);
 }
 schedule();
}
// R332 — no false zero or legacy empty state while the base is still loading.
let r332DataNotice=null,r332DataTimer=0,r332DataSince=0;
function r332CatalogDataReady(){
 if(r332DataTimer){clearTimeout(r332DataTimer);r332DataTimer=0;}
 let ready=false;
 try{ready=typeof allRows!=='undefined'&&Array.isArray(allRows)&&allRows.length>0&&!!window.__V932_AUDIT__;}catch(_){}
 if(ready){root.dataset.r332CatalogData='ready';r332DataSince=0;if(r332DataNotice)r332DataNotice.hidden=true;return true;}
 if(!r332DataSince)r332DataSince=Date.now();
 const elapsed=Date.now()-r332DataSince;
 const failure=$('v921Status')?.getAttribute('data-v9328a-error')==='true'||$('v934Notice')?.dataset.failed==='true'||navigator.onLine===false||elapsed>=15000;
 root.dataset.r332CatalogData=failure?'unavailable':'loading';
 if(!r332DataNotice){
  r332DataNotice=document.createElement('div');r332DataNotice.id='radarCatalogDataR332';r332DataNotice.setAttribute('role','status');
  const message=document.createElement('span'),retry=document.createElement('button');retry.type='button';retry.textContent='Tentar novamente';retry.addEventListener('click',()=>location.reload());const skeleton=document.createElement('div');skeleton.className='r343-catalog-skeleton';skeleton.setAttribute('aria-hidden','true');
  for(let n=0;n<5;n++){const row=document.createElement('div');row.className='r343-skeleton-row';row.innerHTML='<div class="r343-skeleton-name"><i class="r343-skeleton-bar"></i><i class="r343-skeleton-bar"></i></div><i class="r343-skeleton-bar"></i><i class="r343-skeleton-bar"></i>';skeleton.append(row);}
  r332DataNotice.append(message,skeleton,retry);cards.before(r332DataNotice);
 }
 r332DataNotice.hidden=false;const msg=failure?'A base de fundos ainda não está disponível.':elapsed>=5000?'A sincronização está demorando mais que o habitual. Você pode continuar navegando.':'Sincronizando a base de fundos…';if(r332DataNotice.firstElementChild.textContent!==msg)r332DataNotice.firstElementChild.textContent=msg;r332DataNotice.lastElementChild.hidden=!failure;r332DataNotice.querySelector(".r343-catalog-skeleton").hidden=failure;
 // Poll only the data state, not every filter/card/geometry computation.
 r332DataTimer=setTimeout(()=>{if(active()&&cards&&r332CatalogDataReady())schedule();},failure?1500:500);
 return false;
}
function sync(){
 queued=false;syncCompareCount();if(!active()||!shell){syncSearchJump();return;}
 const r332Ready=r332CatalogDataReady();
 refineTitle();mc137SearchCopy();
 syncExclusions();syncAutoQuick();r373Sync();
 syncSort();
 r351SyncFilterLabel();
 mc868SyncMenus();
 for(const el of copyOriginals.keys())if(!el.isConnected)copyOriginals.delete(el);
 for(const el of styleOriginals.keys())if(!el.isConnected)styleOriginals.delete(el);
 const n=filterCount(),label='Filtros'+(n?' ('+n+')':'');
 const badge=toggle.querySelector('.mc167-filter-count');
 if(badge.textContent!==String(n))badge.textContent=String(n);
 if(badge.hidden!==!n)badge.hidden=!n;
 if(toggle.getAttribute('aria-label')!==label)toggle.setAttribute('aria-label',label);
 clear.hidden=!n;
 r380SyncPage();mc870SyncChips();mc870SyncPagination();r345SyncSearchClear();
 const total=r332Ready&&typeof filtered!=='undefined'&&Array.isArray(filtered)?filtered.length:null;
 const count=total===null?(root.dataset.r332CatalogData==='unavailable'?'Base indisponível':'Carregando…'):total.toLocaleString('pt-BR')+(total===1?' fundo':' fundos');
 const out=status.querySelector('span');if(out.textContent!==count)out.textContent=count;mc120SetAttr(out,'aria-label',total===null?count:count+' encontrados');
 if(filterApply){
  const label=total===null?'Exibir fundos':'Exibir '+total.toLocaleString('pt-BR')+(total===1?' fundo':' fundos');
  if(filterApply.textContent!==label)filterApply.textContent=label;
 }
 syncStrategyMobileStyle();
 for(const el of originals.keys())if(!el.isConnected)originals.delete(el);
 for(const el of appOriginals.keys())if(!el.isConnected)appOriginals.delete(el);
 if(r332Ready)cards.querySelectorAll('.fund-card-mobile-v26').forEach(r322PrepareCard);
 mc120Sync();mc335PeriodSync(r332Ready);syncSearchJump();
}
function r345SyncSearchClear(){const search=$('searchInput'),clearButton=$('catalogSearchClearV761');if(search&&clearButton){const empty=!search.value.trim();if(clearButton.hidden!==empty)clearButton.hidden=empty;}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function disable(){
 r313RestoreReferences();r373Unmount();r380PageAuto=false;cards?.querySelectorAll('.r380-operations').forEach(n=>n.remove());
 const footer=$('pageBtns')?.closest('.pagination-row');footer?.removeAttribute('data-r345-pagination');footer?.removeAttribute('data-r345-top');
 if(r332DataTimer)clearTimeout(r332DataTimer);r332DataTimer=0;r332DataSince=0;r332DataNotice?.remove();r332DataNotice=null;root.removeAttribute('data-r332-catalog-data');
 r256Clean();cards?.querySelectorAll('[data-r322-presented]').forEach(el=>el.removeAttribute('data-r322-presented'));mc137SearchRestore();mc120Disable();
 mc868RestoreMenus();
 mc870PaginationObserver?.disconnect();mc870PaginationObserver=null;mc870Chips?.remove();mc870Chips=null;mc870Pager?.remove();mc870Pager=null;
 observer?.disconnect();observer=null;searchObserver?.disconnect();searchObserver=null;searchJump?.remove();searchJump=null;$('mc154FooterTop')?.remove();restoreCardHierarchy();restoreCopy();clearDetailPresentation();open(false);toolbar?.remove();autoQuick?.remove();autoQuick=null;cards?.querySelectorAll('.mc135AutoMark').forEach(n=>n.remove());status?.remove();filterFooter?.remove();filterFooter=filterApply=null;exclusionBox?.remove();exclusionBox=null;
 for(const [el,old] of originals){if(el.isConnected&&el.textContent===old.formatted)el.textContent=old.text;el.removeAttribute('data-mc862-sign');}
 originals.clear();cards?.querySelectorAll('.mc862Compare').forEach(b=>b.remove());
 cards?.querySelectorAll('[data-mc871-risk]').forEach(b=>b.removeAttribute('data-mc871-risk'));
 cards?.querySelectorAll('[data-mc244-boletim]').forEach(mc244Clear);
 mobileDetailStates.clear();
 root.removeAttribute('data-mobile-catalog-v932862');shell=cards=toolbar=status=sort=toggle=clear=null;
}
function enable(){
 if(!active()){if(shell)disable();return;}
 mc246LoadDocs();
 if(shell){schedule();return;}
 const host=$('fundFilterShell'),box=$('mobileFundCards'),bar=host?.querySelector('.fund-primary-toolbar-v217');
 if(!host||!box||!bar||!$('mobileSortSelectV75')||!$('applicationOrderV902'))return;
 shell=host;cards=box;
 toolbar=document.createElement('div');toolbar.id='mc862Toolbar';
 toolbar.innerHTML='<button id="mc862Toggle" type="button" aria-expanded="false" aria-controls="mobileCategorySelectShellV74 strategyFilterV901 applicationFilterV902 mc117Exclusions"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 4h18l-7 8v6l-4 2v-8z"/></svg><span>Filtros</span><span class="mc167-filter-count" aria-hidden="true" hidden>0</span></button><select id="mc862Sort" aria-label="Ordenar fundos"></select>';
 status=document.createElement('div');status.id='mc862Status';status.innerHTML='<span aria-live="polite">Carregando fundos…</span><button id="mc862Clear" type="button" aria-label="Limpar filtros" hidden>Limpar</button>';
 mc870Chips=document.createElement('div');mc870Chips.id='mc870Chips';mc870Chips.hidden=true;mc870Chips.setAttribute('aria-label','Filtros ativos');
 toolbar.append(mountAutoQuick());bar.append(toolbar,mc870Chips,status);toggle=$('mc862Toggle');sort=$('mc862Sort');clear=$('mc862Clear');
 r373Mount();open(false);
 toggle.addEventListener('click',()=>open(!shell.hasAttribute('data-mc862-open')));
 clear.addEventListener('click',()=>{$('clearFiltersTop')?.click();schedule();});
 sort.addEventListener('change',()=>{
  if(!active())return;
  const v=sort.value;try{localStorage.setItem(mc122SortKey,v);}catch(e){}
  mc120Expanded=null;mc122ApplySort(v);schedule();
 });
 root.setAttribute('data-mobile-catalog-v932862','');
 mountExclusions();mountFilterFooter();mc120Mount();
 addSearchJump();
 observer=new MutationObserver(r322CardsMutated);
 observer.observe(shell,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','aria-pressed','data-ux928-strategies']});
 observer.observe(cards,{subtree:true,childList:true,characterData:true});
 mc870PaginationObserver=new MutationObserver(schedule);for(const target of [$('pageBtns'),$('resultInfo')])if(target)mc870PaginationObserver.observe(target,{childList:true,subtree:true,characterData:true});
 mc121UseSize();mc122InitSort();sync();
}

/* R248 — ficha Ranking mobile: renderer isolado, dados do spotlight e resolução documental compartilhada. */
let r248Dialog=null,r248Row=null,r248Docs=[],r248Focus=null,r248Overflow='',r248Observer=null;
const r248Active=()=>mq.matches&&root.dataset.v875View==='rankings';
const r248El=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
function r248Percent(raw){
 const s=String(raw??'').trim().replace(/\s+/g,'');if(!/^[+-]?\d+(?:[.,]\d+)?%$/.test(s))return s||'—';
 const n=Number(s.slice(0,-1).replace(',','.'));if(!Number.isFinite(n))return s;
 return (s.startsWith('+')&&n>0?'+':'')+fmt.format(n)+'%';
}
function r248Prazos(raw){return String(raw||'').replace(/\bD\+\s*0*(\d+)\s*(?:\((du|dc)\))?/gi,(_,n,unit)=>'D+'+Number(n)+(unit?' ('+unit.toLowerCase()+')':''));}
function r248Details(title,open){
 const d=r248El('details','r248-section');d.open=open;d.append(r248El('summary','',title));return d;
}
function r248Facts(target,selectors){
 const grid=r248El('div','r248-facts-grid');
 for(const selector of selectors)for(const field of document.querySelectorAll('#fspotFacts '+selector+' .ranking-v794-card')){
  const label=field.querySelector(':scope > span')?.textContent.trim()||'';
  const value=field.querySelector(':scope > strong')?.textContent.trim()||'—';
  const map={'Conversão do resgate':'Cotização do resgate','Pagamento do resgate':'Liquidação do resgate','Adiantamento':'Antecipação de resgate','Referência':'Benchmark','Aplicação mínima':'Aplicação mínima inicial','Horário limite':'Horários-limite','Código do fundo':'Código do fundo','Captação':'Novas aplicações'};
  const item=r248El('div','r248-fact');
  const actualCode=label==='Código do fundo'?mc136ProductCode(r248Row,null):null;
  const displayLabel=actualCode?(actualCode.label==='SIICO'?'SIICO':'SIART'):map[label]||label;
  let displayValue=actualCode?mc161CodeText(actualCode).replace(/^(SIART|SIICO|Cód\.)\s+/,''):r248Prazos(value.replace(/^[●○]\s*/,''));
  if(label==='Taxa de administração'&&/^\d+(?:[.,]\d+)?\s*%$/.test(displayValue))displayValue+=' a.a.';
  if(['CNPJ','Estratégia','Horário limite','Adiantamento','Captação'].includes(label))item.classList.add('r248-wide');
  item.append(r248El('span','',displayLabel),r248El('strong','',displayValue));
  const extra=field.querySelector(':scope > small');if(extra)item.append(r248El('small','',extra.textContent.trim()));
  grid.append(item);
 }
 target.append(grid);
}
function r248RenderDocs(){
 if(!r248Dialog?.open||!r248Row)return;
 const host=r248Dialog.querySelector('.r248-docs'),quick=r248Dialog.querySelector('.r249-rank-commercial');if(!host||!quick)return;
 const doc=mc244Boletim(r248Row,null);
 const safe=raw=>{try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname==='www.caixa.gov.br'&&!u.username&&!u.password&&!u.port?u.href:'';}catch(e){return '';}};
 const seen=new Set(),items=[];
 if(doc&&safe(doc.url)){
  seen.add(safe(doc.url));quick.href=doc.url;quick.title=doc.evidence;quick.dataset.documentAudit=doc.pending?'pending':'confirmed';quick.hidden=false;
 }else{quick.hidden=true;quick.removeAttribute('href');quick.removeAttribute('data-document-audit');}
 for(const item of r248Docs){
  const url=safe(item.url);if(!url||seen.has(url))continue;
  if(/\bLAC_\d+\.pdf$/i.test(new URL(url).pathname)){if(!doc)continue;else continue;}
  seen.add(url);
  const label=item.label.replace(/^(?:IC|TA|CM|BC|R|L|C)\s+/i,'').trim();
  items.push({url,label:/^informações complementares$/i.test(label)?'Informe':/^termo de adesão$/i.test(label)?'Termo':/^lâmina de informações essenciais$/i.test(label)?'Lâmina':label});
 }
 const signature=JSON.stringify(items);if(host.dataset.signature===signature)return;host.dataset.signature=signature;host.replaceChildren();
 for(const item of items){
  const a=r248El('a',item.commercial?'r248-commercial':'',item.label);a.href=item.url;a.target='_blank';a.rel='noopener';
  if(item.commercial){a.title=item.evidence;a.dataset.documentAudit=item.pending?'pending':'confirmed';a.append(r248El('small','','PDF · Fonte CAIXA'));}
  host.append(a);
 }
 if(!items.length)host.append(r248El('p','r248-muted',doc?'Nenhum outro documento disponível na base.':'Nenhum documento disponível na base.'));
}
function r248Close(){
 if(r248Dialog?.open)r248Dialog.close();
}
function r256RankSummary(row,facts,quick){
 const raw=String(row?.['Data Rentabilidade Ref']??'').trim();
 const date=/^\d{2}\/\d{2}\/\d{4}$/.test(raw)?raw:/^\d{4}-\d{2}-\d{2}$/.test(raw)?raw.split('-').reverse().join('/'):'';
 const cota=mc242Cota(row?.['Cota (R$)']);
 const box=r248El('div','r256-commercial-summary');
 const fields=Array.from(facts.querySelectorAll('.r248-fact'));
 const app=fields.find(n=>/^aplica[cç][aã]o (m[ií]nima|inicial)/i.test(n.querySelector('span')?.textContent||''));
 if(app){app.querySelector('span').textContent='Aplicação mínima inicial';const value=app.querySelector('strong');if(value)value.textContent=r257Minimum(row,value.textContent);box.append(app);}
 else{const field=r248El('div','r248-fact');field.append(r248El('span','','Aplicação mínima inicial'),r248El('strong','',r257Minimum(row)));box.append(field);}
 const existing=fields.find(n=>/^(valor da )?cota$/i.test(n.querySelector('span')?.textContent||''));
 if(cota){
  const field=r248El('div','r248-fact');field.append(r248El('span','','Valor da cota'),r248El('strong','',cota),r248El('small','',date?'Ref.: '+date:'Data não informada'));box.append(field);if(date)existing?.remove();
 }else if(existing){box.append(existing);}
 else{const field=r248El('div','r248-fact');field.append(r248El('span','','Valor da cota'),r248El('strong','','—'));box.append(field);}
 quick.before(box);
}
function r248Open(row,options,original,context){
 if(!r248Active()||options?.source!=='ranking'||typeof HTMLDialogElement==='undefined')return original.call(context,row,options);
 if(r248Dialog?.open)r248Close();
 const oldOverflow=document.body.style.overflow,focus=document.activeElement;
 // O renderer existente é executado uma vez para aproveitar suas fontes, cálculos e ações.
 original.call(context,row,options);
 const legacy=$('fundSpotlightOverlay'),legacyClose=$('fspotClose'),legacyLocate=$('fspotVerTabela');
 if(!legacy?.classList.contains('open')||!legacyClose||!legacyLocate||!$('fspotMetrics'))return;
 const d=r248El('dialog','r248-ranking-dialog');d.id='radarRankingDetailsR248';d.setAttribute('aria-labelledby','r248FundTitle');
 const head=r248El('header','r248-head'),top=r248El('div','r248-top');
 let badge=$('fspotKind')?.textContent||'Ranking';badge=badge.replace(/^#(\d+)/,'$1º lugar');
 if(options.view==='negativos'||options.view==='negative')badge=badge.replace(/Ranking geral/i,'Negativos');
 top.append(r248El('span','r248-context',badge));const close=r248El('button','r248-close','×');close.type='button';close.setAttribute('aria-label','Fechar detalhes');top.append(close);head.append(top);
 const full=$('fspotTitle')?.textContent.trim()||row?.Fundo||'Detalhes do fundo';
 let short=full;try{if(typeof catalogShortFundNameV594==='function')short=catalogShortFundNameV594(row?.Fundo||full)||full;}catch(e){}
 const title=r248El('h2','',short);title.id='r248FundTitle';head.append(title);
 if(short!==full)head.append(r248El('p','r249-legal',full));
 const code=mc136ProductCode(row,null);const meta=[$('fspotMeta')?.textContent.trim(),code?mc161CodeText(code):''].filter(Boolean).join(' · ');head.append(r248El('p','r248-meta',meta));
 const body=r248El('div','r248-scroll');const metrics=r248El('div','r248-metrics');
 for(const item of $('fspotMetrics').querySelectorAll('.fspot-metric-item')){
  const label=item.querySelector('.fspot-metric-label')?.textContent.trim()||'';
  const val=item.querySelector('.fspot-metric-val');const box=r248El('div','r248-metric');
  const cdi=/CDI/i.test(label);const criterion=item.classList.contains('ranking-v794-criterion');
  if(criterion)box.classList.add('r248-criterion');
  const value=r248El('strong',cdi?'r248-neutral':val?.classList.contains('pos')?'r248-pos':val?.classList.contains('neg')&&/^[-−]/.test(val.textContent.trim())?'r248-neg':'r248-neutral',r248Percent(val?.textContent));
  box.append(r248El('span','',label==='12M'?'12 meses':label),value);
  if(criterion)box.append(r248El('small','r248-criterion-note','Critério do ranking'));
  const note=item.querySelector('.ranking-v793-metric-note');if(note)box.append(r248El('small','',note.textContent));metrics.append(box);
 }
 const criterion=metrics.querySelector('.r248-criterion');if(criterion)metrics.prepend(criterion);
 const cdiMetric=Array.from(metrics.children).find(e=>/CDI/i.test(e.querySelector('span')?.textContent||''));
 if(cdiMetric&&criterion)criterion.after(cdiMetric);
 body.append(metrics);r248Row=row;
 const quick=r248El('a','r249-rank-commercial r249-commercial');quick.hidden=true;quick.target='_blank';quick.rel='noopener';
 quick.append(r248El('span','','Boletim Comercial ↗'),r248El('small','','PDF · Fonte CAIXA'));body.append(quick);
 const facts=r248Details('Características',false);r248Facts(facts,['.ranking-v794-information','.ranking-v794-characteristics']);body.append(facts);r256RankSummary(row,facts,quick);
 const movement=r248Details('Movimentação e liquidez',false);r248Facts(movement,['.ranking-v794-movement']);body.append(movement);
 const docs=r248Details('Outros documentos oficiais',false);docs.append(r248El('div','r248-docs'));body.append(docs);
 const note=$('fspotNote')?.querySelector('.ranking-v794-about-text')?.textContent.trim();if(note){const reading=r248Details('Leitura consultiva',false);reading.append(r248El('p','r248-reading',note));body.append(reading);}
 r248Docs=Array.from($('fspotDocs')?.querySelectorAll('a')||[],a=>({url:a.href,label:a.textContent.trim()}));
 const actions=r248El('footer','r248-actions');const locate=r248El('button','r248-primary','Localizar no catálogo');locate.type='button';actions.append(locate);
 const official=$('fspotLinkCaixa');if(official&&official.style.display!=='none'&&official.href){const a=r248El('a','','Página oficial ↗');a.href=official.href;a.target='_blank';a.rel='noopener';actions.append(a);}
 const locateFn=legacyLocate.onclick;
 d.append(head,body,actions);document.body.append(d);
 // Fecha o painel antigo antes da primeira pintura, sem alterar o fluxo desktop.
 legacyClose.click();
 if(legacy.classList.contains('open')){d.remove();r248Row=null;return;}
 r248Dialog=d;r248Focus=focus;r248Overflow=oldOverflow;document.body.style.overflow='hidden';
 d.addEventListener('close',()=>{if(r248Dialog!==d)return;document.body.style.overflow=r248Overflow;r248Dialog=null;r248Row=null;r248Docs=[];d.remove();if(r248Focus?.isConnected)r248Focus.focus({preventScroll:true});r248Focus=null;});
 close.addEventListener('click',r248Close);locate.addEventListener('click',()=>{r248Close();if(typeof locateFn==='function')locateFn.call(legacyLocate);});
 d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)r248Close();});
 try{d.showModal();}catch(e){d.remove();r248Dialog=null;r248Row=null;document.body.style.overflow=oldOverflow;return original.call(context,row,options);}
 body.scrollTop=0;close.focus({preventScroll:true});r248RenderDocs();mc246LoadDocs();
}
function r248Install(){
 const original=window.__openFundSpotlightRowV793;
 if(typeof original!=='function'||original.__r248)return;
 const wrapped=function(row,options){return r248Open(row,options,original,this);};wrapped.__r248=true;window.__openFundSpotlightRowV793=wrapped;
}
function r248Init(){
 r248Install();window.addEventListener('load',r248Install,{once:true});
 document.addEventListener('click',r248Install,true);
 mq.addEventListener('change',()=>{if(!r248Active())r248Close();else r248Install();});
 r248Observer=new MutationObserver(()=>{if(!r248Active())r248Close();else{r248Install();mc246LoadDocs();}});
 r248Observer.observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 if(r248Active())mc246LoadDocs();
}

/* R249 — acesso ao Boletim Comercial no cabeçalho de cada fundo comparado.
   A ordem das colunas segue o mesmo comparSet utilizado pelo renderer original. */
let r249CompareObserver=null;
function r249CompareDocs(){
 const overlay=$('comparOverlay'),table=$('comparTable');
 if(!table)return;
 const open=mq.matches&&overlay?.classList.contains('open');
 let selected=[];try{if(open&&typeof comparSet!=='undefined')selected=Array.from(comparSet.values());}catch(e){}
 const headers=Array.from(table.querySelectorAll('thead th.ct-fundo'));
 const matched=open&&headers.length===selected.length;
 headers.forEach((th,i)=>{
  let a=th.querySelector('.r249-compare-commercial');
  const doc=matched?mc244Boletim(selected[i],null):null;
  if(!doc){a?.remove();return;}
  if(!a){a=r248El('a','r249-compare-commercial r249-commercial','Boletim Comercial ↗');a.target='_blank';a.rel='noopener';a.addEventListener('click',e=>e.stopPropagation());th.append(a);}
  if(a.getAttribute('href')!==doc.url)a.href=doc.url;
  if(a.title!==doc.evidence)a.title=doc.evidence;
  a.dataset.documentAudit=doc.pending?'pending':'confirmed';
 });
}
function r249CompareInit(){
 const overlay=$('comparOverlay'),table=$('comparTable');
 if(!overlay||!table||r249CompareObserver)return;
 let queued=false;
 const sync=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(mq.matches&&overlay.classList.contains('open'))mc246LoadDocs();r249CompareDocs();});};
 r249CompareObserver=new MutationObserver(sync);
 r249CompareObserver.observe(overlay,{attributes:true,attributeFilter:['class']});
 r249CompareObserver.observe(table,{childList:true,subtree:true});
 mq.addEventListener('change',sync);sync();
}

function init(){
 r248Init();r249CompareInit();
 window.addEventListener('mobile-auto-r135',schedule);
 window.addEventListener('mobile-exclusions-v9328119',()=>{if(mq.matches){window.applyFilter?.();refreshComparatorExclusions();schedule();}});
 syncComparatorExclusions();
 routeObserver=new MutationObserver(records=>{if(records.every(r=>r.attributeName==='data-mf860-keyboard'||(r.attributeName==='data-radar-preset'&&r.oldValue!=='classic'&&root.dataset.radarPreset!=='classic')))return;enable();syncCompareCount();syncSearchJump();syncComparatorExclusions();});routeObserver.observe(root,{attributes:true,attributeOldValue:true,attributeFilter:['data-v875-view','data-mobile-foundation-v932860','data-mf860-keyboard','data-radar-preset']});
 const count=$('comparNavCountV723');if(count){countObserver=new MutationObserver(syncCompareCount);countObserver.observe(count,{subtree:true,childList:true,characterData:true});}
 window.addEventListener('scroll',syncSearchJump,{passive:true,capture:true});window.visualViewport?.addEventListener('scroll',syncSearchJump,{passive:true});window.visualViewport?.addEventListener('resize',syncSearchJump,{passive:true});
 mq.addEventListener('change',()=>{enable();if(r373Mode!=='all')window.applyFilter?.();mc121RestoreDesktop();mc122RestoreSort();syncComparatorExclusions();if(exclusionState.mono||exclusionState.fmp){window.applyFilter?.();if(root.dataset.v875View==='comparador'&&typeof comparWorkspaceRenderV723==='function')comparWorkspaceRenderV723({preserveScroll:true});}});
 document.addEventListener('click',e=>{if(mq.matches&&e.target.closest?.('#clearFiltersTop,#clearAllV903')&&r373Mode!=='all')r373Set('all',false);if(e.target.closest?.('#clearFiltersTop,#clearAllV903')){const had=exclusionState.mono||exclusionState.fmp;resetExclusions();if(had&&mq.matches)setTimeout(()=>{window.applyFilter?.();schedule();},0);}},true);
 document.addEventListener('click',captureDetailIntent,true);
 // Search already has one native 280ms debounce; focus/input need not reprocess all visible cards.
 document.addEventListener('input',e=>{if(!active())return;if(e.target.id==='searchInput'){r345SyncSearchClear();return;}if(shell?.contains(e.target))schedule();});
 document.addEventListener('change',e=>{if(active()&&e.target.id!=='searchInput')schedule();});
 document.addEventListener('click',e=>{if(active()&&e.target.id!=='searchInput')schedule();});
 document.addEventListener('elton:fund-cards-rendered',enable);
 window.addEventListener('pageshow',()=>{enable();syncCompareCount();if(active()){mc122InitSort();mc122ScheduleSticky();}});
 let r345Width=window.innerWidth;window.addEventListener('resize',()=>{const width=window.innerWidth;if(width!==r345Width){r345Width=width;if(active())schedule();}},{passive:true});
 window.addEventListener('load',enable,{once:true});
 enable();root.setAttribute('data-r332-catalog-init','');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
