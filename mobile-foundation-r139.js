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
 header.innerHTML='<div class="mf860-brand"><span class="mf860-logo" aria-hidden="true"><img src="./pwa/fundos-v129.svg" width="32" height="32" alt=""></span><span class="mf138-brand-copy"><span class="mf860-title">Catálogo de Fundos CAIXA</span><span class="mf134-independent">Ferramenta independente</span></span></div><a class="mf138-info" href="#fontes" aria-label="Sobre a ferramenta, fontes e metodologia" title="Sobre a ferramenta">'+icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>')+'</a><div class="mf860-status"><div class="mf138-data"><i class="mf860-dot" aria-hidden="true"></i><span class="mf860-ref">CVM · <strong data-mf860-date>—</strong></span><span class="mf138-separator" aria-hidden="true">·</span><span class="mf860-state" title="Cotas em conferência">Em conferência</span></div><div class="mf139-ranking"><i class="mf860-dot" aria-hidden="true"></i><span>CVM · Em conferência</span></div><details class="mf139-market-dates"><summary>Datas dos indicadores</summary><p>Dados de mercado com datas de referência próprias. A sincronização do painel não significa que todas as fontes foram divulgadas hoje.</p></details></div>';
 stage.prepend(header);document.body.appendChild(nav);
 root.setAttribute('data-mobile-foundation-v932860','');
 observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 sourceObserver=new MutationObserver(schedule);
 ['v93283HomeDate','cvmBaseDateV929'].forEach(id=>{const n=document.getElementById(id);if(n)sourceObserver.observe(n,{childList:true,subtree:true,characterData:true});});
 sync();
}
function init(){
 enable();mq.addEventListener('change',enable);
 window.visualViewport?.addEventListener('resize',keyboard,{passive:true});
 document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 window.addEventListener('pageshow',enable);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
