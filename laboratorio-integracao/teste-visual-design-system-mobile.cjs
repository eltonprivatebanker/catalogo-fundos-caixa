'use strict';
// Real browser computed-style regression of catalog cards under legacy CSS,
// without the idle light-theme conversion. No network/data or manual theme selection.
const {chromium}=require('playwright'),fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const foundation=fs.readFileSync('mobile-foundation-r306.js','utf8'),index=fs.readFileSync('index.html','utf8');
const core=foundation.slice(foundation.indexOf('const appearanceKey='),foundation.indexOf('// R306 — theme'));
let roleCss='';vm.runInNewContext(foundation.slice(foundation.indexOf('function installSemanticStyles(){'),foundation.indexOf('let semanticChartRegistered='))+';installSemanticStyles()',{
 document:{head:{prepend:s=>roleCss=s.textContent},getElementById:()=>null,createElement:()=>({})}
});
const presets=[
 ['original',{base:'original',surface:'original',accent:'radar'}],
 ['modern',{base:'sapphire',surface:'sapphire',accent:'sapphire'}],
 ['private',{base:'private',surface:'private',accent:'privateGold'}],
 ['caixa',{base:'caixa',surface:'caixa',accent:'caixaBlue'}],
 ['classic',{base:'classic',surface:'classic',accent:'classicBlue'}],
 ['custom-dark',{base:'petrol',surface:'slate',accent:'copper'}],
 ['custom-light',{base:'classic',surface:'classic',accent:'emerald'}]
];
function tokens(pref){const props={},root={dataset:{},style:{setProperty:(k,v)=>props[k]=v,removeProperty:k=>delete props[k]}};vm.runInNewContext(core+';applyAppearance(true)',{root,mq:{matches:true},document:{querySelector:()=>null},localStorage:{getItem:()=>JSON.stringify(pref)}});return {props,dataset:root.dataset};}
const originalClass=index.match(/<html class="([^"]+)"/)[1]+' v875-real';
const markup='<main id="v877-stage"><section id="sec-fundos"><div id="mobileFundCards"><article class="fund-card-mobile fund-card-mobile-list fund-card-mobile-v26 fund-card-hierarchy-v444"><div class="fund-card-list-main"><div class="fund-card-list-left"><div class="fund-card-list-tags"><span class="cat-badge cat-MM">MULTIMERCADO</span><span class="perfil-chip pchip-TODOS" data-mc871-risk="moderado">Moderado</span><span class="perfil-chip pchip-TODOS" data-mc871-risk="conservador">Conservador</span><span class="perfil-chip pchip-TODOS" data-mc871-risk="arrojado">Arrojado</span><span class="fund-code-chip">SIART 6446</span></div><div class="fund-card-mobile-name fund-card-list-name">Fundo de teste</div></div></div><div class="fund-card-performance-v68" data-r313-shared-ref="23/12/2026"><div class="fund-card-perf-short-v68"><span class="fund-card-perf-chip-v68"><small>Dia</small><strong data-mc862-sign="pos">+0,09%</strong><span class="radar-ref" data-period="dia">23/12/2026</span></span><span class="fund-card-perf-chip-v68"><small>Mês</small><strong data-mc862-sign="neg">-0,12%</strong></span><span class="fund-card-perf-chip-v68"><small>No ano</small><strong data-mc862-sign="pos">+15,97%</strong></span></div><div class="fund-card-perf-highlight-v68"><span class="fund-card-perf-main-v68"><small>Rentabilidade 12M</small><strong data-mc862-sign="pos">+17,33%</strong></span><span class="fund-card-perf-main-v68 cdi"><small>% CDI 12M</small><strong data-mc862-sign="neutral">123,23%</strong></span></div><div class="r313-performance-reference">Rentabilidades · 23/12/2026</div></div></article></div></section></main>';
const cssFiles=['style-v767.css','mobile-foundation-v932860.css','mobile-catalog-v932862.css'].map(p=>fs.readFileSync(p,'utf8'));
const inline=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/fund-card-perf|fund-code-chip|fund-card-mobile|mc871-risk/.test(s));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="fund-card-mode">'+markup+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';r.setAttribute('data-radar-native','');},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...inline])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const t=tokens(pref);
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;for(const k of ['radarCustomTheme','radarPreset','radarColorMode','radarAccent','radarDensity'])delete r.dataset[k];Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),parse=c=>c.match(/[\d.]+/g).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
     const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     const tests=[
      ['positive','.fund-card-perf-highlight-v68 [data-mc862-sign=pos]','--radar-positive'],
      ['CDI','.fund-card-perf-highlight-v68 [data-mc862-sign=neutral]','--radar-text'],
      ['label','.fund-card-perf-highlight-v68 small','--radar-muted'],
      ['short label','.fund-card-perf-chip-v68 small','--radar-muted'],
      ['negative','.fund-card-perf-chip-v68 [data-mc862-sign=neg]','--radar-negative'],
      ['SIART','.fund-code-chip','--radar-info'],
      ['category','.cat-MM','--radar-warning'],
      ['moderate','[data-mc871-risk=moderado]','--radar-warning'],
      ['conservative','[data-mc871-risk=conservador]','--radar-positive'],
      ['high','[data-mc871-risk=arrojado]','--radar-negative']];
     function background(e){for(let x=e;x;x=x.parentElement){const c=parse(getComputedStyle(x).backgroundColor);if(c.length===3||c[3]===1)return c.slice(0,3);if(c[3]>0)return null;}return null;}
     const reads=tests.map(([label,s,token])=>{const e=q(s),st=getComputedStyle(e),color=parse(st.color),bg=background(e);return {label,color,expected:hex(props[token]),bg,contrast:bg?ratio(color,bg):0,opacity:st.opacity};});
     return {reads,highlight:parse(getComputedStyle(q('.fund-card-perf-highlight-v68')).backgroundColor).slice(0,3),expectedSurface:hex(props['--radar-control']),hiddenRef:getComputedStyle(q('.radar-ref')).display};
    },t);
    assert.deepEqual(state.highlight,state.expectedSurface,name+' '+width+' surface');
    for(const row of state.reads){assert.deepEqual(row.color.slice(0,3),row.expected,name+' '+width+' '+row.label);assert.ok(row.contrast>=4.5,name+' '+width+' '+JSON.stringify(row));assert.equal(row.opacity,'1');}
    assert.equal(state.hiddenRef,'none');console.log(name,width,'min contrast',Math.min(...state.reads.map(r=>r.contrast)).toFixed(3));
   }
   await p.close();
  }
  // Regressão R318: modal reconstruído com as mesmas classes e estados do catálogo.
  const sortMarkup='<dialog id="mc868Dialog" data-mc871-sort open><div class="mc868-panel"><header><h2>Ordenar fundos</h2><button class="mc868-close">×</button></header><div class="mc868-body"><p class="mc868-caption">Critério</p><button class="mc868-option" aria-pressed="false">Padrão</button><button class="mc868-option" aria-pressed="true">12 meses</button><button class="mc868-option" aria-pressed="false">% CDI 12M</button></div><div class="mc870-direction"><p class="mc868-caption">Sentido da ordenação</p><div class="mc868-directions"><button class="mc868-option" aria-pressed="true">Maior para menor</button><button class="mc868-option" aria-pressed="false">Menor para maior</button></div></div><footer class="mc868-footer"><button class="mc868-cancel">Cancelar</button><button class="mc868-primary">Aplicar ordenação</button></footer></div></dialog>';
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+sortMarkup+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mc868Dialog|mc870-direction/.test(s))])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;for(const k of ['radarCustomTheme','radarPreset','radarColorMode','radarAccent','radarDensity'])delete r.dataset[k];Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),parse=c=>c.match(/[\d.]+/g).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const reads=()=>({surface:parse(getComputedStyle(q('#mc868Dialog')).backgroundColor).slice(0,3),direction:getComputedStyle(q('.mc870-direction')).backgroundColor,caption:parse(getComputedStyle(q('.mc870-direction .mc868-caption')).color).slice(0,3),options:[...document.querySelectorAll('.mc868-directions button')].map(e=>({height:e.getBoundingClientRect().height,bg:parse(getComputedStyle(e,'::before').backgroundColor).slice(0,3),inset:getComputedStyle(e,'::before').top,pressed:e.getAttribute('aria-pressed')}))});
     const first=reads();for(const e of document.querySelectorAll('.mc868-directions button'))e.setAttribute('aria-pressed',String(e.getAttribute('aria-pressed')!=='true'));
     return {first,second:reads(),expectedSurface:hex(props['--radar-surface']),expectedCaption:hex(props['--radar-muted']),active:hex(props['--radar-accent-soft']),inactive:hex(props['--radar-control'])};
    },tokens(pref));
    for(const s of [state.first,state.second]){
     assert.deepEqual(s.surface,state.expectedSurface,name+' '+width+' modal surface');
     assert.equal(s.direction,'rgba(0, 0, 0, 0)',name+' '+width+' direction inherits surface');
     assert.deepEqual(s.caption,state.expectedCaption,name+' '+width+' direction label');
     for(const o of s.options){assert.ok(o.height>=44,name+' '+width+' touch target');assert.equal(o.inset,'5px');assert.deepEqual(o.bg,o.pressed==='true'?state.active:state.inactive,name+' '+width+' option face');}
    }console.log('sort dialog',name,width,'PASS');
   }
   await p.close();
  }
  // R319 — same painted face for catalogue/ranking/market controls.
  const controlsMarkup='<main id="v877-stage"><section id="sec-fundos"><div id="fundFilterShell"><div class="fund-primary-toolbar-v217"><div class="fund-search-main"><input id="searchInput" placeholder="Nome, SIART, CNPJ ou benchmark"></div><div id="mc862Toolbar"><button id="mc862Toggle" aria-expanded="false">Filtros<span class="mc167-filter-count">1</span></button><button class="mc868-trigger">12 meses</button></div><div id="radarQuickFiltersR229"><button id="mc119QuickExclusion" aria-pressed="true">Sem monoação/FMP</button><button id="mc135Auto" aria-pressed="false"><span class="mc135-label">Mov. automática</span><span id="mc135AutoCount">13</span></button></div><div id="mc862Status"><span>193 fundos</span><button id="mc862Clear">Limpar</button><div id="mc120View"><button aria-pressed="false">▦</button><button aria-pressed="true">≡</button></div></div></div></div></section><div id="r144Periods"><div class="r144-period-grid"><button aria-pressed="true">Mês</button><button>12M</button></div></div><button id="mm142PickerTrigger">Ouro R$/g</button></main>';
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+controlsMarkup+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mc862Toolbar|mc135Auto|fund-search-main|r144-period-grid/.test(s))])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),parse=c=>c.match(/[\d.]+/g).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const face=s=>{const e=q(s),st=getComputedStyle(e,'::before'),el=getComputedStyle(e);return {height:parseFloat(el.minHeight),top:st.top,radius:st.borderRadius,bg:parse(st.backgroundColor).slice(0,3),border:el.borderTopWidth};};
     return {filter:face('#mc862Toggle'),sort:face('.mc868-trigger'),auto:face('#mc135Auto'),period:face('#r144Periods button'),picker:face('#mm142PickerTrigger'),icon:face('#mc120View button'),expectedPrimary:hex(props['--radar-primary']),expectedNeutral:hex(props['--radar-control']),searchRadius:getComputedStyle(q('.fund-search-main')).borderRadius,switchHeight:parseFloat(getComputedStyle(q('#mc119QuickExclusion')).minHeight)};
    },tokens(pref));
    for(const f of [state.filter,state.sort,state.auto,state.picker]){assert.ok(f.height>=44,name+' '+width+' touch');assert.equal(f.top,'5px');assert.equal(f.radius,'7px');assert.equal(f.border,'0px');}
    assert.deepEqual(state.filter.bg,state.expectedPrimary,name+' active filter');
    assert.deepEqual(state.sort.bg,state.expectedNeutral,name+' neutral sort');
    assert.deepEqual(state.auto.bg,state.expectedNeutral,name+' automatic filter');
    assert.equal(state.period.top,'7px');assert.equal(state.icon.top,'6px');assert.equal(state.searchRadius,'7px');assert.ok(state.switchHeight>=44);
    console.log('geometry',name,width,'PASS');
   }
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
