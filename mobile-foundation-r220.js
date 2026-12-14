/* R198 — painel técnico com acionamento explícito; acesso também por cinco toques. Somente mobile. */
(function(){
'use strict';
const mq=window.matchMedia('(max-width:820px)');
const root=document.documentElement;
let nav,header,observer,sourceObserver,queued=false,aboutDialog=null,aboutRequest=null;

/* R199: preferences stored locally; no data or financial calculation changes. */
const appearanceKey='radar-mobile-appearance-v1',catalogViewKey='catalogo-caixa-mobile-view-v1';
const palettes=['radar','gold','emerald','violet'],densities=['compact','balanced','wide'];
let appearance={accent:'radar',density:'balanced'},appearanceDialog=null;
try{const p=JSON.parse(localStorage.getItem(appearanceKey)||'null');if(p){if(palettes.includes(p.accent))appearance.accent=p.accent;if(densities.includes(p.density))appearance.density=p.density;}}catch(e){}
function applyAppearance(){
 if(!mq.matches)return;
 root.dataset.radarAccent=appearance.accent;root.dataset.radarDensity=appearance.density;
}
function saveAppearance(){try{localStorage.setItem(appearanceKey,JSON.stringify(appearance));}catch(e){}applyAppearance();}
function catalogPreference(){try{return localStorage.getItem(catalogViewKey)==='lista'?'lista':'cards';}catch(e){return 'cards';}}
function setCatalogPreference(v){
 if(!['lista','cards'].includes(v))return;
 try{localStorage.setItem(catalogViewKey,v);}catch(e){}
 const b=document.querySelector('#mc120View button[data-mode="'+v+'"]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
}
function openAppearance(){
 if(!mq.matches||appearanceDialog?.open)return;
 const d=document.createElement('dialog');d.id='radarAppearanceR199';d.setAttribute('aria-labelledby','radarAppearanceTitle');d.setAttribute('aria-modal','true');
 d.innerHTML='<header><h2 id="radarAppearanceTitle">Preferências de aparência</h2><button type="button" data-close aria-label="Fechar preferências">×</button></header><p>Personalize o visual neste aparelho.</p><label>Cor de destaque<select data-pref="accent"><option value="radar">Azul Radar</option><option value="gold">Dourado</option><option value="emerald">Esmeralda</option><option value="violet">Violeta</option></select></label><label>Densidade<select data-pref="density"><option value="compact">Compacta</option><option value="balanced">Equilibrada</option><option value="wide">Ampla</option></select></label><label>Visualização do catálogo<select data-pref="catalog"><option value="lista">Lista</option><option value="cards">Cards</option></select></label><div class="radar-appearance-preview"><span>Prévia de destaque</span><strong>+1,25%</strong><button type="button" data-preview disabled>Comparar fundos</button></div><button type="button" data-reset>Restaurar padrão Radar</button><small>As cores de rentabilidade, risco e alertas não são personalizadas.</small>';
 document.body.append(d);appearanceDialog=d;
 const q=k=>d.querySelector('[data-pref="'+k+'"]');
 function syncPrefs(){q('accent').value=appearance.accent;q('density').value=appearance.density;q('catalog').value=catalogPreference();}
 syncPrefs();
 for(const k of ['accent','density'])q(k).addEventListener('change',()=>{appearance[k]=q(k).value;saveAppearance();});
 q('catalog').addEventListener('change',()=>setCatalogPreference(q('catalog').value));
 d.querySelector('[data-reset]').addEventListener('click',()=>{appearance={accent:'radar',density:'balanced'};saveAppearance();setCatalogPreference('cards');syncPrefs();});
 d.querySelector('[data-close]').addEventListener('click',()=>d.close());
 d.addEventListener('close',()=>{d.remove();if(appearanceDialog===d)appearanceDialog=null;});
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
 if(typeof d.showModal==='function')d.showModal();else{d.remove();appearanceDialog=null;}
}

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
 if(appearanceDialog){appearanceDialog.close();appearanceDialog.remove();appearanceDialog=null;}
 delete root.dataset.radarAccent;delete root.dataset.radarDensity;
 aboutRequest?.abort();aboutRequest=null;
 if(aboutDialog){aboutDialog.close();aboutDialog.remove();aboutDialog=null;}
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
 header.innerHTML='<div class="mf860-brand"><span class="mf860-logo" aria-hidden="true"><img src="./pwa/hub-e-r213.svg" width="32" height="32" alt=""></span><span class="mf138-brand-copy"><span class="mf860-title">Radar <span class="hub-e-word">Fundos</span></span><span class="mf134-independent">Inteligência financeira independente</span></span></div><a class="mf138-info" href="#sobre-app" aria-label="Sobre o aplicativo" title="Sobre o aplicativo" aria-haspopup="dialog">'+icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>')+'</a><div class="mf860-status"><div class="mf138-data"><i class="mf860-dot" aria-hidden="true"></i><span class="mf860-ref">CVM · <strong data-mf860-date>—</strong></span><span class="mf138-separator" aria-hidden="true">·</span><span class="mf860-state" title="Cotas em conferência">Em conferência</span></div><div class="mf139-ranking"><i class="mf860-dot" aria-hidden="true"></i><span>CVM · Em conferência</span></div><details class="mf139-market-dates"><summary>Datas dos indicadores</summary><p>Cada indicador tem sua própria data de referência.</p></details></div>';
 header.querySelector('.mf138-info').addEventListener('click',e=>{e.preventDefault();openAboutR182();});
 const settings=document.createElement('button');settings.type='button';settings.className='radar-settings-r199';settings.setAttribute('aria-label','Preferências de aparência');settings.setAttribute('aria-haspopup','dialog');settings.innerHTML=icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>');settings.addEventListener('click',openAppearance);header.insertBefore(settings,header.querySelector('.mf138-info'));
 stage.prepend(header);document.body.appendChild(nav);
 root.setAttribute('data-mobile-foundation-v932860','');applyAppearance();
 observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['data-v875-view']});
 sourceObserver=new MutationObserver(schedule);
 ['v93283HomeDate','cvmBaseDateV929'].forEach(id=>{const n=document.getElementById(id);if(n)sourceObserver.observe(n,{childList:true,subtree:true,characterData:true});});
 sync();
}


