/* F03 — acesso desktop isolado ao Focus Histórico. */
(function(){
  'use strict';
  const ID='focusHistoryLinkF03';
  const desktop=matchMedia('(min-width:821px)');
  const coarse=matchMedia('(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)');
  const root=document.documentElement;
  let pending=false, sectionObserver;
  function active(){
    return desktop.matches && !coarse.matches &&
      !root.hasAttribute('data-mobile-foundation-v932860') &&
      (typeof window.__desktopD06Active!=='function'||window.__desktopD06Active()===true);
  }
  function sync(){
    pending=false;
    const current=document.getElementById(ID);
    if(!active()){current?.remove();return;}
    const header=document.querySelector('#sec-focus .focus-header-actions-v932813');
    if(!header)return;
    if(current&&current.parentElement===header)return;
    current?.remove();
    if(!document.getElementById('focusHistoryStyleF03')){
      const style=document.createElement('style');
      style.id='focusHistoryStyleF03';
      style.textContent='@media(min-width:821px){html:not([data-mobile-foundation-v932860]) #sec-focus #focusHistoryLinkF03{display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;text-decoration:none;color:#b9cbe6;background:#151f2f;border:1px solid #30405b;border-radius:7px;padding:7px 10px;font:550 12px/1.2 Inter,system-ui,sans-serif;cursor:pointer}html:not([data-mobile-foundation-v932860]) #sec-focus #focusHistoryLinkF03:hover{border-color:#5b96bd;color:#eef7ff}#focusHistoryLinkF03:focus-visible{outline:2px solid #e5a93c;outline-offset:2px}}@media(max-width:820px),(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px){#focusHistoryLinkF03{display:none!important}}html[data-mobile-foundation-v932860] #focusHistoryLinkF03{display:none!important}';
      document.head.appendChild(style);
    }
    const link=document.createElement('a');
    link.id=ID;link.href=new URL('laboratorio-focus/',document.baseURI).href;
    link.target='_blank';link.rel='noopener';
    link.textContent='Precisão histórica';
    link.title='Comparar projeções do Focus com o IPCA realizado (nova aba)';
    link.setAttribute('aria-label','Precisão histórica do Focus — abrir em nova aba');
    link.addEventListener('click',event=>{event.stopPropagation();if(!active())event.preventDefault();});
    header.appendChild(link);
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(sync);}}
  function init(){
    sync();
    const section=document.getElementById('sec-focus');
    if(section&&window.MutationObserver){
      sectionObserver=new MutationObserver(schedule);
      sectionObserver.observe(section,{subtree:true,childList:true});
    }
    if(window.MutationObserver)new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-d06-desktop','data-mobile-foundation-v932860']});
    for(const mq of [desktop,coarse]){if(mq.addEventListener)mq.addEventListener('change',schedule);else if(mq.addListener)mq.addListener(schedule);}
    window.addEventListener('pageshow',schedule);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
