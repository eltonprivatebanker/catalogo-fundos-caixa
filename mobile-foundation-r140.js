/* V932.8.60 — adaptador mobile. Nenhuma modificação nas rotas ou nos dados. */
(function(){
'use strict';
const mq=window.matchMedia('(max-width:820px)');
const root=document.documentElement;
let nav,header,observer,sourceObserver,queued=false;
const icon=p=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const items=[
 ['inicio','inicio','Início','<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>'],
 ['catalogo','catalogo','Catálogo','<path d="M3 6h7l2 2h9v12H3z"/>'],
 ['comparador','comparador','Comparar','<path d="M12 3v17M5 21h14M4 6h16M6 6l-4 8h8zM18 6l-4 8h8z"/>'],
 ['rankings','rankings','Rankings','<path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 14v5M7 21h10"/>'],
 ['mercado','indicadores','Mercado','<path d="M3 3v18h18M6 15l5-5 4 3 6-7"/>']
];
// V932.8.61: textos compactos apenas no celular; restauração integral ao sair do breakpoint.
const homeOriginal=new Map();
const homeCopy={
 catalogo:['Explorar fundos','Rentabilidade, risco e liquidez'],
 comparador:['Comparar fundos','Compare de 2 a 6 fundos'],
 rankings:['Rankings','Destaques de rentabilidade'],
 mercado:['Indicadores','Juros, inflação e mercado']
};
function compactHome(){
 if(!mq.matches)return;
 document.querySelectorAll('#v875-home .v875-workcard[data-v875-go]').forEach(card=>{
  const copy=homeCopy[card.dataset.v875Go];if(!copy)return;
  [card.querySelector('strong'),card.querySelector('.v93283-card-desc')].forEach((el,i)=>{
   if(!el)return;
   if(!homeOriginal.has(el))homeOriginal.set(el,el.textContent);
   if(el.textContent!==copy[i])el.textContent=copy[i];
  });
 });
}
function restoreHome(){
 for(const [el,value] of homeOriginal)el.textContent=value;
 homeOriginal.clear();
}
function sync(){
 queued=false;if(!mq.matches||!nav||!header)return;
 compactHome();
 const active=root.dataset.v875View||'inicio';
 nav.querySelectorAll('[data-v875-go]').forEach(a=>{
   if(a.dataset.v875Go===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 const source=document.getElementById('v93283HomeDate')||document.getElementById('cvmBaseDateV929');
 const date=source?.textContent.trim()||'—';
 const out=header.querySelector('[data-mf860-date]');
 if(out.textContent!==date)out.textContent=date;
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function keyboard(){
 if(!mq.matches||!nav)return;
 const focus=document.activeElement;
 const typing=!!focus?.matches('input:not([type=button]):not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]');
 const reduced=window.visualViewport&&window.innerHeight-window.visualViewport.height>140;
 root.toggleAttribute('data-mf860-keyboard',!!(typing&&reduced));
}
function disable(){
 restoreHome();
 observer?.disconnect();sourceObserver?.disconnect();observer=sourceObserver=null;
 nav?.remove();header?.remove();nav=header=null;
 root.removeAttribute('data-mobile-foundation-v932860');root.removeAttribute('data-mf860-keyboard');
}
function enable(){
 if(!mq.matches){disable();return;}
 if(nav){sync();return;}
 const stage=document.getElementById('v877-stage');
 if(!stage||!document.body)return;
 nav=document.createElement('nav');nav.id='mf860Nav';nav.setAttribute('aria-label','Navegação principal no celular');
 nav.innerHTML=items.map(([page,hash,label,paths])=>'<a href="#'+hash+'" data-v875-go="'+page+'">'+icon(paths)+'<span>'+label+'</span></a>').join('');
 header=document.createElement('div');header.id='mf860Header';
 header.classList.add('mf138-header','mf139-header');
 header.innerHTML='<div class="mf860-brand"><span class="mf860-logo" aria-hidden="true"><img src="./pwa/radar-fundos-r168.svg" width="32" height="32" alt=""></span><span class="mf138-brand-copy"><span class="mf860-title">Radar Fundos</span><span class="mf134-independent">Inteligência financeira independente</span></span></div><a class="mf138-info" href="#fontes" aria-label="Sobre a ferramenta independente, fontes e metodologia" title="Ferramenta independente, sem vínculo institucional">'+icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>')+'</a><div class="mf860-status"><div class="mf138-data"><i class="mf860-dot" aria-hidden="true"></i><span class="mf860-ref">CVM · <strong data-mf860-date>—</strong></span><span class="mf138-separator" aria-hidden="true">·</span><span class="mf860-state" title="Cotas em conferência">Em conferência</span></div><div class="mf139-ranking"><i class="mf860-dot" aria-hidden="true"></i><span>CVM · Em conferência</span></div><details class="mf139-market-dates"><summary>Datas dos indicadores</summary><p>Cada indicador tem sua própria data de referência.</p></details></div>';
 stage.prepend(header);document.body.appendChild(nav);
 root.setAttribute('data-mobile-foundation-v932860','');
 observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 sourceObserver=new MutationObserver(schedule);
 ['v93283HomeDate','cvmBaseDateV929'].forEach(id=>{const n=document.getElementById(id);if(n)sourceObserver.observe(n,{childList:true,subtree:true,characterData:true});});
 sync();
}

/* R140: navegação por gesto apenas em superfícies não interativas. */
const swipeOrder=['catalogo','comparador','rankings','mercado'];
let gesture=null;
const swipeExcluded='a,button,input,select,textarea,label,summary,details,table,canvas,svg,[contenteditable],[role="button"],[role="slider"],[role="dialog"],[aria-modal="true"],[draggable="true"],#mf860Nav,#mf860Header,[data-no-swipe],[class*="chart" i],[class*="grafico" i],[class*="graph" i],[class*="carousel" i],[class*="scroll" i],[class*="popover" i],[class*="modal" i],[class*="overlay" i]';
function swipeBlocked(target,stage){
 if(!(target instanceof Element)||!stage.contains(target)||target.closest(swipeExcluded))return true;
 if(document.querySelector('.modal-overlay.open,.modal-overlay.active,.compar-overlay.open,.fspot-overlay.open,[role="dialog"][open],dialog[open]'))return true;
 if(window.getSelection()?.toString())return true;
 for(let el=target;el&&el!==stage;el=el.parentElement){
   const style=getComputedStyle(el);
   if((style.overflowX==='auto'||style.overflowX==='scroll')&&el.scrollWidth>el.clientWidth+3)return true;
   if(style.touchAction==='none'||style.touchAction==='pan-x')return true;
 }
 return false;
}
function swipeDestination(order, g, end, now, scrollY, scrollX){
 const dx=end.clientX-g.x,dy=end.clientY-g.y,ax=Math.abs(dx),ay=Math.abs(dy);
 if(now-g.time>900||ax<72||ax<ay*1.8||Math.abs(scrollY-g.scrollY)>8||Math.abs(scrollX-g.scrollX)>8)return null;
 const i=order.indexOf(g.page);
 return i<0?null:order[i+(dx<0?1:-1)]||null;
}
function swipeStart(e){
 gesture=null;
 if(!mq.matches||!nav||e.touches.length!==1||root.hasAttribute('data-mf860-keyboard'))return;
 const page=root.dataset.v875View,stage=document.getElementById('v877-stage'),t=e.touches[0];
 if(!stage||!swipeOrder.includes(page)||t.clientX<30||t.clientX>window.innerWidth-30||swipeBlocked(e.target,stage))return;
 gesture={id:t.identifier,x:t.clientX,y:t.clientY,time:performance.now(),page,scrollX:window.scrollX,scrollY:window.scrollY};
}
function swipeMove(e){
 if(!gesture)return;
 if(e.touches.length!==1){gesture=null;return;}
 const t=e.touches[0];
 if(t.identifier!==gesture.id){gesture=null;return;}
 const dx=Math.abs(t.clientX-gesture.x),dy=Math.abs(t.clientY-gesture.y);
 if(dy>18&&dy>dx*.85)gesture=null;
}
function swipeEnd(e){
 const g=gesture;gesture=null;
 if(!g||!mq.matches||!nav||root.dataset.v875View!==g.page||e.touches.length)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);
 if(!t||window.getSelection()?.toString())return;
 const next=swipeDestination(swipeOrder,g,t,performance.now(),window.scrollY,window.scrollX);
 if(!next)return;
 const link=nav.querySelector('[data-v875-go="'+next+'"]');
 if(!link)return;
 if(e.cancelable)e.preventDefault();
 link.click();
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const panel=document.getElementById(({catalogo:'sec-fundos',comparador:'comparWorkspaceV723',rankings:'rankingsSection',mercado:'v875-market-menu'})[next]);
  panel?.animate?.([{opacity:.78},{opacity:1}],{duration:140,easing:'ease-out'});
 }
}

function init(){
 enable();mq.addEventListener('change',enable);
 document.addEventListener('touchstart',swipeStart,{passive:true,capture:true});
 document.addEventListener('touchmove',swipeMove,{passive:true,capture:true});
 document.addEventListener('touchend',swipeEnd,{passive:false,capture:true});
 document.addEventListener('touchcancel',()=>{gesture=null;},{passive:true,capture:true});
 window.visualViewport?.addEventListener('resize',keyboard,{passive:true});
 document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 window.addEventListener('pageshow',enable);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