// R182 — Central de informações mobile. A revisão é diagnóstica, não a versão pública.
function readReleaseR182(doc){
 const m=doc.querySelector('meta[name="radar-app-release"]');
 if(!m)return null;
 const version=m.getAttribute('content'),revision=m.getAttribute('data-revision'),date=m.getAttribute('data-date');
 if(!/^\d+\.\d+\.\d+$/.test(version||'')||!/^R\d+$/.test(revision||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
 return {version,revision,date};
}
function openAboutR182(){
 if(!mq.matches)return;
 if(aboutDialog?.open)return;
 if(!aboutDialog){
  const d=document.createElement('dialog');d.id='radarAboutR182';d.setAttribute('aria-labelledby','radarAboutTitleR182');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="ra182-head"><h2 id="radarAboutTitleR182">Sobre o aplicativo</h2><button type="button" class="ra182-close" aria-label="Fechar informações">×</button></div><div class="ra182-brand"><img src="./pwa/hub-e-r213.svg" alt="" width="48" height="48"><div><strong>Radar <span class="hub-e-word">Fundos</span></strong><small>Inteligência financeira independente</small></div></div><div class="ra182-release"><div><span>Versão</span><button type="button" class="ra182-version" aria-controls="radarTechnicalValuesR198">—</button></div><div><span>Publicação</span><strong class="ra182-date">—</strong></div></div><section class="ra182-check" aria-label="Atualizações do aplicativo"><p class="ra182-state" role="status" aria-live="polite">Verifique se há uma versão mais recente.</p><button type="button" class="ra182-check-btn">Verificar atualizações</button><button type="button" class="ra182-update" hidden>Atualizar aplicativo</button></section><a class="ra182-sources" href="#sobre-fontes">Fontes e metodologia <span aria-hidden="true">›</span></a><section class="ra196-technical" id="radarTechnicalR198"><button type="button" class="ra198-technical-toggle" aria-expanded="false" aria-controls="radarTechnicalValuesR198">Informações técnicas</button><div class="ra196-tech-values" id="radarTechnicalValuesR198" hidden><div class="ra182-tech"><span>Revisão instalada</span><strong>—</strong></div><div class="ra182-tech-server"><span>Revisão publicada</span><strong>—</strong></div></div></section><p class="ra182-disclaimer">Ferramenta independente de caráter informativo, sem vínculo institucional com a CAIXA ou a CAIXA Asset. Não constitui recomendação, oferta ou garantia de rentabilidade.</p><p class="ra196-credit">Idealização e desenvolvimento · Elton Cardoso</p>';
  document.body.append(d);aboutDialog=d;
  const q=selector=>d.querySelector(selector);
  const loaded=readReleaseR182(document);
  const diag=document.createElement('div');diag.className='ra182-tech';diag.innerHTML='<span>Último gesto</span><strong id="radarSwipeDiagnosticR220" style="text-align:right;max-width:60%;overflow-wrap:anywhere"></strong>';q('.ra196-tech-values').append(diag);diag.querySelector('strong').textContent=swipeStatus;
  q('.ra182-version').textContent=loaded?.version||'Não identificada';
  q('.ra182-date').textContent=loaded?loaded.date.split('-').reverse().join('/'):'—';
  q('.ra182-tech strong').textContent=loaded?.revision||'—';
  let taps=0,lastTap=0;
  const technical=q('.ra198-technical-toggle'),techValues=q('.ra196-tech-values');
  function setTechnical(open){
   technical.setAttribute('aria-expanded',String(open));techValues.hidden=!open;taps=0;lastTap=0;
  }
  technical.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setTechnical(technical.getAttribute('aria-expanded')!=='true');});
  q('.ra182-version').addEventListener('click',()=>{
   const now=Date.now();taps=now-lastTap>1800?1:taps+1;lastTap=now;
   if(taps>=5){setTechnical(true);}
  });
  q('.ra182-close').addEventListener('click',()=>d.close());
  q('.ra182-sources').addEventListener('click',e=>{e.preventDefault();d.close();if(typeof window.__openSourcesV932826==='function')window.__openSourcesV932826();else location.hash='fontes';});
  d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
  d.addEventListener('close',()=>{aboutRequest?.abort();aboutRequest=null;setTechnical(false);});
  async function check(){
   if(aboutRequest)return;
   const btn=q('.ra182-check-btn'),state=q('.ra182-state'),update=q('.ra182-update');
   const controller=new AbortController();aboutRequest=controller;const timer=setTimeout(()=>controller.abort(),12000);
   btn.disabled=true;update.hidden=true;state.dataset.status='checking';state.textContent='Verificando a versão publicada…';
   q('.ra182-tech-server strong').textContent='—';
   try{
    const url=new URL('index.html',location.href);url.search='';url.hash='';url.searchParams.set('_verificar',String(Date.now()));
    const response=await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'same-origin'});
    if(!response.ok)throw Error('http');
    const html=await response.text();
    const remote=readReleaseR182(new DOMParser().parseFromString(html,'text/html'));
    if(aboutRequest!==controller||!d.open)return;
    if(!remote||!loaded)throw Error('release');
    q('.ra182-tech-server strong').textContent=remote.revision;
    if(remote.revision===loaded.revision&&remote.version===loaded.version&&remote.date===loaded.date){state.dataset.status='current';state.textContent='Aplicativo atualizado';}
    else if(Number(remote.revision.slice(1))>Number(loaded.revision.slice(1))){state.dataset.status='available';state.textContent='Nova atualização disponível.';update.hidden=false;}
    else{state.dataset.status='unknown';state.textContent='Não foi possível confirmar a versão mais recente. Tente novamente.';}
   }catch(e){if(aboutRequest===controller&&d.open){state.dataset.status='unknown';state.textContent='Não foi possível verificar a atualização. Tente novamente.';}}
   finally{clearTimeout(timer);if(aboutRequest===controller){aboutRequest=null;btn.disabled=false;}}
  }
  q('.ra182-check-btn').addEventListener('click',check);
  d.addEventListener('ra196-open',check);
  q('.ra182-update').addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.delete('v');u.searchParams.set('_atualizacao',String(Date.now()));location.replace(u.href);});
  d.addEventListener('close',()=>{q('.ra182-check-btn').disabled=false;q('.ra182-tech-server strong').textContent='—';q('.ra182-state').dataset.status='';q('.ra182-state').textContent='Verifique se há uma versão mais recente.';q('.ra182-update').hidden=true;});
 }
 const gestureInfo=document.getElementById('radarSwipeDiagnosticR220');if(gestureInfo)gestureInfo.textContent=swipeStatus;
 if(typeof aboutDialog.showModal==='function'){aboutDialog.showModal();aboutDialog.dispatchEvent(new Event('ra196-open'));}else if(typeof window.__openSourcesV932826==='function')window.__openSourcesV932826();
}

