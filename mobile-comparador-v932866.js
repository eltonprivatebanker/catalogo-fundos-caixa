/* V932.8.66 — refinamento mobile do Comparador, sem alterar o motor de comparação. */
(function(){
'use strict';
const root=document.documentElement,mq=matchMedia('(max-width:820px)'),$=id=>document.getElementById(id);
let queued=false,activeBefore=false,originalNext=null,originalParent=null,cta=null,notice=null,insightsOpen=false,overlayWasOpen=false,observed=false;
function active(){return mq.matches&&root.dataset.v875View==='comparador';}
function text(el,value){if(el&&el.textContent!==value)el.textContent=value;}
function selectionCount(){
 try{return typeof comparSet!=='undefined'?comparSet.size:parseInt($('comparWorkspaceAsideCountV758')?.textContent,10)||0;}catch(e){return 0;}
}
function setupWorkspace(){
 const workspace=$('comparWorkspaceV723'),strip=$('comparWorkspaceSelectionStripV765'),list=$('comparWorkspaceListV723');
 if(!workspace||!strip||!list)return;
 if(!active()){
  if(cta&&originalParent&&cta.parentNode===originalParent&&cta!==originalNext){
   originalParent.insertBefore(cta,originalNext?.parentNode===originalParent?originalNext:null);
  }
  cta=originalParent=originalNext=null;notice?.remove();notice=null;
  workspace.removeAttribute('data-mc866-active');workspace.removeAttribute('data-mc866-count');
  activeBefore=false;return;
 }
 workspace.setAttribute('data-mc866-active','');
 if(!activeBefore){
  activeBefore=true;
  // A rota já exibe o workspace; inicializa apenas sua seleção/filtros nativos.
  if(typeof comparWorkspacePopulateCategoriesV723==='function'&&$('comparWorkspaceCategoryV723')?.options.length<=1)comparWorkspacePopulateCategoriesV723();
  if(typeof comparWorkspaceRenderV723==='function')comparWorkspaceRenderV723({preserveScroll:true});
 }
 const native=$('comparWorkspacePrimaryActionV767');
 if(native&&!cta){cta=native;originalParent=native.parentNode;originalNext=native.nextSibling;strip.after(native);}
 const n=selectionCount();
 if(workspace.getAttribute('data-mc866-count')!==String(n))workspace.setAttribute('data-mc866-count',String(n));
 if(!notice){
  notice=document.createElement('p');notice.id='mc866SelectionHelp';notice.setAttribute('aria-live','polite');
  strip.querySelector('.compar-workspace-selection-summary-v765')?.append(notice);
 }
 text(notice,n===0?'Escolha de 2 a 6 fundos.':n===1?'Selecione mais 1 fundo.':n===6?'Limite de 6 fundos atingido.':'Seleção pronta para comparar.');
}
function setupOverlay(){
 const overlay=$('comparOverlay'),insights=$('comparInsightsV728');
 if(!overlay||!insights)return;
 const open=overlay.classList.contains('open');
 if(!mq.matches||!open){
  insights.querySelector('#mc866InsightsToggle')?.remove();
  const generated=insights.querySelector('[data-mc866-generated-id]');if(generated){generated.removeAttribute('id');generated.removeAttribute('data-mc866-generated-id');}
  insights.removeAttribute('data-mc866-ready');insights.removeAttribute('data-mc866-expanded');
  overlay.querySelector('#mc866ScrollHint')?.remove();overlay.removeAttribute('data-mc866-mobile');
  overlayWasOpen=false;insightsOpen=false;return;
 }
 if(!overlayWasOpen){overlayWasOpen=true;insightsOpen=false;}
 overlay.setAttribute('data-mc866-mobile','');
 const top=insights.querySelector('.comp-ux-insights-top'),grid=insights.querySelector('.comp-ux-grid');
 if(top&&grid){
  let toggle=top.querySelector('#mc866InsightsToggle');
  if(!toggle){
   toggle=document.createElement('button');toggle.id='mc866InsightsToggle';toggle.type='button';
   toggle.textContent='Destaques do comparativo';toggle.setAttribute('aria-expanded',String(insightsOpen));
   toggle.addEventListener('click',()=>{insightsOpen=!insightsOpen;sync();});
   top.prepend(toggle);
  }
  if(!grid.id){grid.id='mc866InsightsGrid';grid.setAttribute('data-mc866-generated-id','');}
  toggle.setAttribute('aria-controls',grid.id);
  toggle.setAttribute('aria-expanded',String(insightsOpen));
  insights.setAttribute('data-mc866-ready','');insights.toggleAttribute('data-mc866-expanded',insightsOpen);
 }
 const scroller=overlay.querySelector('.compar-scroll');
 if(scroller&&!overlay.querySelector('#mc866ScrollHint')){
  const hint=document.createElement('p');hint.id='mc866ScrollHint';hint.textContent='Deslize a tabela para os lados para ver todos os fundos.';
  scroller.before(hint);
 }
}
function sync(){queued=false;setupWorkspace();setupOverlay();}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function init(){
 if(observed)return;observed=true;
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 const workspace=$('comparWorkspaceV723'),overlay=$('comparOverlay'),insights=$('comparInsightsV728');
 const count=$('comparWorkspaceAsideCountV758');
 if(count)new MutationObserver(schedule).observe(count,{childList:true,subtree:true,characterData:true});
 if(overlay)new MutationObserver(schedule).observe(overlay,{attributes:true,attributeFilter:['class']});
 if(insights)new MutationObserver(schedule).observe(insights,{childList:true,subtree:true});
 if(workspace)new MutationObserver(schedule).observe(workspace,{childList:true,subtree:true});
 mq.addEventListener('change',schedule);window.addEventListener('pageshow',schedule);
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