/* R220 — gesto mobile, diagnóstico local e roteador compartilhado. */
const swipeOrder=['catalogo','comparador','rankings','mercado'];
let gesture=null,swipeClickGuard=0,swipeAnimations=[];
let swipeStatus='Nenhum gesto registrado';
function swipeReport(message){
 swipeStatus=message;
 const el=document.getElementById('radarSwipeDiagnosticR220');
 if(el)el.textContent=message;
}
const swipeExcluded='input,select,textarea,label,summary,canvas,[contenteditable],[role="slider"],[role="switch"],[role="checkbox"],[role="combobox"],[role="listbox"],dialog,[role="dialog"],[draggable="true"],#mf860Nav,#mf860Header,[data-no-swipe],[class*="carousel" i]';
function swipeBlockReason(target,stage){
 if(!(target instanceof Element))return 'Alvo não identificado';
 if(target.closest(swipeExcluded))return 'Área de controle protegida';
 if(document.querySelector('dialog[open]'))return 'Janela aberta';
 // Overlays antigos podem manter classes de estado mesmo quando ocultos.
 for(const modal of document.querySelectorAll('.modal-overlay.open,.modal-overlay.active,.compar-overlay.open,.fspot-overlay.open,.compar-picker-overlay-v721.open')){
  const style=getComputedStyle(modal),r=modal.getBoundingClientRect();
  if(!modal.hidden&&!modal.inert&&modal.getAttribute('aria-hidden')!=='true'&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)>0&&r.width>0&&r.height>0)return 'Janela de detalhes aberta';
 }
 if(!stage.contains(target)&&!target.contains(stage)&&!target.closest('#topo'))return 'Fora do conteúdo';
 for(let el=target;el&&el!==stage&&el!==document.body;el=el.parentElement){
  if(el.matches('canvas,svg')&&!el.closest('button,a,svg[aria-hidden="true"]'))return 'Área de gráfico';
  const style=getComputedStyle(el);
  if(/^(auto|scroll|overlay)$/.test(style.overflowX)&&el.scrollWidth>el.clientWidth+16)return 'Rolagem horizontal interna';
  if(style.touchAction==='none'||(/\bpan-x\b/.test(style.touchAction)&&!/\bpan-y\b/.test(style.touchAction)))return 'Área com gesto próprio';
 }
 return '';
}
function swipeDestination(g,end,now,scrollY){
 const dx=end.clientX-g.x,dy=end.clientY-g.y;
 if(now-g.time>2000||Math.abs(dx)<Math.max(44,g.width*.12)||Math.abs(dx)<Math.abs(dy)*1.3||Math.abs(scrollY-g.scrollY)>15)return null;
 return swipeOrder[swipeOrder.indexOf(g.page)+(dx<0?1:-1)]||null;
}
function swipeStart(e){
 gesture=null;swipeClickGuard=0;
 if(!mq.matches||!nav||e.touches.length!==1)return;
 const stage=document.getElementById('v877-stage'),page=root.dataset.v875View,t=e.touches[0],width=window.innerWidth;
 if(!stage||!swipeOrder.includes(page))return swipeReport('Área principal indisponível');
 if(root.hasAttribute('data-mf860-keyboard'))return swipeReport('Teclado aberto');
 if(t.clientX<18||t.clientX>width-18)return swipeReport('Borda reservada ao Android');
 const reason=swipeBlockReason(e.target,stage);if(reason){if(!e.target.closest('#mf860Header,#mf860Nav,dialog'))swipeReport(reason);return;}
 gesture={id:t.identifier,x:t.clientX,y:t.clientY,time:performance.now(),page,width,scrollY:window.scrollY,axis:null};
 swipeReport('Toque recebido · '+page);
}
function swipeMove(e){
 const g=gesture;if(!g)return;
 if(e.touches.length!==1||root.dataset.v875View!==g.page){gesture=null;return swipeReport('Gesto interrompido');}
 const t=e.touches[0];if(t.identifier!==g.id)return;
 const dx=Math.abs(t.clientX-g.x),dy=Math.abs(t.clientY-g.y);
 if(!g.axis){
  if(dy>=14&&dy>dx*1.05){gesture=null;return swipeReport('Rolagem vertical preservada');}
  if(dx>=10&&dx>dy*1.25){g.axis='x';swipeReport('Movimento lateral detectado');}
 }
 if(g.axis==='x'&&e.cancelable)e.preventDefault();
}
function swipeEnd(e){
 const g=gesture;if(!g)return;gesture=null;
 if(e.touches.length||!mq.matches||root.dataset.v875View!==g.page)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
 const next=swipeDestination(g,t,performance.now(),window.scrollY);
 if(!next){if(g.axis==='x'){if(e.cancelable)e.preventDefault();swipeClickGuard=performance.now()+450;}return swipeReport(g.axis==='x'?'Sem aba nessa direção ou gesto curto':'Toque sem mudança de aba');}
 if(e.cancelable)e.preventDefault();
 swipeClickGuard=performance.now()+450;
 const link=nav.querySelector('[data-v875-go="'+next+'"]');
 if(typeof window.__radarNavigateR220==='function')window.__radarNavigateR220(next);
 else if(link)link.click();
 else return swipeReport('Roteador indisponível');
 schedule();swipeReport(root.dataset.v875View===next?'Navegação concluída · '+next:'Destino não confirmado · '+next);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const dir=t.clientX<g.x?1:-1;
  requestAnimationFrame(()=>{
   if(!mq.matches||root.dataset.v875View!==next)return;
   swipeAnimations.forEach(a=>a.cancel());swipeAnimations=[];
   const stage=document.getElementById('v877-stage');if(!stage)return;
   for(const panel of stage.children){
    if(panel.id==='mf860Header'||panel.id==='radarInstallInviteR214'||panel.hidden||panel.inert||!panel.getClientRects().length||getComputedStyle(panel).visibility==='hidden')continue;
    const animation=panel.animate?.([{translate:(dir*16)+'px 0',opacity:.84},{translate:'0px 0',opacity:1}],{duration:180,easing:'ease-out'});
    if(animation)swipeAnimations.push(animation);
   }
  });
 }
}
function swipeSuppressClick(e){
 if(!mq.matches||!e.isTrusted||e.detail===0||performance.now()>swipeClickGuard)return;
 swipeClickGuard=0;e.preventDefault();e.stopImmediatePropagation();
}

function init(){
 enable();mq.addEventListener('change',enable);
 window.addEventListener('touchstart',swipeStart,{capture:true,passive:true});
 window.addEventListener('touchmove',swipeMove,{capture:true,passive:false});
 window.addEventListener('touchend',swipeEnd,{capture:true,passive:false});
 window.addEventListener('touchcancel',()=>{if(gesture){gesture=null;swipeReport('Toque cancelado pelo sistema');}},{capture:true,passive:true});
 window.addEventListener('click',swipeSuppressClick,true);
 window.visualViewport?.addEventListener('resize',keyboard,{passive:true});
 document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 window.addEventListener('pageshow',enable);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
