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
async function verifyR418Real(){
 const {spawn}=require('node:child_process'),os=require('node:os'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'radar-r418-'));fs.symlinkSync(process.cwd(),path.join(dir,'catalogo-fundos-caixa'),'dir');
 const server=spawn('python3',['-m','http.server','8766','--bind','127.0.0.1','--directory',dir],{stdio:'ignore'});
 try{
  let ready=false;for(let i=0;i<30;i++){try{const r=await fetch('http://127.0.0.1:8766/catalogo-fundos-caixa/');if(r.ok){ready=true;await r.body.cancel();break;}}catch(e){}await new Promise(r=>setTimeout(r,250));}
  assert.ok(ready,'Servidor local R418');
  // R418: full production DOM and styles served locally, not a sticky fixture.
  const real=await chromium.launch({...(process.env.RADAR_CHROME_PATH?{executablePath:process.env.RADAR_CHROME_PATH}:{channel:'chrome'}),headless:true});
  try{
   for(const [name,pref] of presets.slice(0,5)){
    const p=await real.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await p.addInitScript(pref=>{localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({...pref,density:'balanced'}));},pref);
    await p.goto('http://127.0.0.1:8766/catalogo-fundos-caixa/#catalogo',{waitUntil:'commit'});
    await p.waitForFunction(()=>window.__radarNavigateR220&&document.getElementById('mf860Nav'),{},{timeout:60000});
    await p.evaluate(()=>window.__radarNavigateR220('mercado'));
    try{await p.waitForFunction(()=>document.documentElement.dataset.v875View==='mercado'&&document.getElementById('mf860Header')&&window.__marketSummaryR417?.('current','usd')?.keys?.length,{},{timeout:60000});}
    catch(e){console.error('R418 route diagnostic',await p.evaluate(()=>({url:location.href,route:document.documentElement.dataset.v875View,market:document.documentElement.dataset.v875Market,header:!!document.getElementById('mf860Header'),model:typeof window.__marketSummaryR417,base:window.__radarPeekMarketR358?.()?.atualizado_em})));throw e;}
    await p.waitForFunction(name=>document.documentElement.dataset.radarPreset===name,name);
    const go=async route=>{
     await p.evaluate(route=>{
      if(['poupanca','curva'].includes(route)&&!['selic','poupanca','curva'].includes(document.documentElement.dataset.v875Market))document.querySelector('#v875-market-menu [data-v875-market="selic"]').click();
      const button=[...document.querySelectorAll('#v875-market-menu [data-v875-market],#v932812RateNav [data-v875-market]')].find(b=>b.dataset.v875Market===route&&b.getClientRects().length);
      if(!button)throw Error('missing route '+route);button.click();
     },route);
     await p.waitForFunction(r=>document.documentElement.dataset.v875Market===r,route);
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    const readContrast=()=>p.evaluate(()=>{
     function rgb(v){return (v.match(/[\d.]+/g)||[]).slice(0,3).map(Number);}
     function lum(c){return c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);}
     function check(e){const s=getComputedStyle(e),c=rgb(s.webkitTextFillColor||s.color);let a=e,bg;while(a){const v=getComputedStyle(a).backgroundColor;if(v!=='rgba(0, 0, 0, 0)'&&v!=='transparent'){bg=rgb(v);break;}a=a.parentElement;}const x=lum(c),y=lum(bg||rgb(getComputedStyle(document.documentElement).getPropertyValue('--radar-bg')));return {text:e.textContent.trim(),color:s.color,ratio:(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};}
     return [...document.querySelectorAll('#poupRulesPanelV741 .sv-branch strong,#poupRulesPanelV741 .sv-branch>span,#poupRulesPanelV741 .sv-badge:not([hidden]),#poupRulesPanelV741 footer a')].map(check);
    });
    for(const route of ['indicadores','comparar','selic','poupanca','curva','dolar','juros','focus']){
     await go(route);
     if(route==='indicadores'){
      await p.waitForSelector('#r144Periods:not([hidden]) .r144-period-note');
      const refs=await p.evaluate(()=>{const current=window.__marketSummaryR417('current','usd'),previous=window.__marketSummaryR417('previous','usd');const h=document.querySelector('#mm111TabHeading h2')||document.querySelector('#monthlyIndicatorsTitleV445'),note=document.querySelector('.r144-period-note'),root=getComputedStyle(document.documentElement);return {current:current?.keys,previous:previous?.keys,heading:getComputedStyle(h).color,note:getComputedStyle(note).color,expectedHeading:root.getPropertyValue('--radar-text'),expectedNote:root.getPropertyValue('--radar-muted')};});
      assert.notDeepEqual(refs.current,refs.previous,name+' duplicate summary competence');
      // Computed colors are resolved rgb; compare with the actual token on a probe.
      const semantic=await p.evaluate(()=>{const el=document.createElement('span');document.body.append(el);const h=document.querySelector('#mm111TabHeading h2')||document.querySelector('#monthlyIndicatorsTitleV445'),n=document.querySelector('.r144-period-note');el.style.color='var(--radar-text)';const heading=getComputedStyle(h).color===getComputedStyle(el).color;el.style.color='var(--radar-muted)';const note=getComputedStyle(n).color===getComputedStyle(el).color;el.remove();return {heading,note};});
      assert.ok(semantic.heading&&semantic.note,name+' summary colors '+JSON.stringify(refs));
     }
     if(route==='poupanca'){
      await p.waitForSelector('#poupRulesToggleV741');
      const immediate=await p.evaluate(()=>{
       const b=document.getElementById('poupRulesToggleV741');if(b.getAttribute('aria-expanded')!=='true')b.click();
       const root=getComputedStyle(document.documentElement);const probe=document.createElement('span');document.body.append(probe);
       const tests=[['.sv-branch:not(.is-current) strong','--radar-text'],['.sv-branch.is-current strong','--radar-info'],['footer a','--radar-info'],['.sv-branch>span','--radar-muted']];
       const results=tests.map(([selector,token])=>{const e=document.querySelector('#poupRulesPanelV741 '+selector);probe.style.color='var('+token+')';return {selector,match:!e||getComputedStyle(e).color===getComputedStyle(probe).color};});probe.remove();return results;
      });
      assert.ok(immediate.every(x=>x.match),name+' first paint '+JSON.stringify(immediate));
      const first=await readContrast();await p.waitForTimeout(300);const later=await readContrast();
      assert.ok(first.length>=6&&first.every(x=>x.ratio>=4.5)&&later.every(x=>x.ratio>=4.5),name+' savings contrast '+JSON.stringify({first,later}));
      console.log('R418 savings open immediately and after paint',name,'PASS',JSON.stringify(first));
     }
     if(route==='focus'){
      await p.waitForSelector('#focus115Panel tbody tr',{timeout:45000});
      await p.waitForSelector('#focus173Dates .r419-focus-base',{timeout:30000});
      // Alter only the rendered input fixture, never the shared engine or its data.
      await p.evaluate(()=>{
       const grid=document.getElementById('focusGrid');
       const card=[...grid.querySelectorAll(':scope > .focus-card-v802')].find(n=>n.querySelector('.fcad-label')?.textContent.trim().endsWith('Selic'));
       const vals=['—','12,75%','11,00%','10,50%'];
       [...card.querySelectorAll('.fcad-val')].forEach((el,i)=>{el.textContent=vals[i]});
      });
      await p.waitForFunction(()=>document.querySelector('#focus115Panel tbody tr:first-child td')?.textContent==='—');
      await p.evaluate(()=>{const e=document.querySelector('#focus115Panel button[data-focus115="Selic"]');if(e.getAttribute('aria-pressed')!=='true')e.click();});
      const focus=await p.evaluate(()=>{
       const q=s=>document.querySelector(s),detail=q('#focus115Detail'),row=q('#focus115Panel tbody tr[data-selected]');
       const years=[...q('#focus115Panel thead tr').children].slice(1).map(e=>e.textContent);
       const axis=[...detail.querySelectorAll('svg text')].filter(e=>/^\d{4}$/.test(e.textContent)).map(e=>({year:e.textContent,x:Number(e.getAttribute('x'))}));
       const colors=[...row.querySelectorAll('td')].map(e=>getComputedStyle(e).color);
       const dataBase=q('#focus173Dates').innerText,method=q('#focus115Panel .f175-methodology');
       method.open=true;
       const source={visible:getComputedStyle(method).display!=='none',link:method.querySelector('.r419-focus-agenda')?.href,generic:getComputedStyle(q('#radarMarketDatesR243')).display};
       method.open=false;
       return {years,axis,colors,variation:detail.querySelector('.f115-meta').textContent,note:detail.querySelector('.r419-focus-omitted')?.textContent,phrase:detail.querySelector('.f115-note').textContent,dataBase,source,summary:q('#focus146Summary .f116-summary-row')?.textContent};
      });
      assert.deepEqual(focus.axis.map(x=>x.year),focus.years.slice(1),name+' Focus axis '+JSON.stringify(focus));
      assert.equal(focus.axis[1].x-focus.axis[0].x,focus.axis[2].x-focus.axis[1].x);
      assert.match(focus.variation,/−2,25 p.p./);assert.ok(focus.note.includes(focus.years[0]));assert.match(focus.phrase,/horizonte disponível/);
      assert.equal(new Set(focus.colors).size,1,JSON.stringify(focus));assert.match(focus.summary,/Queda de/);
      assert.equal((focus.dataBase.match(/Data-base:/g)||[]).length,1);assert.ok(focus.source.visible&&focus.source.link.includes('bcb.gov.br')&&focus.source.generic==='none',JSON.stringify(focus));
      await p.evaluate(()=>document.querySelector('#focus115Panel button[data-focus115="Câmbio"]').click());
      assert.match(await p.locator('#focus115Detail h3').textContent(),/R\$\/US\$/);
      await p.evaluate(()=>document.querySelector('#focus115Panel button[data-focus115="Câmbio"]').click());
      console.log('R419 real Focus incomplete horizon, selected colors, source and unit',name,'PASS');
     }
     // Scroll the actual document and verify both viewport geometry and actual scroll offset.
     await p.evaluate(()=>scrollTo(0,0));await p.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
     const state=await p.evaluate(async()=>{
      const h=document.getElementById('mf860Header'),menu=document.getElementById('v875-market-menu'),initial=menu.getBoundingClientRect().top;
      const chain=[];for(let e=h.parentElement;e;e=e.parentElement){const s=getComputedStyle(e);chain.push({id:e.id||e.tagName,x:s.overflowX,y:s.overflowY});}
      const max=document.scrollingElement.scrollHeight-innerHeight;scrollTo(0,Math.min(280,max));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      return {chain,max,scroll:scrollY,top:h.getBoundingClientRect().top,position:getComputedStyle(h).position,menuDelta:initial-menu.getBoundingClientRect().top,menuPosition:getComputedStyle(menu).position};
     });
     assert.ok(state.max>20&&state.scroll>20&&Math.abs(state.top)<3&&state.position==='sticky'&&state.menuPosition!=='sticky'&&state.menuDelta>10,name+' '+route+' '+JSON.stringify(state));
     console.log('R418 real Mercado scroll',name,route,JSON.stringify(state),'PASS');
    }
    await p.evaluate(()=>window.__radarNavigateR220('rankings'));
    await p.waitForSelector('#mr887 .mr-row',{timeout:45000});
    const ranking=await p.evaluate(()=>{
     const q=s=>document.querySelector(s),code=q('#mr887 .mr150-code'),filters=q('#mr887 .mr893-filters'),defaultRow=q('.mr895-active[data-r419-default]');
     return {dot:code?getComputedStyle(code,'::before').content:null,nowrap:code?getComputedStyle(code).whiteSpace:null,height:filters.getBoundingClientRect().height,defaultsHidden:!defaultRow||getComputedStyle(defaultRow).display==='none'};
    });
    assert.ok(ranking.dot===null||ranking.dot==='none',JSON.stringify(ranking));assert.ok(ranking.nowrap===null||ranking.nowrap==='nowrap');assert.ok(ranking.defaultsHidden);
    console.log('R419 real Rankings compact filters and non-orphan code',name,JSON.stringify(ranking),'PASS');
    await p.evaluate(()=>window.__radarNavigateR220('comparador'));
    await p.waitForSelector('#r419CompareShortcuts:not([hidden]) button',{timeout:45000});
    assert.equal(await p.locator('#r419CompareShortcuts button').count(),2);
    await p.evaluate(()=>{
     const i=allRows.findIndex(r=>String(r.CNPJ||'').replace(/\D/g,'').length===14&&r.Fundo);if(i<0)throw Error('No real catalog row');comparToggle(i,allRows[i]);
    });
    await p.waitForFunction(()=>document.getElementById('r419CompareShortcuts').hidden);
    await p.evaluate(()=>limparComparador());
    await p.waitForFunction(()=>document.querySelector('#r419CompareShortcuts small')?.textContent==='Selecionados recentemente'&&!document.getElementById('r419CompareShortcuts').hidden);
    await p.locator('#r419CompareShortcuts button').first().click();
    await p.waitForFunction(()=>comparSet.size===1&&document.getElementById('r419CompareShortcuts').hidden);
    await p.evaluate(()=>limparComparador());
    console.log('R419 real Comparator empty, recently selected, add and hide',name,'PASS');
    await p.close();
   }
  }finally{await real.close();}
 }finally{server.kill();fs.rmSync(dir,{recursive:true,force:true});}
}
(async()=>{
 await verifyR418Real();
 const browser=await chromium.launch({...(process.env.RADAR_CHROME_PATH?{executablePath:process.env.RADAR_CHROME_PATH}:{channel:'chrome'}),headless:true});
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
  // R412 — monthly history: contrast under the actual legacy cascade and all presets.
  {
   const p=await browser.newPage({viewport:{width:360,height:699},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   const item='<div class="monthly-mobile-all-item-v634"><em>CDI</em><strong>+1,07%</strong></div>';
   const month=(name,open,partial)=>'<tr class="mm897-month-row"><td>'+name+'</td><td><details class="mm897-month" '+(open?'open':'')+'><summary><span class="r160-month-label">'+name+'</span><small class="r160-month-partial" '+(partial?'':'hidden')+'>Parcial</small></summary><div class="monthly-mobile-all-grid-v634">'+item+'</div></details></td></tr>';
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-mercado"><div id="monthlyIndicatorsV445"><div class="monthly-indicators-table-shell-v445"><table class="monthly-indicators-table-v445"><tbody>'+month('dezembro de 2026',true,true)+month('novembro de 2026',false,false)+'</tbody></table></div></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='mercado';r.dataset.v875Market='indicadores';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/monthlyIndicatorsV445|monthly-indicators-table|mm897-month/.test(s))])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const reads=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;for(const k of ['radarCustomTheme','radarPreset','radarColorMode','radarAccent','radarDensity'])delete r.dataset[k];Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const parse=c=>c.match(/[\d.]+/g).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
     const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     const bg=parse(getComputedStyle(document.querySelector('.monthly-indicators-table-shell-v445')).backgroundColor);
     const targets=[['details[open] .r160-month-label','--radar-text'],['details:not([open]) .r160-month-label','--radar-text'],['.r160-month-partial:not([hidden])','--radar-warning'],['.monthly-mobile-all-item-v634 em','--radar-muted'],['details[open] summary','--radar-muted','::after']];
     return targets.map(([s,token,pseudo])=>{const st=getComputedStyle(document.querySelector(s),pseudo||null),c=parse(pseudo?st.borderRightColor:st.color).slice(0,3);return {s,c,expected:hex(props[token]),ratio:ratio(c,bg),opacity:st.opacity};});
    },tokens(pref));
    for(const row of reads){assert.deepEqual(row.c,row.expected,name+' '+row.s);assert.ok(row.ratio>=4.5,name+' '+JSON.stringify(row));assert.equal(row.opacity,'1',name+' '+row.s);}
   }
   await p.close();console.log('R412 monthly history expanded/collapsed, contrast and five presets + custom PASS');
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
  const controlsMarkup='<main id="v877-stage"><section id="sec-fundos"><div id="fundFilterShell"><div class="fund-primary-toolbar-v217"><div class="fund-search-main"><svg viewBox="0 0 24 24"></svg><input id="searchInput" placeholder="Nome, SIART, CNPJ ou benchmark"></div><div id="mc862Toolbar"><button id="mc862Toggle" aria-expanded="false">Filtros<span class="mc167-filter-count">1</span></button><button id="mc135Auto" aria-pressed="false"><span class="mc135-label">Mov. automática</span><span id="mc135AutoCount">13</span></button></div><div id="mc862Status"><span>193 fundos</span><button id="mc862Clear">Limpar</button><button id="r349Sort" class="mc868-trigger" aria-label="Ordenar fundos"><svg viewBox="0 0 24 24"></svg><span class="mc167-sort-label">12 meses</span></button><div id="mc120View"><button aria-pressed="false">▦</button><button aria-pressed="true">≡</button></div></div></div><div id="mobileCategorySelectShellV74"><div class="mobile-audience-select-v609"><span class="filter-label-v482">Público-alvo</span></div><label class="mobile-category-select-wrap-v74"><select><option>Todos</option></select></label><div id="mobileExtraControlsV75"><label class="mobile-risk-select-v198"><span>Perfil de risco</span></label></div></div><div id="strategyFilterV901"><span class="strategy-label">Estratégia</span></div><div id="applicationFilterV902"><label>Valor para investir</label></div><fieldset id="mc117Exclusions"><legend>Excluir da visualização</legend><label><input type="checkbox">Fundos monoação</label><label><input type="checkbox">FMP / FGTS</label></fieldset></div></section><div id="r144Periods"><div class="r144-period-grid"><button aria-pressed="true">Mês</button><button>12M</button></div></div><button id="mm142PickerTrigger">Ouro R$/g</button></main>';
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
     const state={filter:face('#mc862Toggle'),sort:face('.mc868-trigger'),auto:face('#mc135Auto'),period:face('#r144Periods button'),picker:face('#mm142PickerTrigger'),icon:face('#mc120View button'),expectedPrimary:hex(props['--radar-primary']),expectedNeutral:hex(props['--radar-control']),searchRadius:getComputedStyle(q('.fund-search-main')).borderRadius,sortWidth:q('#r349Sort').getBoundingClientRect().width,sortLabelHidden:getComputedStyle(q('#r349Sort span')).display==='none',statusFits:q('#mc862Status').scrollWidth<=q('#mc862Status').clientWidth+1,duplicate:!!q('#mc119QuickExclusion')};const shell=q('#fundFilterShell');shell.setAttribute('data-mc862-open','');const labels=['.filter-label-v482','.mobile-risk-select-v198>span','.strategy-label','#applicationFilterV902>label','#mc117Exclusions>legend','#mc117Exclusions>label'].map(s=>parse(getComputedStyle(q(s)).color).slice(0,3));labels.push(parse(getComputedStyle(q('.mobile-category-select-wrap-v74'),'::before').color).slice(0,3));state.labels=labels;state.expectedText=hex(props['--radar-text']);state.searchIcon=parse(getComputedStyle(q('.fund-search-main>svg')).color).slice(0,3);state.expectedMuted=hex(props['--radar-muted']);state.divider=parse(getComputedStyle(q('#strategyFilterV901')).borderTopColor).slice(0,3);state.expectedBorder=hex(props['--radar-border']);shell.removeAttribute('data-mc862-open');return state;
    },tokens(pref));
    for(const f of [state.filter,state.sort,state.auto,state.picker]){assert.ok(f.height>=44,name+' '+width+' touch');assert.equal(f.top,'5px');assert.equal(f.radius,'8px');assert.equal(f.border,'0px');}
    assert.deepEqual(state.filter.bg,state.expectedPrimary,name+' active filter');
    assert.deepEqual(state.sort.bg,state.expectedNeutral,name+' neutral sort');
    assert.deepEqual(state.auto.bg,state.expectedNeutral,name+' automatic filter');
    assert.equal(state.period.top,'5px');assert.equal(state.icon.top,'6px');assert.equal(state.searchRadius,'8px');assert.equal(state.duplicate,false);for(const color of state.labels)assert.deepEqual(color,state.expectedText,name+' heading contrast');assert.deepEqual(state.searchIcon,state.expectedMuted,name+' search icon contrast');assert.deepEqual(state.divider,state.expectedBorder,name+' divider theme');assert.ok(state.sortWidth>=44&&state.sortWidth<=46,name+' sort width');assert.ok(state.sortLabelHidden,name+' sort icon only');assert.ok(state.statusFits,name+' status overflow');
    console.log('geometry',name,width,'PASS');
   }
   await p.close();
  }
  // R320 — verify a newly rendered ranking sheet without the idle color converter.
  const rankingMarkup='<main id="v877-stage"><section id="rankingsSection" data-mr887><div id="mr887"><dialog id="mr889Sheet" class="mr889-sheet" data-r268-sheet="categories" open><div class="mr889-sheet-head"><h3>Selecionar categoria</h3><button>×</button></div><div class="mr889-sheet-list"><button class="mr889-option" aria-pressed="false"><span class="mr889-option-label">RF simples</span><span class="mr889-mark"></span></button><button class="mr889-option" aria-pressed="true"><span class="mr889-option-label">Renda fixa</span><span class="mr889-mark">✓</span></button></div><div class="mr889-sheet-actions"><button>Limpar</button><button class="mr889-apply">Aplicar seleção</button></div></dialog></div></section></main>';
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+rankingMarkup+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='rankings';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mr889Sheet|mr889-sheet|mr889-option/.test(s))])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),rgb=c=>c.match(/[\d.]+/g).map(Number).slice(0,3),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const reads=()=>({surface:rgb(getComputedStyle(q('#mr889Sheet')).backgroundColor),title:rgb(getComputedStyle(q('h3')).color),close:rgb(getComputedStyle(q('.mr889-sheet-head button'),'::before').backgroundColor),clear:rgb(getComputedStyle(q('.mr889-sheet-actions button'),'::before').backgroundColor),apply:rgb(getComputedStyle(q('.mr889-apply'),'::before').backgroundColor),rows:[...document.querySelectorAll('.mr889-option')].map(e=>({pressed:e.getAttribute('aria-pressed')==='true',height:parseFloat(getComputedStyle(e).minHeight),top:getComputedStyle(e,'::before').top,bg:rgb(getComputedStyle(e,'::before').backgroundColor),fg:rgb(getComputedStyle(e.querySelector('.mr889-option-label')).color),mark:rgb(getComputedStyle(e.querySelector('.mr889-mark')).color)}))});
     const first=reads();const list=q('.mr889-sheet-list');list.replaceChildren(...[...list.children].map(e=>{const b=e.cloneNode(true);b.setAttribute('aria-pressed',String(e.getAttribute('aria-pressed')!=='true'));return b;}));
     return {first,second:reads(),surface:hex(props['--radar-surface']),text:hex(props['--radar-text']),control:hex(props['--radar-control']),accent:hex(props['--radar-accent']),soft:hex(props['--radar-accent-soft']),primary:hex(props['--radar-primary'])};
    },tokens(pref));
    for(const result of [state.first,state.second]){
     assert.deepEqual(result.surface,state.surface,name+' sheet');
     assert.deepEqual(result.title,state.text,name+' title');
     assert.deepEqual(result.close,[0,0,0],name+' text-only close');assert.deepEqual(result.clear,[0,0,0],name+' text-only clear');assert.deepEqual(result.apply,state.primary,name+' apply');
     for(const row of result.rows){assert.ok(row.height>=44);assert.equal(row.top,'2px');assert.deepEqual(row.bg,row.pressed?state.soft:[0,0,0],name+' flat row background');assert.deepEqual(row.fg,row.pressed?state.accent:state.text,name+' row text');}
    }
    console.log('ranking sheet',name,width,'PASS');
   }
   await p.close();
  }
  // R323: native dialogs, transactional changes, radio vs checkbox, shared compact footer.
  const rankSource=index.match(/<script id="mobile-ranking-ui-v932887">([\s\S]*?)<\/script>/)[1];
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="rankingsSection"><div id="rankingGrid"></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='rankings';window.__mobileExclusionsV9328117={catalog:{mono:false,fmp:false}};window.__radarMobileFundNameR300=n=>n;window.__openFundSpotlightRowV793=()=>{};window.v927CdiRatio=(r,p)=>r.SIART===6446?123.23:r.SIART===6447?117.49:-157.05;window.__rankingMobileSnapshotV932887=s=>{window.__r323Snapshot=s;const values=s.view==='negativos'?[-22.09,-11.8,-10.55]:[17.33,16.52,16.08];if(window.__r408PaginationFixture&&s.view==='geral')values.push(...Array.from({length:20},(_,i)=>15-i/10));const rows=values.map((value,j)=>({row:{Fundo:['Indexa Short Dólar MM LP','Hedge MM Longo Prazo','Brasil IMA-B 5 TP RF LP'][j]||'Fundo teste '+(j+1),Categoria:['MULTIMERCADO','MULTIMERCADO','RENDA FIXA'][j]||'RENDA FIXA',SIART:6446+j},value}));const dates=window.__r405Fixture?(s.period==='12m'?['2026-12-24','2026-12-23']:['2026-12-21']):[];return {loaded:true,referenceDate:dates.includes(s.reference)?s.reference:dates[0]||'',referenceOptions:dates,period:s.period,total:rows.length,eligibleTotal:rows.length,rows,excluded:0};};},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mr889Sheet|mr889-sheet|mr893|mr323|r323-filter|mr-row|mr-columns|mr141RankRef|mr131-date-trigger|mr150-all|mr895-page-actions|r372-legal|mr-highlights/.test(s))])await p.addStyleTag({content});
   await p.addScriptTag({content:rankSource});
   await p.waitForSelector('#mr887');
   // R409 — status and actual reference in the result card, not in the global header.
   await p.evaluate(()=>{const header=document.createElement('header');header.id='mf860Header';document.body.prepend(header);const source=document.createElement('div');source.id='desktopNavUpdateBoxV730';source.style.display='none';source.innerHTML='<span class="v9328a-base-notice">Em conferência</span>';document.body.append(source);});
   await p.addScriptTag({content:index.match(/<script id="radar-mobile-commercial-context-r256">([\s\S]*?)<\/script>/)[1]});
   await p.waitForSelector('.r409-rank-context>#r372RankStatus');
   assert.equal(await p.locator('#r372RankStatus').textContent(),'Em conferência');
   await p.evaluate(()=>{window.__r405Fixture=true;window.dispatchEvent(new Event('ranking-mobile-data-v932892'));});
   await p.waitForFunction(()=>document.querySelector('.r409-rank-date')?.textContent==='Data-base: 24/12/2026');
   assert.equal(await p.locator('#mf860Header .mr131-date-trigger,#mf860Header #r372RankStatus').count(),0);
   assert.equal(await p.locator('#mr131DateMenu').count(),0);
   await p.evaluate(()=>{const box=document.querySelector('#mr887 .mr893-filters');const legacy=document.createElement('label');legacy.id='mr141RankRef';legacy.innerHTML='Data-base<select><option>23/12/2026</option></select>';const original=document.createElement('aside');original.id='v934Notice';original.dataset.mn142Placed='';original.innerHTML='<span hidden>Em conferência</span><label>Data-base<select><option>24/12/2026</option></select></label><a hidden>Base anterior</a>';box.prepend(legacy,original);});
   assert.equal(await p.locator('#mr141RankRef').isVisible(),false);
   assert.equal(await p.locator('#v934Notice').isVisible(),false);

   await p.waitForSelector('.r409-rank-context>#r372RankStatus');
   assert.equal(await p.locator('#mr887 .r256-context').count(),0);
   assert.equal(await p.locator('.r409-rank-date').textContent(),'Data-base: 24/12/2026');
   await p.evaluate(()=>document.querySelector('.v9328a-base-notice').textContent='Base anterior em conferência');
   await p.waitForFunction(()=>document.getElementById('r372RankStatus').textContent==='Base anterior em conferência');
   await p.locator('.mr893-extra').click();
   await p.locator('#r405ReferenceField button').click();
   await p.locator('#mr889Sheet').getByRole('radio',{name:'23/12/2026'}).click();
   await p.locator('#mr893Advanced').getByRole('button',{name:'Aplicar filtros'}).click();
   await p.waitForFunction(()=>window.__r323Snapshot.reference==='2026-12-23'&&document.querySelector('.r409-rank-date').textContent==='Data-base: 23/12/2026');
   await p.getByRole('button',{name:'No mês',exact:true}).click();
   await p.waitForFunction(()=>window.__r323Snapshot.reference===''&&document.querySelector('.r409-rank-date').textContent==='Data-base: 21/12/2026');
   await p.locator('.mr893-extra').click();
   assert.equal(await p.locator('#r405ReferenceField').isVisible(),false);
   await p.locator('#mr893Advanced').getByRole('button',{name:'Fechar sem aplicar'}).click();
   await p.getByRole('button',{name:'12 meses',exact:true}).click();
   await p.waitForFunction(()=>document.querySelector('.r409-rank-date').textContent==='Data-base: 24/12/2026');

   for(const [name,pref] of presets){
    await p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');},tokens(pref));
    assert.equal(await p.locator('.mr893-main-filters .mr-field>.mr-label').count(),0);
    assert.equal(await p.locator('.mr893-main-filters .mr889-trigger').first().textContent(),'Todas as categorias');
    assert.ok(await p.locator('#r372RankStatus').isVisible());
    await p.locator('.mr893-extra').click();
    const a=p.locator('#mr893Advanced');await a.waitFor({state:'visible'});
    const st=await a.evaluate(e=>{const buttons=[...e.querySelectorAll('footer button')],r=e.getBoundingClientRect();return {width:r.width,height:r.height,buttons:buttons.map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height,top:getComputedStyle(b,'::before').top,content:getComputedStyle(b,'::before').content})),overflow:e.scrollWidth>e.clientWidth+1};});
    assert.ok(!st.overflow&&st.width<=width&&st.buttons.every(b=>b.height>=44));assert.ok(st.buttons[1].width<width*.65);assert.equal(st.buttons[1].top,'5px');assert.equal(st.buttons[0].content,'none');
    await a.getByRole('button',{name:/Disponibilidade:/}).click();
    assert.equal(await p.locator('#mr889Sheet [role=radio]').count(),2);
    await p.locator('#mr889Sheet').getByRole('radio',{name:'Abertos para captação'}).click();
    await a.locator('#mr117-mono').check();
    assert.equal(await p.evaluate(()=>window.__mobileExclusionsV9328117.catalog.mono),false);
    await a.getByRole('button',{name:'Fechar sem aplicar'}).click();
    await a.waitFor({state:'hidden'});
    assert.equal(await p.evaluate(()=>window.__r323Snapshot.universe),'todos');
    await p.locator('.mr893-extra').click();
    await a.getByRole('button',{name:/Perfil de risco do fundo:/}).click();
    await p.locator('#mr889Sheet').getByRole('radio',{name:'Moderado'}).click();
    await a.locator('#mr117-mono').check();
    await a.getByRole('button',{name:'Aplicar filtros'}).click();
    await p.waitForFunction(()=>window.__r323Snapshot.risk==='Moderado'&&window.__mobileExclusionsV9328117.catalog.mono);
    await p.locator('.mr893-extra').click();await a.getByRole('button',{name:'Limpar filtros'}).click();await a.getByRole('button',{name:'Aplicar filtros'}).click();
    await p.waitForFunction(()=>!window.__r323Snapshot.risk&&!window.__mobileExclusionsV9328117.catalog.mono);
    await p.getByRole('button',{name:/Categoria: Todas/}).click();
    await p.locator('#mr889Sheet').getByRole('checkbox',{name:'Renda fixa',exact:true}).click();
    await p.locator('#mr889Sheet').getByRole('checkbox',{name:'Multimercado'}).click();
    await p.locator('#mr889Sheet').getByRole('button',{name:'Aplicar (2)'}).click();
    await p.waitForFunction(()=>window.__r323Snapshot.categories.length===2);
    assert.match(await p.locator('.mr894-filter-text').textContent(),/2/);
    await p.getByRole('button',{name:/Categoria:/}).click();
    assert.equal(await p.locator('#mr889Sheet').getByRole('checkbox',{name:'Renda fixa',exact:true}).getAttribute('aria-checked'),'true');
    await p.locator('#mr889Sheet').getByRole('button',{name:/Fechar/}).click();
    await p.locator('.mr893-extra').click();
    await a.locator('#mr117-mono').check();await a.locator('#mr117-fmp').check();
    await a.getByRole('button',{name:'Aplicar filtros'}).click();
    await p.waitForFunction(()=>window.__r323Snapshot.categories.length===2&&window.__mobileExclusionsV9328117.catalog.mono);
    assert.match(await p.locator('.mr894-filter-text').textContent(),/4/);
    const chips=await p.locator('.mr895-active').evaluate(e=>({height:e.getBoundingClientRect().height,overflow:e.scrollWidth>e.clientWidth+1,count:e.querySelector('.mr946-count').textContent,items:[...e.querySelectorAll('.mr895-chip')].map(b=>({height:b.getBoundingClientRect().height,top:getComputedStyle(b,'::before').top}))}));
    assert.equal(chips.count,'4 filtros ativos');assert.equal(chips.items.length,4);assert.ok(!chips.overflow&&chips.height<=134,JSON.stringify(chips));assert.ok(chips.items.every(b=>b.height>=44&&b.top==='9px'),JSON.stringify(chips));
    await p.locator('.mr895-clear').click();await p.waitForFunction(()=>window.__r323Snapshot.categories.length===0&&!window.__mobileExclusionsV9328117.catalog.mono);
    console.log('R323 staged ranking filters',name,width,'PASS');
    const periodGroup=p.getByRole('group',{name:'Período'});
    assert.deepEqual(await periodGroup.locator('button').allTextContents(),['Mês','No ano','12M']);
    for(const [period,label] of [['mes','No mês'],['ano','No ano'],['12m','12 meses']]){
     await periodGroup.getByRole('button',{name:label,exact:true}).click();
     await p.waitForFunction(v=>window.__r323Snapshot.period===v,period);
     assert.equal(await periodGroup.getByRole('button',{name:label,exact:true}).getAttribute('aria-pressed'),'true');
    }
    const viewGroup=p.getByRole('group',{name:'Visão do ranking'});
    assert.deepEqual(await viewGroup.locator('button').allTextContents(),['Geral','Por categoria','Negativos']);
    let rankGrid=null;
    for(const [view,label] of [['geral','Ranking geral'],['lideres','Líderes por categoria'],['negativos','Maiores quedas']]){
     await viewGroup.getByRole('button',{name:label,exact:true}).click();
     await p.waitForSelector('.mr-board[data-mr894-view="'+view+'"] .mr-row');
     assert.equal(await p.locator('.mr-board-head>h3').textContent(),label);
     assert.deepEqual(await p.locator('.mr-columns>span').allTextContents(),['Fundo','Retorno','% CDI']);
     if(view==='negativos')assert.match(await p.locator('.mr-board-head .mr-meta').textContent(),/3 fundos com retorno negativo/);
     await p.evaluate(()=>document.documentElement.setAttribute('data-market-r393',''));
     const g=await p.locator('.mr-board').evaluate(e=>{
      const rect=n=>n.getBoundingClientRect();const head=[...e.querySelectorAll('.mr-columns .mr208-col')].map(n=>rect(n).right);
      return {head,grid:getComputedStyle(e.querySelector('.mr-row')).gridTemplateColumns,positions:[...e.querySelectorAll('.mr-pos')].map(n=>({text:n.textContent,label:n.getAttribute('aria-label'),width:rect(n).width,overflow:n.scrollWidth>n.clientWidth+1})),rows:[...e.querySelectorAll('.mr-row')].map(r=>({right:[...r.querySelectorAll('.mr-val,.mr208-cdi')].map(n=>rect(n).right),height:rect(r).height,arrowGap:r.querySelector('.mr889-fund')?rect(r).right-parseFloat(getComputedStyle(r,'::after').right)-parseFloat(getComputedStyle(r,'::after').width)-rect(r.querySelector('.mr208-cdi')).right:null,overflow:r.scrollWidth>r.clientWidth+1})),overflow:e.scrollWidth>e.clientWidth+1,medals:e.querySelectorAll('.mr-pos[role="img"]').length};
     });
    await p.evaluate(()=>document.documentElement.removeAttribute('data-market-r393'));
     assert.ok(g.rows.every(r=>r.arrowGap===null||r.arrowGap>=6),JSON.stringify({name,width,view,g}));
     const info=p.getByRole('button',{name:'Informações e metodologia do ranking'}),note=p.locator('#r195EligibilityNote'),dialog=p.locator('#r409RankMethod');
     assert.equal(await info.getAttribute('aria-expanded'),'false');assert.equal(await note.isVisible(),false);
     assert.equal(await p.locator('.mr-highlights').getAttribute('open'),null);
     const rowOffset=await p.locator('.mr-row').first().evaluate(e=>e.offsetTop);
     await p.waitForFunction(()=>{const e=document.querySelector('.r195-eligibility-btn');return e&&e.getBoundingClientRect().height>=44;});await info.click();await note.waitFor({state:'visible'});
     assert.match(await note.innerText(),/% CDI =/);assert.match(await note.innerText(),/Fonte: CVM/);
     const geometry=await dialog.evaluate(e=>({modal:e.matches(':modal'),bottom:e.getBoundingClientRect().bottom,height:e.getBoundingClientRect().height,viewport:innerHeight}));assert.ok(geometry.modal&&Math.abs(geometry.bottom-geometry.viewport)<=2&&geometry.height<=geometry.viewport,JSON.stringify(geometry));
     assert.equal(await p.locator('.mr-row').first().evaluate(e=>e.offsetTop),rowOffset);
     await dialog.getByRole('button',{name:'Fechar informações'}).click();await note.waitFor({state:'hidden'});await p.waitForFunction(()=>document.querySelector('.r195-eligibility-btn').getAttribute('aria-expanded')==='false');
     assert.doesNotMatch(await p.locator('.mr-board>.mr-footer').innerText(),/% CDI =/);
     assert.equal(g.rows.length,3);assert.equal(g.medals,view==='geral'?3:0);
     assert.equal(g.positions.length,g.rows.length);
     if(rankGrid===null)rankGrid=g.grid;else assert.equal(g.grid,rankGrid,'same ranking columns');
     for(const [i,pos] of g.positions.entries()){assert.equal(pos.label,(i+1)+'º '+(view==='lideres'?'entre os líderes':'lugar'));if(view!=='geral')assert.equal(pos.text,(i+1)+'º');assert.ok(pos.width>=26&&!pos.overflow,JSON.stringify({view,pos}));}
     assert.ok(!g.overflow&&g.rows.every(r=>!r.overflow&&r.height>=44&&r.right.every((x,j)=>Math.abs(x-g.head[j])<=1)),JSON.stringify({name,width,view,g}));
    }
    // R408: exercise actual pagination with more than one page in every appearance.
    await p.evaluate(()=>{window.__r408PaginationFixture=true;});
    await viewGroup.getByRole('button',{name:'Ranking geral',exact:true}).click();
    await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===10);
    const contrast=async selectors=>p.evaluate(selectors=>{
     const parse=c=>c.match(/[\d.]+/g).map(Number),lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
     return selectors.map(sel=>{const e=document.querySelector(sel),cs=getComputedStyle(e);let bg=[0,0,0,0],opacity=1;for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n),b=parse(c.backgroundColor);opacity*=Number(c.opacity);if(bg[3]===0&&b[3]!==0)bg=b;}if(bg[3]===0)bg=[255,255,255];const fg=parse(cs.color),a=lum(fg),b=lum(bg);return {sel,fg,bg,opacity,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),disabled:e.matches(':disabled')};});
    },selectors);
    const controls=await contrast(['.mr895-more','.mr150-all','.mr186-top','.mr895-page-count','.r372-legal','.mr-highlights>summary']);
    assert.ok(controls.every(c=>c.ratio>=4.49&&c.opacity>=.99&&!c.disabled),JSON.stringify({name,width,controls}));
    await p.locator('.mr895-more').click();await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===20);
    await p.locator('.mr150-all').click();await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===23);
    assert.equal(await p.locator('.mr150-all').count(),0);
    const less=await contrast(['.mr895-less']);assert.ok(less[0].ratio>=4.49&&less[0].opacity>=.99,JSON.stringify({name,width,less}));
    await p.locator('.mr895-less').click();await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===10);
    await p.locator('.mr150-all').click();await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===23);
    await p.locator('.mr895-less').click();await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===10);
    await p.evaluate(()=>{window.__r408PaginationFixture=false;window.dispatchEvent(new Event('ranking-mobile-data-v932892'));});
    await p.waitForFunction(()=>document.querySelectorAll('.mr-board .mr-row').length===3);
    console.log('R408 pagination contrast and behavior',name,width,'PASS');
    console.log('R337 ranking period and column alignment',name,width,'PASS');
   }
   await p.close();
  }
  // R326 — actual strategy shadow styles, Catalog/Compare sheets: same geometry and palette.
  const dockSource=index.match(/const dockCSS = `([\s\S]*?)`;/)[1];
  const dockScript=index.match(/<script id="catalogo-v918" type="module">([\s\S]*?)<\/script>/)[1];
  const dockFunctions=dockScript.slice(dockScript.indexOf('function mountStrategyDock()'),dockScript.indexOf('function close(restoreFocus=true)'));
  const catalogSource=fs.readFileSync('mobile-catalog-v932862.js','utf8');
  const catalogStyle=catalogSource.slice(catalogSource.indexOf('function syncStrategyMobileStyle()'),catalogSource.indexOf('// V932.8.68'));
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><dialog id="mc868Dialog" open><div class="mc868-panel"><header><h2>Categoria</h2><button>×</button></header><div class="mc868-body"><button class="mc868-option" aria-pressed="false">RF simples</button><button class="mc868-option" aria-pressed="true">Renda fixa</button></div><footer class="mc868-footer"><button>Cancelar</button><button class="mc868-primary">Selecionar</button></footer></div></dialog><dialog id="mc876Dialog" open><div class="mc876-panel"><header><h2>Perfil</h2><button>×</button></header><div class="mc876-options"><button class="mc876-option" aria-pressed="false">Conservador</button><button class="mc876-option" aria-pressed="true">Moderado</button></div><footer><button>Cancelar</button><button class="mc876-primary">Selecionar</button></footer></div></dialog></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,fs.readFileSync('mobile-comparador-v932866.css','utf8'),...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mc868Dialog|mc876Dialog/.test(s))])await p.addStyleTag({content});
   await p.addScriptTag({content:'const $=id=>document.getElementById(id)||document.getElementById("strategyDockV912")?.shadowRoot?.getElementById(id);const dockCSS='+JSON.stringify(dockSource)+';function panelOpen(){return !$("strategyDockV912")?.hidden} function close(){hideStrategyPanel()} '+dockFunctions+catalogStyle+';mountStrategyDock();syncStrategyMobileStyle();$("strategyOptionsV901").innerHTML="<label><input type=checkbox><span>Capital protegido</span></label><label><input type=checkbox checked><span>RF Crédito Privado</span></label>";showStrategyPanel();'});
   for(const [name,pref] of presets){
    const report=await p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');const rgb=c=>c.match(/[\d.]+/g).map(Number).slice(0,3),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const shadow=document.querySelector('#strategyDockV912').shadowRoot,q=s=>shadow.querySelector(s),sheets=['#mc868Dialog','#mc876Dialog'].map(id=>{const e=document.querySelector(id);return {surface:rgb(getComputedStyle(e).backgroundColor),rows:[...e.querySelectorAll('[aria-pressed]')].map(b=>({h:b.getBoundingClientRect().height,fg:rgb(getComputedStyle(b).color),bg:rgb(getComputedStyle(b,'::before').backgroundColor),inset:getComputedStyle(b,'::before').top}))}});const mod=q('dialog'),labels=[...q('#strategyOptionsV901').children];return {sheets,expected:{surface:hex(props['--radar-surface']),text:hex(props['--radar-text']),accent:hex(props['--radar-accent']),soft:hex(props['--radar-accent-soft']),primary:hex(props['--radar-primary'])},strategy:{modal:mod.matches(':modal'),surface:rgb(getComputedStyle(mod).backgroundColor),bottom:mod.getBoundingClientRect().bottom,overflow:mod.scrollWidth>mod.clientWidth+1,labels:labels.map(l=>({height:l.getBoundingClientRect().height,color:rgb(getComputedStyle(l).color),inputRight:l.querySelector('input').getBoundingClientRect().left>l.querySelector('span').getBoundingClientRect().left})),action:rgb(getComputedStyle(q('#strategyApplyV908'),'::before').backgroundColor)}};},tokens(pref));
    for(const sheet of report.sheets){assert.deepEqual(sheet.surface,report.expected.surface);assert.equal(sheet.rows[0].inset,'2px');assert.deepEqual(sheet.rows[0].bg,[0,0,0]);assert.deepEqual(sheet.rows[1].bg,report.expected.soft);assert.deepEqual(sheet.rows[0].fg,report.expected.text);assert.deepEqual(sheet.rows[1].fg,report.expected.accent);assert.ok(sheet.rows.every(x=>x.h>=44));}
    assert.ok(report.strategy.modal&&!report.strategy.overflow);assert.deepEqual(report.strategy.surface,report.expected.surface);assert.deepEqual(report.strategy.labels[0].color,report.expected.text);assert.deepEqual(report.strategy.labels[1].color,report.expected.accent);assert.ok(report.strategy.labels.every(x=>x.height>=44&&x.inputRight));assert.deepEqual(report.strategy.action,report.expected.primary);
    console.log('R326 shared selection sheets',name,width,'PASS');
   }await p.close();
  }
  // R321 — run the actual chart renderer with current parameters and test both halves.
  const inflationMarkup='<main id="v877-stage"><section id="sec-graficos"><div id="iv58CurrentGrid"><section id="inflationOverviewV932856" data-status="above"><div class="iv56-kpis"><div class="iv56-primary"><span>12 meses</span><strong>4,82%</strong></div><div><span>No mês</span><strong>0,36%</strong></div><div><span>Meta de inflação</span><strong>3,00%</strong><small>Teto: 4,50%</small></div></div><div id="ivMetaGaugeV932811"></div></section></div><article id="mobileIpcaMetaV400"><div class="econ-meta-band-v378"><span class="econ-meta-item-v680"><b>1,50%</b></span><span class="econ-meta-item-v680"><b>3,00%</b></span><span class="econ-meta-item-v680"><b>4,50%</b></span></div><div id="econSparkMetaV367"></div></article></section></main>';
  for(const width of [360,390,430,1280]){
   const mobile=width<821,p=await browser.newPage({viewport:{width,height:820},isMobile:mobile,hasTouch:mobile});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+inflationMarkup+'</body></html>');
   await p.evaluate(({cls,mobile})=>{const r=document.documentElement;r.className=cls;if(mobile)r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='mercado';r.dataset.v875Market='juros';window.econRenderIpcaBarsV378=()=>{};window.econRenderMetaVersusMetaV379=()=>{};},{cls:originalClass,mobile});
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/iv-chart|iv-gauge|iv321|inflationOverviewV932856/.test(s))])await p.addStyleTag({content});
   await p.addScriptTag({content:fs.readFileSync('inflacao-v932823.js','utf8')});
   for(const [name,pref] of (mobile?presets:presets.slice(0,1))){
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const rows=Array.from({length:36},(_,i)=>({DataReferencia:new Date(Date.UTC(2023,11+i,1)).toISOString().slice(0,10),Inflacao12Meses:i===35?4.82:3.5+(i%7)*.29}));
     const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
     return [12,24,36].map(range=>{
      window.econRenderMetaVersusMetaV379('econSparkMetaV367',rows,range);
      const bands=all('.iv321-chart-band'),gauge=all('.iv321-gauge-band');
      return {range,bands:bands.map(e=>({fill:getComputedStyle(e).fill,y:+e.getAttribute('y'),height:+e.getAttribute('height')})),gauge:gauge.map(e=>({fill:getComputedStyle(e).backgroundColor,width:parseFloat(e.style.width),left:parseFloat(e.style.left)})),legend:q('.iv321-values')?.textContent,history:q('#econSparkMetaV367 .iv321-legend')?.textContent,svgLegacy:!!q('.iv-band'),trackLegacy:!!q('.iv-gauge-track'),dots:all('.iv-dot').length,center:q('.iv321-target-line')?getComputedStyle(q('.iv321-target-line')).strokeWidth:null,status:q('.iv-gauge-message')?.textContent,overflows:all('.iv321-legend').some(e=>e.scrollWidth>e.clientWidth+1)};
     });
    },tokens(pref));
    for(const result of state){
     assert.equal(result.dots,result.range);assert.match(result.status,/0,32 p.p./);
     if(!mobile){assert.ok(result.svgLegacy&&result.trackLegacy&&!result.bands.length&&!result.gauge.length);continue;}
     assert.equal(result.bands.length,2);assert.equal(result.gauge.length,2);
     assert.notEqual(result.bands[0].fill,result.bands[1].fill,name+' distinct band colors');
     assert.notEqual(result.gauge[0].fill,result.gauge[1].fill);
     assert.ok(Math.abs(result.bands[0].height-result.bands[1].height)<.001);
     assert.ok(Math.abs(result.bands[1].y+result.bands[1].height-result.bands[0].y)<.001);
     assert.ok(Math.abs(result.gauge[0].width-result.gauge[1].width)<.001);
     assert.match(result.legend,/Piso 1,50%−1,50 p.p./);assert.match(result.legend,/Meta 3,00%/);assert.match(result.legend,/Teto 4,50%\+1,50 p.p./);
     assert.match(result.history,/Faixa inferior−1,50 p.p./);assert.match(result.history,/Faixa superior\+1,50 p.p./);
     assert.equal(result.center,'2.2px');assert.equal(result.overflows,false);
    }
    console.log('inflation bands',name,width,'PASS');
   }
   await p.close();
  }
  // R322 — exercise the same direct replacement observer and document hierarchy.
  const cardHost='<main id="v877-stage"><section id="sec-fundos"><div id="fundFilterShell"><div id="mc867FilterFooter" hidden><button id="mc867FilterClear">Limpar filtros</button><button id="mc867FilterApply">Exibir fundos</button></div></div><div id="mobileFundCards"></div></section></main>';
  const adapter=fs.readFileSync('mobile-catalog-v932862.js','utf8');
  const prepareSource=adapter.slice(adapter.indexOf('function r322PrepareCard('),adapter.indexOf('function sync(){',adapter.indexOf('function r322PrepareCard(')));
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="fund-card-mode">'+cardHost+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/fund-card-list-actions|fund-card-mobile|r322-presented/.test(s))])await p.addStyleTag({content});
   await p.addScriptTag({content:`let cards=document.getElementById('mobileFundCards'),mc120Mode='cards';const active=()=>true;let deferred=0;const schedule=()=>{deferred++};function present(card){card.querySelector('strong').textContent='413,74%';}function mc120Row(card){const row=document.createElement('button');row.className='mc120Row';row.textContent='Fundo';card.prepend(row);}${prepareSource};new MutationObserver(r322CardsMutated).observe(cards,{childList:true,subtree:true,characterData:true});`});
   for(const [name,pref] of presets){
    const st=await p.evaluate(async ({props,dataset})=>{
     Object.assign(document.documentElement.dataset,dataset);for(const [k,v] of Object.entries(props))document.documentElement.style.setProperty(k,v,'important');
     const host=document.getElementById('mobileFundCards');
     const shell=document.getElementById('fundFilterShell'),footer=document.getElementById('mc867FilterFooter');
     shell.removeAttribute('data-mc862-open');footer.hidden=true;
     const closed=getComputedStyle(footer).display;
     shell.setAttribute('data-mc862-open','');footer.hidden=false;
     const opened=getComputedStyle(footer).display;
     shell.removeAttribute('data-mc862-open');footer.hidden=true;
     const reclosed=getComputedStyle(footer).display;
     const template=(state)=>'<article class="fund-card-mobile fund-card-mobile-list fund-card-mobile-v26" '+state+'><strong>413.7449774393041% do CDI</strong><div class="fund-card-list-actions"><a class="fund-card-boletim-quick-btn">Boletim legado</a><a class="r256-quick-doc">Boletim</a><a class="fund-card-page-btn">Página oficial</a><button class="mc862Compare">Comparar</button><button class="fund-card-detail-btn">Detalhes</button></div></article>';
     host.innerHTML=template('data-r256-doc data-mc244-boletim');
     const before=getComputedStyle(host.firstElementChild).opacity;
     // Mutation observers execute in the microtask checkpoint, not the next animation frame.
     await Promise.resolve();
     const card=host.firstElementChild,act=card.querySelector('.fund-card-list-actions'),visible=[...act.children].filter(e=>getComputedStyle(e).display!=='none');
     return {before,after:getComputedStyle(card).opacity,prepared:card.hasAttribute('data-r322-presented'),value:card.querySelector('strong').textContent,visible:visible.map(e=>e.textContent),cols:getComputedStyle(act).gridTemplateColumns.split(' ').length,heights:visible.map(e=>e.getBoundingClientRect().height),closed,opened,reclosed,styles:visible.map(e=>{const s=getComputedStyle(e);return [s.borderTopStyle,s.borderTopWidth,s.backgroundColor,s.color]}),surface:props['--radar-surface'],accent:props['--radar-accent']};
    },tokens(pref));
    assert.equal(st.before,'0');assert.equal(st.after,'1');assert.ok(st.prepared);assert.equal(st.value,'413,74%');
    assert.deepEqual(st.visible,['Boletim','Comparar','Detalhes']);assert.equal(st.cols,3);assert.ok(st.heights.every(h=>h>=44),name+' '+width+' '+JSON.stringify(st));
    assert.equal(st.closed,'none');assert.equal(st.opened,'flex');assert.equal(st.reclosed,'none');
    const rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
    for(const style of st.styles)assert.deepEqual(style,['solid','1px',rgb(st.surface),rgb(st.accent)],name+' '+width);
    console.log('catalog pre-paint and actions',name,width,'PASS');
   }
   await p.close();
  }

  // R332 — exercise the actual startup controller against delayed/failed assets.
  const startupStyle=index.match(/<style id="radar-mobile-startup-r332">([\s\S]*?)<\/style>/)[1];
  const startupSource=index.match(/<script id="v93286-boot">([\s\S]*?)<\/script>/)[1];
  {
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await p.clock.install({time:new Date('2026-12-27T15:00:00Z')});
   await p.route('**/*',r=>r.request().url().endsWith('.css?test')?r.fulfill({contentType:'text/css',body:'/* loaded */'}):r.fulfill({contentType:'text/html',body:'<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>'}));
   await p.goto('https://radar.test/');
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+startupStyle+'</style></head><body><div id="v93286Loading"><div class="pwa129-brand"><small id="r332BootMessage" hidden></small><button id="r332BootRetry" hidden>Tentar novamente</button></div></div><div id="topo">legacy</div><main id="v877-stage"></main><nav class="mobile-bottom-nav">🏠</nav></body></html>');
   await p.addScriptTag({content:startupSource});
   const state=()=>p.evaluate(()=>({gate:document.documentElement.dataset.r332Interface,boot:document.documentElement.classList.contains('v93286-boot'),legacy:getComputedStyle(document.querySelector('.mobile-bottom-nav')).display,stage:getComputedStyle(document.getElementById('topo')).visibility,retry:!document.getElementById('r332BootRetry').hidden,loading:getComputedStyle(document.getElementById('v93286Loading')).display}));
   let q=await state();assert.equal(q.gate,'pending');assert.equal(q.legacy,'none');assert.equal(q.stage,'hidden');
   await p.clock.fastForward(4000);q=await state();assert.equal(q.gate,'pending');assert.equal(q.boot,true);assert.equal(q.legacy,'none');
   await p.clock.fastForward(7000);q=await state();assert.equal(q.gate,'failed');assert.equal(q.retry,true);assert.equal(q.stage,'hidden');
   // The adapter has mounted, but styles have not arrived. Do not release yet.
   await p.evaluate(()=>{const r=document.documentElement;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.setAttribute('data-r332-catalog-init','');for(const id of ['mf860Nav','mf860Header','mc862Toolbar']){const n=document.createElement('div');n.id=id;document.body.append(n);}});
   q=await state();assert.equal(q.gate,'failed');
   await p.evaluate(()=>Promise.all(['mobile-foundation-v932860.css','mobile-home-v932861.css','mobile-catalog-v932862.css'].map(file=>new Promise((resolve,reject)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=file+'?test';l.onload=resolve;l.onerror=reject;document.head.append(l);}))));
   await p.clock.runFor(1200);q=await state();assert.equal(q.gate,'ready');assert.equal(q.boot,false);assert.equal(q.legacy,'none');assert.equal(q.stage,'visible');assert.equal(q.retry,false);
   // Leaving and revisiting the catalog must never expose the fallback navigation.
   await p.evaluate(()=>{const r=document.documentElement;r.dataset.v875View='rankings';r.removeAttribute('data-mobile-catalog-v932862');});
   q=await state();assert.equal(q.gate,'ready');
   await p.evaluate(()=>{document.documentElement.dataset.v875View='catalogo';});
   q=await state();assert.equal(q.gate,'ready');assert.equal(q.legacy,'none');assert.equal(q.stage,'visible');
   await p.evaluate(()=>document.documentElement.setAttribute('data-mobile-catalog-v932862',''));
   q=await state();assert.equal(q.gate,'ready');
   console.log('R332 delayed mobile startup, failed asset recovery and route return PASS');
   await p.close();
  }
  {
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+startupStyle+'</style></head><body><section id="sec-fundos"><div id="mobileFundCards">Nenhum fundo encontrado.</div><div class="pagination-row"><span id="resultInfo">Resultado: 0 fundos encontrados</span></div></section></body></html>');
   await p.evaluate(()=>document.documentElement.setAttribute('data-mobile-catalog-v932862',''));
   const source=catalogSource.slice(catalogSource.indexOf('// R332 — no false zero'),catalogSource.indexOf('function sync(){\n queued=false;syncCompareCount();'));
   await p.addScriptTag({content:'const root=document.documentElement,$=id=>document.getElementById(id),cards=$("mobileFundCards");let allRows=[];function schedule(){};function active(){return true};'+source+';window.testR332=()=>r332CatalogDataReady();window.setR332Rows=()=>{allRows=[{}];window.__V932_AUDIT__={total:1}};'});
   assert.equal(await p.evaluate(()=>window.testR332()),false);
   assert.equal(await p.locator('#mobileFundCards').isVisible(),false);
   assert.equal(await p.locator('#resultInfo').isVisible(),false);
   assert.equal(await p.locator('#radarCatalogDataR332 span').textContent(),'Sincronizando a base de fundos…');
   assert.equal(await p.locator('.r343-skeleton-row').count(),5);
   assert.equal(await p.locator('.r343-catalog-skeleton').isVisible(),true);
   await p.evaluate(()=>{const el=document.createElement('div');el.id='v921Status';el.setAttribute('data-v9328a-error','true');document.body.append(el);window.testR332();});
   assert.equal(await p.locator('#radarCatalogDataR332 button').isVisible(),true);
   assert.equal(await p.locator('.r343-catalog-skeleton').isVisible(),false);
   await p.evaluate(()=>{window.setR332Rows();window.testR332();});
   assert.equal(await p.locator('#mobileFundCards').isVisible(),true);
   assert.equal(await p.locator('#radarCatalogDataR332').isVisible(),false);
   console.log('R332 catalog loading, unavailable and real empty state PASS');await p.close();
  }
  // R347 — real FMP decoration and compact-row functions, on actual exclusion events.
  // Financial values are fixed fixtures; this tests presentation rather than the motor.
  {
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body class="fund-card-mode"><main id="v877-stage"><section id="sec-fundos"><div id="fundFilterShell" data-mc862-open></div><button id="r347Mode">Modo</button><div id="mobileFundCards"></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const css of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mc120Row|fund-card-mobile/.test(s))])await p.addStyleTag({content:css});
   const segment=(a,b)=>adapter.slice(adapter.indexOf(a),adapter.indexOf(b,adapter.indexOf(a)));
   const exclusions=index.match(/<script id="mobile-exclusions-v9328117">([\s\S]*?)<\/script>/)[1];
   const actual=segment('function r380Mark(','function r373Card(')+segment('function mobileCopy(','function mobileStyle(')+segment('function rowFor(','// V932.8.62.2')+segment('function mc334CdiMetric(','function mc120Metrics(')+segment('function detailKey(','function detailState(')+segment('function r322RatioText(','// V932.8.70')+segment('const mc297Names=','function mc121Header(')+segment('function mc136ProductCode(','function mc120Sync(')+segment('function mc120SetAttr(','function mc120Mount(')+segment('function r322PrepareCard(','function r322CardsMutated(')+segment('function publishExclusions(','let r345ExclusionRows=')+segment('function mountExclusions(','function resetExclusions(');
   await p.addScriptTag({content:exclusions+`
    const root=document.documentElement,cards=document.getElementById('mobileFundCards'),copyOriginals=new Map(),originals=new Map(),fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
    const exclusionState=window.__mobileExclusionsV9328117.catalog,active=()=>true,autoApi=()=>null,comparSet=new Set();
    let mc120Mode='lista',mc120Expanded=null,filtered=[];
    const allRows=[{Fundo:'CAIXA FMP FGTS PETROBRAS IV',Categoria:'FUNDOS MUTUOS DE PRIVATIZACAO',codfundo:'5204',CNPJ:'12345678000199',ratio:413.744977},{Fundo:'CAIXA FIF ACOES ELETROBRAS',Categoria:'ACOES',Monoacao:'SIM',codfundo:'5420',CNPJ:'12345678000270',ratio:200},{Fundo:'Fundo renda fixa',Categoria:'RENDA FIXA',codfundo:'6446',CNPJ:'12345678000351',ratio:123.230854}];
    function r313PerformanceReference(){}function restoreDetailState(){}function presentAuto(){}function r373Card(){}function r373Text(){return ''}function refineCardHierarchy(){}function r256Summary(){}function r256QuickDoc(){}function mc244Sync(){}function r256Legal(){}function refineDetails(){}function detailState(){return {open:false}}function mobileStyle(){}const mc334CdiLabels={'12m':'12M'};function v927CdiRatio(row,period){return period==='12m'?row.ratio:null;}function mc120Metrics(card,row){const ret={label:'12M',value:'+58,19%',sign:'pos'};return {primary:[ret,mc334CdiMetric(row,'12m',ret)],extra:[],appShown:false}}
   `+actual+`
    function render(){filtered=allRows.filter(window.__mobileExclusionsV9328117.catalogAllows);cards.toggleAttribute('data-mc120-list',mc120Mode==='lista');cards.replaceChildren(...filtered.map((row,i)=>{const card=document.createElement('article');card.className='fund-card-mobile fund-card-mobile-list fund-card-mobile-v26';card.dataset.cardIdx=i;card.dataset.r348Siart=row.codfundo;card.dataset.r348Cnpj=row.CNPJ;card.innerHTML='<div class="fund-card-list-main"><div class="fund-card-list-left"><div class="fund-card-list-tags"><span class="cat-badge '+(row.codfundo==='5204'?'cat-FMP':'cat-RF')+'">'+row.Categoria+'</span><span class="fund-code-chip">SIART '+row.codfundo+'</span></div><div class="fund-card-list-name">'+row.Fundo.replace(/PETROBRAS/g,'Petrobras')+'</div></div></div><div class="fund-card-performance-v68"><strong>413.74%</strong></div><div class="fund-card-list-actions"><button>Detalhes</button></div>';r322PrepareCard(card);return card;}));}
    const shell=document.getElementById('fundFilterShell');let exclusionBox=null;function syncExclusions(){for(const key of ['mono','fmp'])document.getElementById('mc117-'+key).checked=exclusionState[key];}mountExclusions();
    window.addEventListener('mobile-exclusions-v9328119',render);
    document.getElementById('r347Mode').addEventListener('click',()=>{mc120Mode=mc120Mode==='lista'?'cards':'lista';render()});
    window.r347Start=()=>{mc120Mode='lista';exclusionState.mono=exclusionState.fmp=true;syncExclusions();render()};
    window.r347State=()=>({mode:mc120Mode,count:filtered.length,items:[...cards.children].map(el=>({prepared:el.getAttribute('data-r322-presented'),category:el.querySelector('.cat-badge').textContent,name:el.querySelector('.mc120Name')?.textContent,code:el.querySelector('.mc136Code')?.textContent,ratio:el.querySelector('.mc120Row')?.textContent,nativeVisible:getComputedStyle(el.querySelector('.fund-card-performance-v68')).display!=='none'}))});
   `});
   for(const [name,pref] of presets){
    await p.evaluate(({props,dataset})=>{const r=document.documentElement;for(const k of ['radarCustomTheme','radarPreset','radarColorMode','radarAccent','radarDensity'])delete r.dataset[k];Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');window.r347Start();},tokens(pref));
    assert.equal((await p.evaluate(()=>window.r347State())).count,1);
    await p.locator('#mc117-mono').click();assert.equal((await p.evaluate(()=>window.r347State())).count,2);await p.locator('#mc117-fmp').click();
    let st=await p.evaluate(()=>window.r347State());assert.equal(st.mode,'lista');assert.equal(st.count,3);assert.ok(st.items.every(x=>x.prepared===''&&x.name&&!x.nativeVisible),name+' '+JSON.stringify(st));
    assert.equal(st.items[0].code,'SIART 5204');assert.match(st.items[0].name,/Petrobras/);assert.match(st.items[0].ratio,/413,74%/);
    assert.equal(st.items[0].category,name==='classic'?'Fundos Mútuos de Privatização':'FUNDOS MUTUOS DE PRIVATIZACAO');
    await p.locator('#mc117-mono').click();await p.locator('#mc117-fmp').click();assert.equal((await p.evaluate(()=>window.r347State())).count,1);
    await p.locator('#r347Mode').click();await p.locator('#mc117-mono').click();await p.locator('#mc117-fmp').click();
    st=await p.evaluate(()=>window.r347State());assert.equal(st.mode,'cards');assert.equal(st.count,3);assert.ok(st.items.every(x=>x.prepared===''&&!x.name&&x.nativeVisible),name+' '+JSON.stringify(st));
    console.log('R347 FMP and mono exclusion preserves list/cards',name,'PASS');
   }
   await p.close();
  }
  // R334 — real mobile list header and metric adapter, same-period CDI in every theme.
  {
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-fundos"><select id="sort"><option value="base">Padrão</option><option value="dia_asc">Dia</option><option value="dia_desc">Dia ↓</option><option value="mes_desc">Mês</option><option value="mes_asc">Mês ↑</option><option value="ano_asc">Ano</option><option value="ano_desc">Ano ↓</option><option value="m12_desc">12M</option><option value="m12_asc">12M ↑</option><option value="cdi_desc">CDI</option><option value="cdi_asc">CDI ↑</option><option value="app:asc">Aplicação</option><option value="app:desc">Aplicação ↓</option></select><div class="r256-context" data-route="catalogo"><button>CVM · Cotas até 23/12/2026</button></div><div id="mobileFundCards" data-mc120-list><article class="fund-card-mobile-v26"><div class="fund-card-perf-short-v68"><span><strong data-mc862-sign="pos">+0,04%</strong></span><span><strong data-mc862-sign="neg">−0,20%</strong></span><span><strong data-mc862-sign="pos">+11,00%</strong></span></div><div class="fund-card-perf-highlight-v68"><span><strong data-mc862-sign="pos">+12,00%</strong></span><span class="cdi"><strong>999,99%</strong></span></div></article></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const css of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mc121ListHead|mc120Row|mc868Dialog|r256-context/.test(s))])await p.addStyleTag({content:css});
   const sortSource=catalogSource.slice(catalogSource.indexOf('function mc868Mode('),catalogSource.indexOf('function mc868Label('));
   const keySource=catalogSource.slice(catalogSource.indexOf('function mc121Keys('),catalogSource.indexOf('// R297'));
   const adapter=catalogSource.slice(catalogSource.indexOf('function mc121Header('),catalogSource.indexOf('// R136'));
   const periodSource=catalogSource.slice(catalogSource.indexOf('// R335 — direct period'),catalogSource.indexOf('// R334 — second numeric column'));
   const eventSource=catalogSource.slice(catalogSource.indexOf('function change(el,value)'),catalogSource.indexOf('function open(value)'))+catalogSource.slice(catalogSource.indexOf('function mc120SetAttr('),catalogSource.indexOf('function mc120Mount('));
   const modalSource=catalogSource.match(/const mc868Metrics=[^;]+;/)[0]+catalogSource.slice(catalogSource.indexOf('function mc868Button('),catalogSource.indexOf('function mc868SyncMenus('));
   await p.addScriptTag({content:`const fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),root=document.documentElement,mq={matches:true},sort=document.getElementById('sort'),cards=document.getElementById('mobileFundCards');let mc121Head=null,mc122Shift=0,mc120Mode='lista';function mc122ScheduleSticky(){}function r257Minimum(){return 'R$ 100,00'}function rowFor(){return {row:{valid:true}}}function v927CdiRatio(row,period){return row.valid?({dia:80.1234,mes:-20.789,ano:90.5,'12m':99.125})[period]:null}`+sortSource+keySource+adapter+periodSource+eventSource+modalSource+`
    function active(){return true;}function schedule(){}let mc120Expanded=null,mc868Dialog=null,mc868Invoker=null;
    window.r336Open=(value,mode='lista')=>{window.r335Start(value,mode);mc868Open(sort,sort,'Ordenar fundos');};
    let sortEvents=0;
    sort.addEventListener('change',()=>{sortEvents++;window.testR334(sort.value);mc335PeriodSync(true);});
    window.r335Start=(value,mode='lista',ready=true)=>{mc120Mode=mode;sort.value=value;mc121Header();mc335PeriodSync(ready);sortEvents=0;};
    window.r335State=()=>({sort:sort.value,sortEvents,selected:[...mc335Periods.querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.period),hidden:mc335Periods.hidden,position:mc335Periods.nextElementSibling===mc121Head,geometry:[...mc335Periods.children].map(b=>({width:b.getBoundingClientRect().width,height:b.getBoundingClientRect().height,bg:getComputedStyle(b.firstElementChild).backgroundColor,color:getComputedStyle(b.firstElementChild).color}))});
    window.testR334=(mode,valid=true,noReturn=false)=>{sort.value=mode;mc121Header();const card=cards.querySelector('article');card.querySelector('.fund-card-perf-short-v68>span:first-child>strong').textContent=noReturn?'—':'+0,04%';const m=mc120Metrics(card,{valid});const old=card.querySelector('.mc120Row');old?.remove();const sample=document.createElement('div');sample.className='mc120Row';sample.innerHTML='<span>Fundo teste</span>'+m.primary.map(x=>'<span class="mc120Metric"><strong class="mc120-'+x.sign+'">'+x.value+'</strong></span>').join('')+'<span>›</span>';card.prepend(sample);const n=mc121Head.children[2],css=getComputedStyle(sample.querySelector('.mc120-neutral:last-child'));return {m,label:n.textContent,tag:n.tagName,headOverflow:mc121Head.scrollWidth>mc121Head.clientWidth+1};};
   `});
   for(const [name,pref] of presets){
    const {props,dataset}=tokens(pref);await p.evaluate(({props,dataset})=>{for(const [k,v] of Object.entries(props))document.documentElement.style.setProperty(k,v);Object.assign(document.documentElement.dataset,dataset);},{props,dataset});
    for(const [mode,first,wanted,head,tag] of [['dia_asc','+0,04%','80,12%','% CDI','SPAN'],['mes_desc','−0,20%','-20,79%','% CDI','SPAN'],['ano_asc','+11,00%','90,50%','% CDI','SPAN'],['m12_desc','+12,00%','99,13%','% CDI','BUTTON'],['cdi_desc','+12,00%','99,13%','% CDI ↓','BUTTON'],['base','+12,00%','99,13%','% CDI','BUTTON'],['app:asc','R$ 100,00','99,13%','% CDI 12M','BUTTON']]){
     const info=await p.evaluate(mode=>window.testR334(mode),mode);
     assert.equal(info.m.primary[0].value,first);assert.equal(info.m.primary[1].value,wanted);assert.equal(info.m.primary[1].sign,'neutral');assert.equal(info.label,head);assert.equal(info.tag,tag);assert.equal(info.headOverflow,false);
    }
    assert.equal((await p.evaluate(()=>window.testR334('dia_asc',false))).m.primary[1].value,'—');
    assert.equal((await p.evaluate(()=>window.testR334('dia_asc',true,true))).m.primary[1].value,'—');
    console.log('R334 CDI same-period, missing data and header',name,'PASS');
    await p.evaluate(()=>window.r335Start('mes_desc'));
    const quick=p.locator('#mc335Periods');
    await quick.waitFor({state:'visible'});
    const first=await p.evaluate(()=>window.r335State());
    assert.deepEqual(first.selected,['mes']);assert.ok(first.position);assert.equal(first.geometry.length,4);
    const rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
    assert.ok(first.geometry.every(g=>g.height>=44&&Math.abs(g.width-first.geometry[0].width)<1));
    assert.equal(first.geometry[1].bg,rgb(props['--radar-primary']));assert.equal(first.geometry[1].color,rgb(props['--radar-primary-ink']));
    assert.equal(first.geometry[0].bg,rgb(props['--radar-control']));
    for(const period of ['dia','ano','m12','mes']){
     await quick.locator('[data-period="'+period+'"]').click();
     const state=await p.evaluate(()=>window.r335State());assert.equal(state.sort,period+'_desc');assert.deepEqual(state.selected,[period]);
    }
    assert.equal((await p.evaluate(()=>window.r335State())).sortEvents,4);
    await quick.locator('[data-period=mes]').click();assert.equal((await p.evaluate(()=>window.r335State())).sortEvents,4);
    await p.evaluate(()=>window.r335Start('ano_asc'));await quick.locator('[data-period=dia]').click();
    assert.equal((await p.evaluate(()=>window.r335State())).sort,'dia_asc');
    await p.evaluate(()=>window.r335Start('app:asc'));assert.deepEqual((await p.evaluate(()=>window.r335State())).selected,[]);
    await quick.locator('[data-period=m12]').click();assert.equal((await p.evaluate(()=>window.r335State())).sort,'m12_asc');
    await p.evaluate(()=>window.r335Start('base'));assert.deepEqual((await p.evaluate(()=>window.r335State())).selected,['m12']);assert.equal((await p.evaluate(()=>window.r335State())).sort,'base');
    await p.evaluate(()=>window.r335Start('cdi_desc'));assert.deepEqual((await p.evaluate(()=>window.r335State())).selected,['m12']);
    await p.evaluate(()=>window.r335Start('mes_desc','cards'));assert.equal(await quick.isVisible(),false);
    await p.evaluate(()=>window.r335Start('mes_desc','lista',false));assert.equal(await quick.isVisible(),false);
    console.log('R335 immediate period shortcuts, direction, geometry and themes',name,'PASS');
    await p.evaluate(()=>window.r335Start('mes_desc'));
    const header=p.locator('#mc121ListHead button[data-metric=mes]');
    assert.equal(await header.locator('.mc336-sort-arrow').textContent(),'↓');
    await header.click();assert.equal(await header.locator('.mc336-sort-arrow').textContent(),'↑');assert.equal((await p.evaluate(()=>window.r335State())).sort,'mes_asc');
    assert.equal(await p.locator('#mc335Periods').evaluate(e=>getComputedStyle(e).marginBottom),'2px');
    assert.equal(await p.locator('.r256-context').evaluate(e=>getComputedStyle(e).marginBottom),'0px');
    await p.evaluate(()=>window.r336Open('mes_desc'));
    const modal=p.locator('#mc868Dialog');await modal.waitFor({state:'visible'});
    assert.equal(await modal.locator('.mc868-body button').count(),4);
    assert.equal(await modal.locator('.mc868-body button[aria-pressed=true]').textContent(),'Rentab. · Mês');
    await modal.getByRole('button',{name:'Menor para maior'}).click();await modal.getByRole('button',{name:'Aplicar',exact:true}).click();
    await modal.waitFor({state:'hidden'});assert.equal((await p.evaluate(()=>window.r335State())).sort,'mes_asc');
    await p.evaluate(()=>window.r336Open('mes_desc'));await modal.getByRole('button',{name:'Padrão do catálogo'}).click();assert.equal(await modal.locator('.mc870-direction').isVisible(),false);
    await modal.getByRole('button',{name:'Aplicar',exact:true}).click();await modal.waitFor({state:'hidden'});
    assert.equal((await p.evaluate(()=>window.r335State())).sort,'base');
    await p.evaluate(()=>window.r336Open('m12_desc','cards'));assert.equal(await modal.locator('.mc868-body button').count(),7);
    await modal.getByRole('button',{name:'Cancelar'}).click();await modal.waitFor({state:'hidden'});
    console.log('R336 compact sorting, arrow inversion, spacing and full card sorting',name,'PASS');
   }
   await p.close();
  }

  // R338 — real pager function and Copom selectors/metrics against legacy CSS.
  const pagerSource=fs.readFileSync('mobile-catalog-v932862.js','utf8');
  const pagerFn=pagerSource.slice(pagerSource.indexOf('function mc870SyncPagination(){'),pagerSource.indexOf('let mc137SearchOriginal='));
  const r338Inline=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/cp138-metric|cp180-year|mc870Pager|mc121PageControl|r109-selic-nav|econ-dash-range-v378|radarMarketDatesR243|rates-summary-v167|cdi109Grid/.test(s));
  for(const width of [320,360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-fundos"><div class="pagination-row" data-r149-footer><span id="resultInfo">Resultado: 210 fundos encontrados · exibindo 1–25</span><div id="mc121PageControl"><span>Por página</span><select hidden aria-label="Fundos por página"><option>25</option><option>50</option></select><button type="button" class="r345-page-size">25</button></div><div id="pageBtns"></div></div></section><section id="sec-mercado"><div class="rates-reference-v167 rates-executive-v255"><div class="rates-summary-v167"><article class="rate-summary-card-v167 selic-summary-v167"><span>Meta Selic</span><div class="rate-summary-value-v167"><strong id="mc-selic">13,75%</strong><em>a.a.</em></div><small>Vigente desde <b>17/09/2026</b></small></article><article class="rate-summary-card-v167 cdi-summary-v167"><span>CDI anualizado</span><div class="rate-summary-value-v167"><strong id="mc-cdi">13,65%</strong><em>a.a.</em></div><small>No ano: +13,74%</small></article></div><div id="cdiYearHistory"><div id="cdiMonthCarouselV322"><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">JAN</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">FEV</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">MAR</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">ABR</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">MAI</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">JUN</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">JUL</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">AGO</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">SET</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  "><span class="cdi-month-kicker-v322">OUT</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322  neg"><span class="cdi-month-kicker-v322">NOV</span><strong class="cdi-month-value-v322">−0,97%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article><article class="cdi-month-card-v322 is-current "><span class="cdi-month-kicker-v322">DEZ · parcial</span><strong class="cdi-month-value-v322">+0,87%</strong><small class="cdi-month-accum-v322">Ano +13,74%</small></article></div></div><div id="copom109Panel" data-r279-closed><div class="cp138-top"><div class="cp180-year" role="group" aria-label="Ano das decisões do Copom"><button data-year="2025" aria-pressed="false">2025</button><button data-year="2026" aria-pressed="true">2026</button><button data-year="2027" aria-pressed="false">2027</button></div><span class="cp138-progress">8 de 8 decisões confirmadas</span></div><div class="cp138-summary"><div class="cp138-metric cut"><span>Cortes</span><strong>5</strong><small>−1,25 p.p.</small><span class="cp139-share">62,5%</span></div><div class="cp138-metric hold"><span>Manutenções</span><strong>3</strong><small>0,00 p.p.</small><span class="cp139-share">37,5%</span></div><div class="cp138-metric hike r279-zero"><span>Altas</span><strong>0</strong><small>0,00 p.p.</small><span class="cp139-share">0%</span></div></div><div class="cp138-bar"><i class="cut"></i><i class="hold"></i></div><div class="cp138-rates"><div class="cp138-metric"><span>Selic inicial</span><strong>15,00%</strong></div><div class="cp138-metric"><span>Selic final</span><strong>13,75%</strong></div><div class="cp138-metric cut"><span>Variação no ano</span><strong>−1,25 p.p.</strong></div></div><div class="r109-copom-nav"><button>‹</button><span>7–8 de 8</span><button disabled>›</button></div></div></div></section><section id="sec-graficos" hidden><article id="mobileSelicV400"><div class="econ-dash-range-v378" role="group"><button data-dash-range="ytd" aria-pressed="false">Ano atual</button><button data-dash-range="36" aria-pressed="false">3 anos</button><button data-dash-range="60" aria-pressed="false">5 anos</button><button data-dash-range="120" aria-pressed="true">10 anos</button><button data-dash-range="all" aria-pressed="false">Histórico</button></div><div id="selic109Chart"><div class="r109-selic-nav"><button>‹</button><div id="selic109Read">13,75%</div><button disabled>›</button></div></div></article></section><details id="radarMarketDatesR243" hidden><summary>Datas e fontes</summary><p>Referências</p></details></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});for(const content of [...cssFiles,...r338Inline])await p.addStyleTag({content});
   const semantics=index.slice(index.indexOf('function semantics138(on)'),index.indexOf('function copomModel138('));
   await p.addScriptTag({content:'var ratesLabels138=new Map(),copomYear138=2026,copomAgendaOnlyR388=false;function byId(id){return document.getElementById(id)};'+semantics+';window.r339Labels=semantics138;'});
   await p.addScriptTag({content:`const $=id=>document.getElementById(id),active=()=>true,copyOriginals=new Map(),mobileCopy=(el,txt)=>el.textContent=txt,root=document.documentElement,mc120SetAttr=(el,k,v)=>{if(el.getAttribute(k)!==v)el.setAttribute(k,v)};root.dataset.r332CatalogData='ready';let filtered=Array(210).fill({}),currentPage=1,perPage=25,mc870Pager;window.changeFundPageV168=()=>{};function mc156ChangePage(n){currentPage=n;mc870SyncPagination()} `+pagerFn+`;window.r338Set=(n,size,page)=>{filtered=Array(n).fill({});perPage=size;currentPage=page;mc870SyncPagination()};`});
   // R340: invoke both actual legacy writers and the actual monthly renderer.
   for(const file of ['app-previa-financeira-v932-9-5.js','app-v932-8-31-executive.js']){
    const src=fs.readFileSync(file,'utf8'),start=src.indexOf('(function forceRatesGridV319(){'),end=src.indexOf('(function copomCarouselV321(){',start);
    assert.ok(start>=0&&end>start);await p.addScriptTag({content:src.slice(start,end)});
   }
   const cdiFn=index.slice(index.indexOf('var cdiYearR414=null;'),index.indexOf('// V932.8.138'));
   await p.evaluate(()=>{window._dataKeyHojeLocal=()=> '2026-12-29';window.__radarPeekMarketR358=()=>({cards:{cdi:{historico:Array.from({length:12},(_,i)=>({key:'2026-'+String(i+1).padStart(2,'0'),valor:(1.1374**(1/12)-1)*100})),parcial_ref:'dez/2026',mes_ref:'nov/2026'}}});});
   await p.addScriptTag({content:'function make(tag,cls,txt){const e=document.createElement(tag);e.className=cls||"";if(txt!=null)e.textContent=txt;return e}function txt(el,s){return el.querySelector(s)?.textContent.trim()||""}function setOriginal(el,on){el.hidden=on}var cdiExpanded393=false;'+cdiFn+';cdi();'});
   for(const [name,pref] of presets){
    await p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');r.dataset.v875View='catalogo';document.querySelector('#sec-fundos').hidden=false;document.querySelector('#sec-mercado').hidden=true;document.querySelector('#sec-graficos').hidden=true;document.querySelector('#radarMarketDatesR243').hidden=true;window.r339Labels(false);window.r338Set(210,25,1);},tokens(pref));
    const pager=p.locator('#mc870Pager');await pager.waitFor({state:'visible'});
    assert.equal(await pager.locator('[aria-current=page]').textContent(),'Página 1 de 9');
    const g=await pager.evaluate(e=>{const rect=n=>n.getBoundingClientRect();return {overflow:e.scrollWidth>e.clientWidth+1,current:rect(e.querySelector('[aria-current=page]')).width,buttons:[...e.querySelectorAll('button')].map(b=>({width:rect(b).width,height:rect(b).height,opacity:getComputedStyle(b).opacity,disabled:b.disabled})),labelOpacity:getComputedStyle(document.querySelector('#mc121PageControl')).opacity,triggerOpacity:getComputedStyle(document.querySelector('#mc121PageControl .r345-page-size')).opacity,triggerHeight:rect(document.querySelector('#mc121PageControl .r345-page-size')).height,selectHidden:getComputedStyle(document.querySelector('#mc121PageControl select')).display==='none',currentBackground:getComputedStyle(e.querySelector('[aria-current=page]')).backgroundColor};});
    assert.ok(!g.overflow&&g.current>=70&&g.buttons.every(b=>b.width>=44&&b.height>=44&&(b.disabled||b.opacity==='1'))&&g.labelOpacity==='1'&&g.triggerOpacity==='1'&&g.triggerHeight>=44&&g.selectHidden&&g.currentBackground==='rgba(0, 0, 0, 0)',JSON.stringify({name,width,g}));
    await pager.getByRole('button',{name:'Próxima página'}).click();assert.equal(await pager.locator('[aria-current=page]').textContent(),'Página 2 de 9');
    await pager.getByRole('button',{name:'Última página'}).click();assert.equal(await pager.locator('[aria-current=page]').textContent(),'Página 9 de 9');assert.ok(await pager.getByRole('button',{name:'Próxima página'}).isDisabled());
    await p.evaluate(()=>window.r338Set(7,25,1));await pager.waitFor({state:'hidden'});assert.equal(await pager.locator('button').count(),0);assert.ok(await p.locator('#mc121PageControl .r345-page-size').isVisible());
    await p.evaluate(()=>window.r338Set(1,25,1));await p.locator('#sec-fundos .pagination-row').waitFor({state:'hidden'});
    await p.evaluate(()=>window.r338Set(0,25,1));await pager.waitFor({state:'hidden'});
    await p.evaluate(()=>{document.documentElement.dataset.v875View='mercado';document.documentElement.dataset.v875Market='selic';document.querySelector('#sec-fundos').hidden=true;document.querySelector('#sec-mercado').hidden=false;document.querySelector('#sec-graficos').hidden=false;document.querySelector('#radarMarketDatesR243').hidden=false;window.r339Labels(true);});
    const stats=await p.locator('#copom109Panel').evaluate(e=>{
     const lum=a=>a.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
     const parse=s=>(s.match(/[\d.]+/g)||[]).map(Number),ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     const rect=n=>n.getBoundingClientRect(),read=(n,b)=>ratio(parse(getComputedStyle(n).color),parse(getComputedStyle(b).backgroundColor));
     const years=[...e.querySelectorAll('.cp180-year button')].map(b=>({w:rect(b).width,h:rect(b).height,contrast:ratio(parse(getComputedStyle(b).color),parse(getComputedStyle(b,'::before').backgroundColor)),face:rect(b).height-parseFloat(getComputedStyle(b,'::before').top)-parseFloat(getComputedStyle(b,'::before').bottom),opacity:getComputedStyle(b).opacity}));
     const cards=[...e.querySelectorAll('.cp138-summary>.cp138-metric')].map(b=>({w:rect(b).width,h:rect(b).height,overflow:b.scrollWidth>b.clientWidth+1,contrast:[...b.children].map(n=>read(n,b)),text:b.textContent,divider:getComputedStyle(b.querySelector('.cp139-share')).borderTopWidth,weight:getComputedStyle(b.querySelector('strong')).fontWeight}));
     return {years,cards,overflow:e.scrollWidth>e.clientWidth+1};
    });
    assert.ok(!stats.overflow&&stats.years.every(b=>b.w>0&&b.h>=44&&Math.abs(b.face-34)<=1&&b.contrast>=4.5&&b.opacity==='1')&&stats.cards.every(b=>!b.overflow&&b.divider==='1px'&&Number(b.weight)>=700&&b.contrast.every(v=>v>=4.5)&&Math.abs(b.h-stats.cards[0].h)<=1),JSON.stringify({name,width,stats}));
    const historical=p.locator('#mobileSelicV400 .econ-dash-range-v378');
    assert.deepEqual(await historical.locator('button').allTextContents(),['No ano','3A','5A','10A','Tudo']);
    assert.equal(await historical.locator('[data-dash-range="120"]').getAttribute('aria-label'),'10 anos');
    const compact=await p.evaluate(()=>{
     const btns=[...document.querySelectorAll('#mobileSelicV400 .econ-dash-range-v378>button')];
     const navs=[...document.querySelectorAll('.r109-copom-nav>button,.r109-selic-nav>button')];
     const size=b=>{const rect=b.getBoundingClientRect(),s=getComputedStyle(b),p=getComputedStyle(b,'::before');return {width:rect.width,height:rect.height,face:rect.height-parseFloat(p.top)-parseFloat(p.bottom),outer:s.borderTopWidth,inner:p.borderTopWidth,bg:s.backgroundColor,overflow:b.scrollWidth>b.clientWidth+1}};
     const history=document.querySelector('#mobileSelicV400'),dates=document.querySelector('#radarMarketDatesR243');
     return {btns:btns.map(size),navs:navs.map(size),gap:dates.getBoundingClientRect().top-history.getBoundingClientRect().bottom};
    });
    assert.ok(compact.btns.length===5&&compact.btns.every(b=>b.height===44&&Math.abs(b.face-34)<=1&&!b.overflow&&b.outer==='0px'&&b.inner==='1px')&&compact.navs.every(b=>b.width>=44&&b.height===44&&b.face===34&&b.outer==='0px'&&b.inner==='1px')&&compact.gap<=24,JSON.stringify({name,width,compact}));
    const metrics=await p.evaluate(()=>{
     const rect=e=>e.getBoundingClientRect(),rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number),lum=a=>a.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0),contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
     const read=e=>{const cs=getComputedStyle(e),bg=rgb(cs.backgroundColor);return {w:rect(e).width,h:rect(e).height,overflow:e.scrollWidth>e.clientWidth+1,ink:[...e.querySelectorAll('span,strong,em,small')].map(n=>contrast(rgb(getComputedStyle(n).color),bg)),inline:e.getAttribute('style')}};
     const top=document.querySelector('.rates-summary-v167');return {top:[...top.children].map(read),wrapStyle:top.getAttribute('style'),gap:getComputedStyle(top).gap};
    });
    assert.equal(metrics.top.length,2);
    assert.ok(!metrics.wrapStyle&&metrics.top.every(x=>!x.inline&&x.w>0&&!x.overflow&&x.ink.every(n=>n>=4.5))&&Math.abs(metrics.top[0].h-metrics.top[1].h)<=1&&metrics.gap==='4px',JSON.stringify({name,width,metrics}));
    await p.evaluate(()=>document.documentElement.setAttribute('data-market-r393',''));
    const cdi=p.locator('#cdi393Card');await p.addStyleTag({content:'table{display:none!important}'});assert.ok(await cdi.locator('#r395CdiTable').isVisible());assert.equal(await cdi.locator('.r395-cdi-row:not(.r395-cdi-head)').count(),12);assert.equal(await cdi.locator('.r395-cdi-row:not(.r395-cdi-head):not([hidden])').count(),6);
    assert.equal(await cdi.locator('.r393-partial').count(),1);assert.equal(await cdi.locator('[role=columnheader]').allTextContents().then(a=>a.join('|')),'Mês|Mensal|Acum.');
    assert.ok((await cdi.locator('.r395-cdi-row:not(.r395-cdi-head)').last().textContent()).includes('+13,74%'));
    assert.equal(await cdi.evaluate(e=>e.scrollWidth>e.clientWidth+1),false);
    const polish=await cdi.evaluate(e=>{const row=e.querySelector('.r395-cdi-row:not(.r395-cdi-head):not([hidden])'),badge=e.querySelector('.r393-partial'),head=e.querySelector('h3'),s=getComputedStyle(head);return {row:row.getBoundingClientRect().height,badgeGap:parseFloat(getComputedStyle(badge).marginInlineStart),titleOpacity:s.opacity,titleColor:s.color,expected:getComputedStyle(document.documentElement).getPropertyValue('--radar-text').trim()};});
    assert.ok(polish.row>=30&&polish.badgeGap>=4&&polish.titleOpacity==='1',JSON.stringify(polish));
    assert.equal(polish.titleColor,'rgb('+[1,3,5].map(i=>parseInt(polish.expected.slice(i,i+2),16)).join(', ')+')');

    await cdi.locator('.r393-more-cdi').evaluate(e=>e.click());assert.equal(await cdi.locator('.r395-cdi-row:not(.r395-cdi-head):not([hidden])').count(),12);
    await cdi.locator('.r393-more-cdi').evaluate(e=>e.click());assert.equal(await cdi.locator('.r395-cdi-row:not(.r395-cdi-head):not([hidden])').count(),6);
    const pickerBefore=await cdi.locator('.r416-year-trigger').evaluate(e=>e.getBoundingClientRect().right);
    await p.evaluate(()=>{window._dataKeyHojeLocal=()=> '2027-01-01';cdi();});
    assert.equal(await cdi.locator('.r416-year-trigger span').textContent(),'2026');
    assert.equal(await cdi.locator('select').count(),0);
    await cdi.locator('.r416-year-trigger').evaluate(e=>e.click());
    assert.equal(await cdi.locator('.r416-year-trigger').getAttribute('aria-expanded'),'true');
    assert.equal(await cdi.locator('.r416-year-option[aria-selected="true"]').textContent(),'2026');
    await p.keyboard.press('Escape');
    assert.equal(await cdi.locator('.r416-year-trigger').getAttribute('aria-expanded'),'false');

    assert.equal(await cdi.locator('.r414-cdi-note').first().isVisible(),false);
    await cdi.locator('.r416-year-trigger').evaluate(e=>e.click());await cdi.locator('.r416-year-option[data-year="2027"]').evaluate(e=>e.click());assert.match(await cdi.locator('.r393-cdi-body').textContent(),/CDI de 2027 aguardando divulgação/);
    await cdi.locator('.r416-year-trigger').evaluate(e=>e.click());await cdi.locator('.r416-year-option[data-year="2026"]').evaluate(e=>e.click());assert.equal(await cdi.locator('.r395-cdi-row:not(.r395-cdi-head):not([hidden])').count(),6);
    assert.ok(Math.abs(await cdi.locator('.r416-year-trigger').evaluate(e=>e.getBoundingClientRect().right)-pickerBefore)<2);
    assert.equal(await cdi.locator('.r393-more-cdi').textContent(),'Ver todos os meses');
    await p.evaluate(()=>{const orig=window.__radarPeekMarketR358;window.r415OldCdi=orig;window.__radarPeekMarketR358=()=>{const d=orig();d.cards.cdi.historico.push({key:'2023-06',valor:1},{key:'2023-07',valor:1});return d;};cdi();});
    await cdi.locator('.r416-year-trigger').evaluate(e=>e.click());await cdi.locator('.r416-year-option[data-year="2023"]').evaluate(e=>e.click());
    assert.match(await cdi.locator('.r414-cdi-note').first().textContent(),/disponível desde junho/);
    assert.equal(await cdi.locator('.r393-cdi-total').isVisible(),false);
    assert.ok(Math.abs(await cdi.locator('.r416-year-trigger').evaluate(e=>e.getBoundingClientRect().right)-pickerBefore)<2);
    await p.evaluate(()=>{window.__radarPeekMarketR358=window.r415OldCdi;});

    await p.evaluate(()=>{window._dataKeyHojeLocal=()=> '2026-12-29';cdiYearR414=null;cdi();});
    await p.evaluate(()=>document.documentElement.removeAttribute('data-market-r393'));
    console.log('R340 economic metric family and legacy writer stopped',name,width,'PASS');
    await p.evaluate(()=>window.r339Labels(false));
    assert.deepEqual(await historical.locator('button').allTextContents(),['Ano atual','3 anos','5 anos','10 anos','Histórico']);
    assert.equal(await historical.locator('[data-dash-range="120"]').getAttribute('aria-label'),null);
    console.log('R339 compact selectors, metric cards and navigation',name,width,'PASS');
   }
   await p.close();
  }
  // R333 — exercise native history with the actual mobile router and About dialog.
  {
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const html='<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="radar-app-release" content="1.0.0" data-revision="R333" data-date="2026-12-27"></head><body><button id="about">Sobre</button><button id="rankings">Rankings</button><button id="market">Mercado</button></body></html>';
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}));
   await p.goto('https://radar.test/');
   const controller=index.slice(index.indexOf('var mobileHistoryMq='),index.indexOf('var navId='));
   const about=foundation.slice(foundation.indexOf('function readReleaseR182('),foundation.indexOf('/* R221'));
   const sourceRoute=index.match(/window\.__openSourcesV932826=function\(mode\)\{[^\n]+/)[0];
   await p.addScriptTag({content:`
    var current='catalogo',sub='indicadores';
    window.__routesV932825={url:p=>'#'+p,resolve:h=>h? [h.slice(1)]:null};
    function navigate(page,market,mode){if(mode&&mode!=='initial'){mobileRemember();mobileStopRestore();}const changed=page!==current;current=page;document.body.dataset.route=page;if(mode)mobileNavigateHistory(mobileRoute(),mode,changed);}
    `+controller+';'+sourceRoute+';'+`
    const mq=mobileHistoryMq;let aboutDialog=null,aboutRequest=null,swipeStatus='Teste';
    `+about+`
    document.getElementById('about').onclick=openAboutR182;
    document.getElementById('rankings').onclick=()=>navigate('rankings',null,true);
    document.getElementById('market').onclick=()=>navigate('mercado',null,true);
    navigate('catalogo',null,'initial');
   `});
   await p.locator('#about').click();
   await p.waitForFunction(()=>history.state?.v932875?.overlay==='about'&&document.querySelector('#radarAboutR182')?.open);
   await p.locator('.ra182-sources').click();
   await p.waitForFunction(()=>location.hash==='#fontes'&&!document.querySelector('#radarAboutR182')?.open);
   await p.evaluate(()=>window.__mobileHistoryV932875.back());
   await p.waitForFunction(()=>location.hash==='#catalogo'&&history.state?.v932875?.overlay==='about'&&document.querySelector('#radarAboutR182')?.open);
   await p.evaluate(()=>history.forward());
   await p.waitForFunction(()=>location.hash==='#fontes'&&!document.querySelector('#radarAboutR182')?.open);
   await p.evaluate(()=>history.back());
   await p.waitForFunction(()=>document.querySelector('#radarAboutR182')?.open);
   await p.keyboard.press('Escape');
   await p.waitForFunction(()=>location.hash==='#catalogo'&&!history.state?.v932875?.overlay&&!document.querySelector('#radarAboutR182')?.open);
   await p.locator('#rankings').click();await p.locator('#market').click();
   await p.waitForFunction(()=>location.hash==='#mercado');
   await p.evaluate(()=>history.back());await p.waitForFunction(()=>location.hash==='#rankings'&&document.body.dataset.route==='rankings');
   await p.evaluate(()=>history.back());await p.waitForFunction(()=>location.hash==='#catalogo'&&document.body.dataset.route==='catalogo');
   await p.locator('#about').click();await p.locator('.ra182-close').click();
   await p.waitForFunction(()=>!history.state?.v932875?.overlay&&!document.querySelector('#radarAboutR182')?.open);
   console.log('R333 mobile native history, About, sources, back/forward and close PASS');await p.close();
  }
  // R331 — real appearance markup: geometry, semantic selection, persistence, interactions.
  const appearanceSource=foundation.slice(foundation.indexOf('function saveAppearance(){'),foundation.indexOf('const icon=p=>'));
  for(const [width,height] of [[320,640],[360,640],[390,844],[430,900]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.request().url()==='https://radar.test/'?r.fulfill({contentType:'text/html',body:'<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>'}):r.abort());
   await p.goto('https://radar.test/');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='catalogo';},originalClass);
   await p.addStyleTag({content:roleCss});
   for(const content of [...cssFiles,...[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/radarAppearanceR199/.test(s))])await p.addStyleTag({content});
   await p.addScriptTag({content:'const root=document.documentElement,mq={matches:true};function scheduleClassicColors(){}function syncClassicDiFrames(){}function syncClassicSigns(){}function refreshSemanticChart(){}'+core+';'+appearanceSource+';window.openTestAppearance=p=>{Object.assign(appearance,p);applyAppearance(true);openAppearance();}'});
   for(const [name,pref] of presets){
    await p.evaluate(pref=>window.openTestAppearance({...pref,density:'compact'}),pref);
    const dialog=p.locator('#radarAppearanceR199');await dialog.waitFor({state:'visible'});
    const info=await dialog.evaluate(d=>{
     const root=document.documentElement,body=d.querySelector('.radar-appearance-body'),foot=d.querySelector('footer'),header=d.querySelector('header');
     const r=e=>e.getBoundingClientRect(),selected=d.querySelector('[data-theme-preset][aria-pressed=true]'),css=getComputedStyle(d);
     return {modal:d.matches(':modal'),bg:css.backgroundColor,surface:getComputedStyle(root).getPropertyValue('--radar-surface').trim(),accent:getComputedStyle(root).getPropertyValue('--radar-accent').trim(),horizontalOverflow:body.scrollWidth>body.clientWidth+1,selected:selected?.dataset.themePreset||'custom',rows:[...d.querySelectorAll('[data-theme-preset]')].map(e=>({height:r(e).height,width:r(e).width,x:r(e).x,y:r(e).y,bg:getComputedStyle(e).backgroundColor,border:getComputedStyle(e).borderTopColor,check:getComputedStyle(e,'::after').color,outline:getComputedStyle(e).outlineWidth,labelFits:e.querySelector('.radar-theme-label').getBoundingClientRect().bottom<=r(e).bottom+1})),bodyScroll:body.scrollHeight>body.clientHeight,preview:d.querySelector('.radar-preview-details').open,custom:d.querySelector('.radar-theme-custom').open,header:r(header).bottom,bodyTop:r(body).top,footer:r(foot).top,bodyBottom:r(body).bottom,bottom:r(foot).bottom,viewport:innerHeight};
    });
    const rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
    assert.ok(info.modal);assert.equal(info.bg,rgb(info.surface));assert.equal(info.selected,name.startsWith('custom')?'custom':name);
    assert.equal(info.rows.length,5);assert.ok(info.rows.every(r=>r.height>=64&&r.height<=73&&Math.abs(r.height-info.rows[0].height)<1&&Math.abs(r.width-info.rows[0].width)<1&&r.bg===rgb(info.surface)&&r.labelFits),JSON.stringify(info));
    assert.ok(info.rows[0].x<info.rows[1].x&&info.rows[0].y===info.rows[1].y&&info.rows[2].y===info.rows[3].y&&info.rows[4].x===info.rows[0].x,JSON.stringify(info));
    const controls=await dialog.evaluate(d=>[...d.querySelectorAll('.radar-pref-segment>button,[data-done]')].map(e=>({touch:e.getBoundingClientRect().height,face:e.querySelector('.radar-pref-face').getBoundingClientRect().height,expected:e.hasAttribute('data-done')?36:34})));assert.ok(controls.every(c=>c.touch>=44&&c.face===c.expected),JSON.stringify(controls));
    assert.equal(info.horizontalOverflow,false);assert.equal(info.preview,false);assert.equal(info.custom,false);
    if(!name.startsWith('custom'))assert.equal(info.rows[presets.findIndex(([n])=>n===name)].border,rgb(info.accent));
    assert.ok(info.header<=info.bodyTop+1&&info.bodyBottom<=info.footer+1&&info.bottom<=info.viewport+1,JSON.stringify(info));
    await dialog.locator('.radar-preview-details summary').click();
    assert.equal(await dialog.locator('.radar-preview-details').evaluate(d=>d.open),true);
    await dialog.locator('.radar-preview-details summary').click();
    assert.equal(await dialog.locator('.radar-preview-details').evaluate(d=>d.open),false);
    await dialog.locator('.radar-theme-custom summary').click();
    assert.ok(await dialog.locator('.radar-theme-custom').evaluate(d=>d.open));
    await dialog.locator('.radar-theme-custom summary').click();
    await dialog.locator('[data-density=wide]').click();
    assert.equal(await dialog.locator('[data-density=wide]').getAttribute('aria-pressed'),'true');
    await dialog.locator('[data-catalog=lista]').click();
    assert.equal(await dialog.locator('[data-catalog=lista]').getAttribute('aria-pressed'),'true');
    await dialog.locator('[data-theme-preset=modern]').click();
    assert.equal(await dialog.locator('[data-theme-preset=modern]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('radar-mobile-appearance-v1'))),{base:'sapphire',surface:'sapphire',accent:'sapphire',density:'wide'});
    await dialog.locator('[data-reset]').click();
    assert.equal(await dialog.locator('[data-theme-preset=original]').getAttribute('aria-pressed'),'true');
    assert.equal(await dialog.locator('[data-density=balanced]').getAttribute('aria-pressed'),'true');
    assert.equal(await dialog.locator('[data-catalog=cards]').getAttribute('aria-pressed'),'true');
    const visibleFooter=await dialog.locator('footer').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1);assert.ok(visibleFooter);
    await dialog.locator('[data-done]').click();await dialog.waitFor({state:'hidden'});
    console.log('appearance sheet',name,width,height,'PASS');
   }
   await p.close();
  }

  // R354 — geometry contract for Market across real theme tokens and narrow screens.
  // Isolated markup exercises the shared layer; other fixtures above exercise legacy cascades.
  const marketGeometry=index.match(/<style id="radar-mobile-geometry-r320">([\s\S]*?)<\/style>/)[1];
  const marketControls='<div id="v875-market-menu"><div class="v875-market-bar"><button aria-pressed="true">Resumo</button><button>Comparar índices</button></div></div><div id="v932812RateNav"><div class="v932812-subtabs"><button>Selic e CDI</button><button>Poupança</button></div></div><div id="monthlyIndicatorsV445"><div class="monthly-indicators-tabs-v445"><button aria-pressed="true">Mês</button><button>12M</button></div></div><div id="compareRangesV932851"><button>12M</button></div><div id="v932812InflationRange"><button>12M</button></div><div class="fx-controls"><button>24M</button></div><div class="econ-dash-range-v378"><button>10A</button></div><div class="gold-chart-ranges-v865"><button>Histórico</button></div>';
  const marketCards='<section id="monthlyIndicatorsSummaryV445"><article><strong>+14,14%</strong></article></section><section id="monthlyComparisonChartV580"><h4 id="monthlyComparisonTitleV580">Comparação de indicadores</h4></section><section class="rates-reference-v167"><h3 id="ratesReferenceTitleV167">Taxas vigentes</h3></section><article id="mobileSelicV400"><div class="selic-kpi-focus-card-v415"><strong>13,75%</strong></div></article><section id="poupDesktopExecutiveV741"><dl class="sv-kpis"><div><dt>No mês</dt><dd>1,01%</dd></div></dl></section><article id="diFuturoV719">Curva de juros</article><article id="mobileIpcaMensalV400">Inflação</article><section id="inflationOverviewV932856"><div class="iv56-kpis"><div><strong>4,82%</strong></div></div></section><aside id="ipca15PreviewV712">IPCA-15</aside><section id="fxDeskV932853"><section class="fx-block">Câmbio e ouro</section></section><section id="focus115Panel">Focus</section>';
  for(const width of [320,390,430,1200]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:width<820,hasTouch:width<820});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage">'+marketControls+marketCards+'</main></body></html>');
   await p.addStyleTag({content:'@layer radarMobileGeometryR316, radarClassicR315, radarMobileDesignR309;'+marketGeometry});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset,name})=>{
     const root=document.documentElement;Object.assign(root.dataset,dataset);root.dataset.v875View='mercado';root.setAttribute('data-mobile-foundation-v932860','');for(const [k,v] of Object.entries(props))root.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s), c=e=>getComputedStyle(e),rgb=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
     return {touch:[...document.querySelectorAll('button')].map(e=>({height:e.getBoundingClientRect().height,top:getComputedStyle(e,'::before').top,radius:getComputedStyle(e,'::before').borderRadius})),cards:[...document.querySelectorAll('#v877-stage>section,#v877-stage>article,#v877-stage>aside,#fxDeskV932853 .fx-block')].filter(e=>e.id!=='fxDeskV932853').map(e=>({radius:c(e).borderRadius,bg:c(e).backgroundColor,pad:c(e).paddingTop})),value:c(q('#mobileSelicV400 strong')).fontSize,metric:c(q('.selic-kpi-focus-card-v415')).borderRadius,surface:rgb(props['--radar-surface']),selected:getComputedStyle(q('#v875-market-menu button'),'::before').backgroundColor,expected:rgb(name==='classic'?props['--radar-primary']:props['--radar-accent-soft']),overflow:document.documentElement.scrollWidth>innerWidth+1};
    },{...tokens(pref),name});
    if(width<820){
     assert.ok(state.touch.every(e=>e.height>=44&&e.top==='5px'&&e.radius==='8px'),JSON.stringify({name,width,state}));
     assert.ok(state.cards.every(e=>e.radius==='12px'&&e.bg===state.surface&&e.pad===(width<359?'8px':'10px')),JSON.stringify({name,width,state}));
     assert.equal(state.value,'16px');assert.equal(state.metric,'8px');assert.equal(state.selected,state.expected);assert.equal(state.overflow,false);
    }else{assert.ok(state.cards.every(e=>e.radius!=='12px'));assert.ok(state.touch.every(e=>e.radius!=='8px'));}
   }
   await p.close();
   console.log('R354 market geometry, semantic surface, desktop guard',width,'PASS');
  }

  // R355 — actual Savings nesting, old desktop-origin rules and the real DI bridge.
  const savingsMarkup=index.match(/<section aria-labelledby="savingsReferenceTitleV167" class="market-reference-block-v167 savings-reference-v167[^>]*>[\s\S]*?<\/section><\/div>/)[0]+'</section>';
  const savingsLegacy=index.match(/<style id="v932824-market-stable">([\s\S]*?)<\/style>/)[1];
  const diCss=vm.runInNewContext(foundation.match(/const classicDiCss=("[^\n]*");/)[1]);
  for(const width of [320,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-mercado">'+savingsMarkup+'</section></main></body></html>');
   await p.addStyleTag({content:roleCss});await p.addStyleTag({content:savingsLegacy});await p.addStyleTag({content:marketGeometry});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset,cls})=>{
     const r=document.documentElement;r.className=cls;Object.assign(r.dataset,dataset);r.dataset.v875View='mercado';r.dataset.v875Market='poupanca';r.setAttribute('data-mobile-foundation-v932860','');for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),c=e=>getComputedStyle(e),b=e=>e.getBoundingClientRect();const cards=[...q('.sv-kpis').children],actions=[...q('.sv-actions').children],outer=q('.savings-reference-v167'),inner=q('#poupDesktopExecutiveV741');
     return {outer:c(outer).borderTopWidth,inner:c(inner).borderTopWidth,pad:c(inner).paddingTop,head:c(q('.sv-head')).paddingTop,metrics:cards.map(e=>({x:b(e).x,y:b(e).y,w:b(e).width,overflow:e.scrollWidth>e.clientWidth+1})),actions:actions.map(e=>({x:b(e).x,y:b(e).y,w:b(e).width,h:b(e).height})),hidden:c(q('#poupRulesPanelV741')).display,overflow:r.scrollWidth>innerWidth+1};
    },{...tokens(pref),cls:originalClass});
    assert.equal(state.outer,'1px');assert.equal(state.inner,'0px');assert.equal(state.pad,'0px');assert.equal(state.head,'0px');
    assert.ok(state.metrics[0].y===state.metrics[1].y&&state.metrics[0].x<state.metrics[1].x&&state.metrics[2].w>state.metrics[0].w&&state.metrics.every(e=>!e.overflow),JSON.stringify({name,width,state}));
    assert.ok(state.actions[0].y===state.actions[1].y&&Math.abs(state.actions[0].w-state.actions[1].w)<1&&state.actions.every(e=>e.h>=44),JSON.stringify({name,width,state}));
    assert.equal(state.hidden,'none');assert.equal(state.overflow,false);
   }
   await p.close();
  }
  const dp=await browser.newPage();await dp.setContent('<main id="widget" class="widget"><div class="legend"><span><i style="background:#69b7ff"></i><strong>Atual</strong> 23/12/2026</span></div></main>');
  await dp.addStyleTag({content:'.legend strong{color:#e9f2fb}.legend i{width:16px;height:3px;display:inline-block}'+diCss});
  assert.equal(await dp.locator('.legend strong').evaluate(e=>getComputedStyle(e).color),'rgb(31, 47, 70)');
  assert.equal(await dp.locator('.legend i').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(105, 183, 255)');
  await dp.close();
  console.log('R355 nested savings, all presets, DI legend/series contrast PASS');

  // R361 — actual mobile renderer, delayed official stored evidence and late legacy CSS.
  // The fixture deliberately starts without the December decision, which previously
  // changed the three summary cards after the official cache arrived.
  const firstPaint361=index.match(/<style id="radar-market-first-paint-r359">([\s\S]*?)<\/style>/)[1];
  const rates361=index.match(/<script id="mobile-rates-v9328109-js">([\s\S]*?)<\/script>/)[1];
  const rateCss361=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(x=>x!==firstPaint361&&/cp138-rates|cdiYearHistoryTitle|r390-trajectory/.test(x));
  for(const width of [320,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><div id="v875-market-menu"><div class="v875-market-bar"><button data-v875-market="comparar" aria-pressed="false">Comparar índices</button><button data-v875-market="juros" aria-pressed="true">Juros e poupança</button><button data-v875-market="dolar" aria-pressed="false">Câmbio e ouro</button></div></div><div id="v932812RateNav"><div class="v932812-subtabs"><button data-v875-market="selic" aria-pressed="true">Selic e CDI</button><button data-v875-market="poupanca" aria-pressed="false">Poupança</button><button data-v875-market="curva" aria-pressed="false">Curva de juros</button></div></div><section id="sec-mercado"><div class="rates-reference-v167 rates-executive-v255"><div class="rates-summary-v167"><article class="rate-summary-card-v167"><span>Meta Selic</span><div class="rate-summary-value-v167"><strong>13,75%</strong><em>a.a.</em></div><small>Vigente desde 17/09/2026</small></article><article class="rate-summary-card-v167"><span>CDI anualizado</span><div class="rate-summary-value-v167"><strong>13,65%</strong><em>a.a.</em></div><small>No ano: +13,86%</small></article></div><div class="rates-detail-grid-v167"><section class="copom-compact-v167"><div class="reference-subhead-v167"><div><strong id="copomCompactTitleV167">Copom</strong></div></div><div id="copomLegacySlotR389"><div id="copomScrollHintV413">Deslize</div><div id="copomExecutiveSummaryV270" style="display:flex!important"><article>Legacy</article></div></div></section><section id="cdiYearHistory"><div class="reference-subhead-v167"><div><strong id="cdiYearHistoryTitle">CDI mensal 2026</strong></div></div><div id="cdiMonthCarouselV322"><article class="cdi-month-card-v322"><span class="cdi-month-kicker-v322">JAN</span><strong class="cdi-month-value-v322">+1,16%</strong><small class="cdi-month-accum-v322">Ano +1,16%</small></article></div></section></div></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.dataset.v875View='mercado';r.dataset.v875Market='selic';r.setAttribute('data-mobile-foundation-v932860','');},originalClass);
   await p.addStyleTag({content:firstPaint361});await p.evaluate(css=>{const style=document.createElement('style');style.textContent=css;document.head.prepend(style);},roleCss);
   for(const content of [...cssFiles,...rateCss361])await p.addStyleTag({content});
   const pref=presets.find(x=>x[0]==='classic')[1];
   const apply361=async pref=>p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');},tokens(pref));
   await apply361(pref);
   assert.equal(await p.locator('#copomLegacySlotR389').evaluate(e=>getComputedStyle(e).display),'none','legacy slot already hidden before renderer starts');
   assert.equal(await p.locator('#copomExecutiveSummaryV270').evaluate(e=>e.getClientRects().length),0,'no old cards on first paint');
   await p.evaluate(()=>{
    const dates=['2026-01-28','2026-03-18','2026-04-29','2026-06-17','2026-08-05','2026-09-16','2026-11-04','2026-12-09'];
    const rates=[15,14.75,14.5,14.25,14,13.75,13.75,13.75];
    const map=new Map([['2025-12-10',15],...dates.slice(0,-1).map((d,i)=>[d,rates[i]])]);
    window._dataKeyHojeLocal=()=> '2026-12-29';
    window.copomAgendaV932821=d=>d.startsWith('2026')?dates.map((decision,i)=>({num:i+1,short:decision,decision})):d.startsWith('2027')?[{num:1,short:'26–27 jan',decision:'2027-01-27'}]:[];
    window.copomRateV932821=d=>map.has(d)?{rate:map.get(d),source:'BCB'}:null;
    window.copomRefreshOfficialV932821=()=>{window.calls361=(window.calls361||0)+1;return new Promise(resolve=>{window.finish361=()=>{map.set(dates.at(-1),rates.at(-1));resolve();};});};
   });
   await p.addScriptTag({content:rates361});
   await p.waitForFunction(()=>typeof window.finish361==='function');
   assert.equal(await p.locator('#copom109Panel').count(),0,'no provisional Copom cards');
   assert.equal(await p.locator('#copomLegacySlotR389').evaluate(e=>getComputedStyle(e).display),'none');
   assert.equal(await p.locator('#copomExecutiveSummaryV270').evaluate(e=>e.getClientRects().length),0,'inline important must not reveal the old carousel');
   assert.equal(await p.locator('#copomScrollHintV413').evaluate(e=>e.getClientRects().length),0,'old swipe hint stays hidden');
   assert.equal(await p.locator('.copom-compact-v167 .reference-subhead-v167').evaluate(e=>getComputedStyle(e,'::after').content),'none','no premature swipe affordance');
   const titleStyle=()=>p.locator('#cdiYearHistoryTitle').evaluate(e=>({ink:getComputedStyle(e).color,expected:getComputedStyle(document.documentElement).getPropertyValue('--radar-text').trim(),opacity:getComputedStyle(e).opacity}));
   const hexRGB=h=>'rgb('+[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')+')';
   let titleState=await titleStyle();assert.equal(titleState.ink,hexRGB(titleState.expected));assert.equal(titleState.opacity,'1');
   await p.evaluate(()=>window.finish361());await p.waitForSelector('#copom109Panel .cp138-rates>.r390-trajectory');
   const navStyle=await p.evaluate(()=>{const a=document.querySelector('#v875-market-menu button[aria-pressed=true]'),b=document.querySelector('#v932812RateNav button[aria-pressed=true]');return {bg:getComputedStyle(a).backgroundColor,border:getComputedStyle(a).borderBottomWidth,before:getComputedStyle(a,'::before').display,segment:getComputedStyle(b).backgroundColor,surface:getComputedStyle(document.documentElement).getPropertyValue('--radar-surface').trim()};});
   assert.equal(navStyle.bg,'rgba(0, 0, 0, 0)');assert.equal(navStyle.border,'2px');assert.equal(navStyle.before,'none');assert.equal(navStyle.segment,hexRGB(navStyle.surface));

   assert.equal(await p.locator('#copom109Panel').evaluate(e=>e.previousElementSibling?.id),'copomLegacySlotR389','new panel mounts outside the hidden slot');
   await p.evaluate(()=>document.getElementById('copomExecutiveSummaryV270').style.setProperty('display','grid','important'));
   assert.equal(await p.locator('#copomExecutiveSummaryV270').evaluate(e=>e.getClientRects().length),0,'late legacy rewrite cannot leak');
   await p.evaluate(()=>document.getElementById('cdiYearHistory').style.setProperty('display','block','important'));
   assert.equal(await p.locator('#r395CdiLegacySlot').evaluate(e=>getComputedStyle(e).display),'none');assert.equal(await p.locator('#cdiYearHistory').evaluate(e=>e.getClientRects().length),0,'old CDI cannot reappear with inline important');
   const state=()=>p.locator('#copom109Panel').evaluate(e=>({closed:e.hasAttribute('data-r279-closed'),values:[...e.querySelectorAll('.cp138-rates strong')].map(n=>n.textContent),rects:[...e.querySelectorAll('.cp138-rates>.r390-trajectory')].map(n=>{const b=n.getBoundingClientRect();return [b.x,b.y,b.width,b.height]}),calls:window.calls361}));
   const first=await state();assert.equal(first.closed,true);assert.deepEqual(first.values,['15,00%','13,75%','−1,25 p.p.']);assert.equal(first.calls,1);
   assert.equal(first.rects.length,1);assert.ok(first.rects[0][2]>0);assert.equal(await p.locator('#copom109Panel .r390-stat').count(),3);assert.equal(await p.locator('#copom109Panel .cp139-share').count(),0);assert.equal(await p.locator('#copom109Panel .r390-next strong').textContent(),'26–27 jan 2027');
   await p.evaluate(()=>{window.card361=document.querySelector('.cp138-rates>.r390-trajectory');document.getElementById('copomExecutiveSummaryV270').textContent='Legacy refresh';});
   await p.addStyleTag({content:'html[data-radar-color-mode="light"] #cdiYearHistoryTitle{color:#f5f8ff!important;opacity:.2!important} #copom109Panel[data-r279-closed] .cp138-rates{grid-template-columns:1fr!important}'});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.deepEqual(await state(),first,'no remount or geometry change after legacy update');
   assert.ok(await p.evaluate(()=>window.card361===document.querySelector('.cp138-rates>.r390-trajectory')));
   for(const [name,pref] of presets){await apply361(pref);titleState=await titleStyle();assert.equal(titleState.ink,hexRGB(titleState.expected),name);assert.equal(titleState.opacity,'1');
    const compact=await p.locator('#copom109Panel').evaluate(e=>{const rates=e.querySelector('.r390-trajectory'),stats=[...e.querySelectorAll('.r390-stat')],grid=e.querySelector('.r109-copom-grid'),cards=[...grid.children],r=grid.getBoundingClientRect();return {overflow:e.scrollWidth>e.clientWidth+1,rates:rates.getBoundingClientRect().width,host:rates.parentElement.getBoundingClientRect().width,stats:stats.map(x=>({background:getComputedStyle(x).backgroundColor,overflow:x.scrollWidth>x.clientWidth+1})),meetings:cards.length,widths:cards.map(c=>c.getBoundingClientRect().width),scroll:grid.scrollWidth>grid.clientWidth,first:cards[0].getAttribute('aria-label'),third:cards[2].getBoundingClientRect().left<r.right&&cards[2].getBoundingClientRect().right>r.right,snap:getComputedStyle(grid).scrollSnapType,wrap:getComputedStyle(grid).flexWrap};});
    assert.ok(!compact.overflow&&Math.abs(compact.rates-compact.host)<=2&&compact.stats.every(x=>!x.overflow&&x.background==='rgba(0, 0, 0, 0)')&&compact.meetings===8&&compact.scroll&&compact.third&&compact.first==='8ª reunião'&&compact.snap.includes('mandatory')&&compact.wrap==='nowrap'&&compact.widths.every(w=>Math.abs(w-compact.widths[0])<=1),JSON.stringify({name,width,compact}));

   }
   const allButton=p.locator('#copom109Panel .r393-see-all');assert.equal(await allButton.textContent(),'Ver todas (8) ›');await allButton.evaluate(e=>e.click());assert.equal(await allButton.getAttribute('aria-expanded'),'true');assert.equal(await p.locator('#r393Meetings').evaluate(e=>getComputedStyle(e).display),'grid');await allButton.evaluate(e=>e.click());
   await p.locator('#copom109Panel .cp180-year button[data-year="2027"]').evaluate(e=>e.click());
   assert.equal(await p.locator('#copom109Panel .cp138-progress').evaluate(e=>getComputedStyle(e).display),'none');
   assert.equal(await p.locator('#copom109Panel .cp138-rates small').count(),0);
   assert.equal(await p.locator('#copom109Panel .cp138-rates .cp138-metric').first().locator('span').textContent(),'Selic inicial');
   assert.equal(await p.locator('#copom109Panel .r109-copom-card.future .cp138-kind').count(),0);
   assert.ok(await p.locator('#copom109Panel .r109-copom-card.future').first().evaluate(e=>e.getBoundingClientRect().height<=60));
   for(const [name,pref] of presets){
    await apply361(pref);
    const metrics=await p.evaluate(()=>{
     const els=[...document.querySelectorAll('.rates-summary-v167>.rate-summary-card-v167,#copom109Panel .cp138-rates>.cp138-metric')];
     return els.map(e=>{const s=getComputedStyle(e);const label=e.querySelector('span'),note=e.querySelector('small');return {padding:s.paddingTop,background:s.backgroundColor,align:getComputedStyle(label).textAlign,font:getComputedStyle(label).fontSize,overflow:e.scrollWidth>e.clientWidth+1||!!note&&note.scrollWidth>note.clientWidth+1,wrap:note?getComputedStyle(note).whiteSpace:'normal'};});
    });
    assert.equal(metrics.length,4);assert.ok(metrics.every(m=>m.padding===metrics[0].padding&&m.background===metrics[0].background&&m.font===metrics[0].font&&m.align==='left'&&!m.overflow&&m.wrap==='normal'),JSON.stringify({name,width,metrics}));
   }
   await p.setViewportSize({width:1100,height:820});
   assert.equal(await p.locator('#copomLegacySlotR389').evaluate(e=>getComputedStyle(e).display),'contents','desktop retains original box tree');
   await p.close();console.log('R389 Copom first paint, hidden legacy, desktop box tree and R363 metric contract',width,'PASS');
  }

  // R362 — real mobile SVG renderer with a staircase of six distinct rates,
  // duplicate daily/meeting records, long ranges and dense custom periods.
  for(const width of [320,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-graficos"><div id="mobileSelicV400"><div class="selic-kpis-focus-v415"><div class="is-current"><span>ATUAL</span><strong id="selicHojeResumo">—</strong><small id="selicHojeData">—</small></div><div><span id="selicMaxLabelV381">Máxima antiga</span><strong id="selicMaxResumo">—</strong><small id="selicMaxData">—</small></div></div><div id="econSparkSelicV367"></div></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.dataset.v875View='mercado';r.dataset.v875Market='selic';r.setAttribute('data-mobile-foundation-v932860','');},originalClass);
   await p.addStyleTag({content:firstPaint361});await p.evaluate(css=>{const style=document.createElement('style');style.textContent=css;document.head.prepend(style);},roleCss);
   await p.addStyleTag({content:'#selic109Chart svg{display:block;width:100%;height:auto} #selic109Chart{max-width:100%;padding:8px;box-sizing:border-box}'});
   await p.evaluate(()=>{
    window._dataKeyHojeLocal=()=> '2026-12-29';
    const rows=[['2026-01-01',15],['2026-01-28',15],['2026-03-18',14.75],['2026-04-29',14.5],['2026-06-17',14.25],['2026-08-05',14],['2026-09-16',13.75],['2026-12-09',13.75]].map(([d,_valor])=>({_dt:new Date(d+'T12:00:00'),_valor}));
    window.COPOM_OFFICIAL_V932821=new Map([['2026-03-18',14.75],['2026-04-29',14.5],['2026-06-17',14.25],['2026-08-05',14],['2026-09-16',13.75]]);
    window.__ECON_DASH_STATE_V378__={range:{selic:'ytd'},selicNorm:rows};
    window.econSelicVisibleRowsV381=r=>r;
    window.rows362=rows;
    window.nativeR395=0;window.econRenderTargetV378=function(){window.nativeR395++;document.getElementById('econSparkSelicV367').textContent='legacy';};
   });
   const apply=async pref=>p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');},tokens(pref));
   await apply(presets.find(x=>x[0]==='classic')[1]);
   await p.addScriptTag({content:rates361});
   await p.waitForSelector('#selic109Chart .r362-selic-rate-label');
   const readLabels=()=>p.locator('#selic109Chart svg').evaluate(svg=>{
    const labels=[...svg.querySelectorAll('.r362-selic-rate-label')].map(e=>{const b=e.getBBox(),s=getComputedStyle(e);return {label:e.textContent,x:b.x,y:b.y,w:b.width,h:b.height,fill:s.fill,opacity:s.opacity};});
    const theme=getComputedStyle(document.documentElement).getPropertyValue('--radar-text').trim();
    const ticks=[...svg.querySelectorAll('text[font-size="10"][text-anchor="end"]')].filter(e=>!e.classList.contains('r363-selic-axis')).map(e=>({value:Number(e.textContent.replace('%','').replace(',','.')),y:+e.getAttribute('y')-3})).sort((a,b)=>a.value-b.value);
    const lo=ticks[0],hi=ticks.at(-1),rateY=v=>lo.y+(v-lo.value)/(hi.value-lo.value)*(hi.y-lo.y);
    return {labels,theme,ticks,allAbove:labels.every(b=>b.y+b.h<rateY(Number(b.label.replace('%','').replace(',','.')))),overflow:labels.some(b=>b.x<41||b.x+b.w>311||b.y<hi.y-1||b.y+b.h>lo.y+1),overlap:labels.some((a,i)=>labels.slice(i+1).some(b=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y))};
   });
   let result=await readLabels();assert.deepEqual(result.labels.map(x=>x.label).sort(),['13,75%','14,00%','14,25%','14,50%','14,75%','15,00%']);assert.equal(result.overlap,false);assert.equal(result.overflow,false);
   // R368: all six annual rate labels must remain above their own plateau, with a half-point grid.
   assert.equal(result.allAbove,true);assert.deepEqual(result.ticks.map(x=>x.value),[13.5,14,14.5,15,15.5]);
   for(const [name,pref] of presets){await apply(pref);result=await readLabels();const expected='rgb('+[1,3,5].map(i=>parseInt(result.theme.slice(i,i+2),16)).join(', ')+')';assert.ok(result.labels.every(x=>x.fill===expected&&x.opacity==='1'),name);}
   assert.equal(await p.locator('#r395SelicLegacySlot').evaluate(e=>getComputedStyle(e).display),'none');
   assert.deepEqual(await p.locator('#r395SelicKpis strong').allTextContents(),['13,75%','15,00%','13,75%']);
   const stable=await p.evaluate(async()=>{const chart=document.querySelector('#selic109Chart svg'),metric=document.querySelector('#r395SelicKpis strong'),old=document.getElementById('selicHojeResumo'),legacy=document.getElementById('econSparkSelicV367');const initial=metric.textContent;for(let i=0;i<8;i++){old.textContent=i%2?'13,75% a.a.':'—';legacy.textContent='old '+i;legacy.style.setProperty('display','block','important');window.econRenderTargetV378('selic');await new Promise(r=>requestAnimationFrame(r));}await new Promise(r=>setTimeout(r,100));return {sameChart:chart===document.querySelector('#selic109Chart svg'),sameMetric:metric===document.querySelector('#r395SelicKpis strong'),value:metric.textContent,initial,native:window.nativeR395,old:old.textContent,oldVisible:legacy.getClientRects().length};});
   assert.deepEqual(stable,{sameChart:true,sameMetric:true,value:'13,75%',initial:'13,75%',native:0,old:'13,75% a.a.',oldVisible:0});
   const before=await p.locator('#selic109Read span').textContent();await p.locator('#selic109Chart button').first().evaluate(e=>e.click());assert.notEqual(await p.locator('#selic109Read span').textContent(),before);
   const setRange=async (range,dense)=>{await p.evaluate(({range,dense})=>{
    const s=window.__ECON_DASH_STATE_V378__;s.range.selic=range;window.COPOM_OFFICIAL_V932821=new Map();
    s.selicNorm=dense?Array.from({length:100},(_,i)=>({_dt:new Date(2016,0,1+i*40,12),_valor:5+(i%17)*.75})):window.rows362;
    document.getElementById('econSparkSelicV367').textContent=range;
   },{range,dense});await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
   for(const [range,max] of [['36',6],['60',5],['120',3],['all',3],['custom',3]]){
    await setRange(range,true);result=await readLabels();assert.ok(result.labels.length>0&&result.labels.length<=max,JSON.stringify({range,result}));assert.equal(result.overlap,false,JSON.stringify({range,result}));assert.equal(result.overflow,false,JSON.stringify({range,result}));assert.equal(new Set(result.labels.map(x=>x.label)).size,result.labels.length);
   }
   await setRange('custom',false);result=await readLabels();assert.equal(result.labels.length,6);assert.equal(result.overlap,false);
   await setRange(12,false);result=await readLabels();assert.equal(result.labels.length,6);assert.equal(result.overlap,false);assert.equal(result.allAbove,true);
   // Real stored historical data, with the same 1999 start as the mobile chart.
   const history=JSON.parse(fs.readFileSync('mercado_atual.json','utf8')).historico_selic.filter(r=>String(r.DataReuniaoCopom)>='1999-03-01').map(r=>[String(r.DataReuniaoCopom).slice(0,10),Number(r.valor)]).filter(r=>Number.isFinite(r[1]));
   for(const range of ['all','120']){
    const expected=await p.evaluate(({history,range})=>{
     let rows=history.map(([d,_valor])=>({_dt:new Date(d+'T12:00:00'),_valor})).sort((a,b)=>+a._dt-+b._dt);
     if(range==='120'){const cutoff=new Date('2026-12-29T12:00:00');cutoff.setMonth(cutoff.getMonth()-120);const prior=rows.filter(r=>r._dt<cutoff).at(-1);rows=rows.filter(r=>r._dt>=cutoff);if(prior)rows.unshift(prior);}
     const s=window.__ECON_DASH_STATE_V378__;s.range.selic=range;s.selicNorm=rows;
     document.getElementById('econSparkSelicV367').textContent='real '+range;
     const fmt=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
     return [...new Set([Math.max(...rows.map(r=>r._valor)),Math.min(...rows.map(r=>r._valor)),rows.at(-1)._valor].map(fmt))].sort();
    },{history,range});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    result=await readLabels();assert.deepEqual(result.labels.map(x=>x.label).sort(),expected,range);assert.equal(result.overlap,false);assert.equal(result.overflow,false);
    assert.ok(await p.locator('#selic109Chart .r363-selic-axis').count()>=3);
   }
   await p.evaluate(()=>{window._dataKeyHojeLocal=()=> '2027-01-01';const s=window.__ECON_DASH_STATE_V378__;s.range.selic='ytd';s.selicNorm=window.rows362;document.getElementById('econSparkSelicV367').textContent='R414 rollover';});
   await p.waitForSelector('#r395SelicPending[data-r414-single]');
   assert.match(await p.locator('#r395SelicPending').textContent(),/Sem alterações em 2027/);
   assert.equal(await p.locator('#r395SelicKpis small:visible').count(),1);
   assert.equal(await p.locator('#selic109Chart').count(),0);
   assert.deepEqual(await p.locator('#r395SelicKpis strong').allTextContents(),['13,75%','13,75%','13,75%']);
   await p.setViewportSize({width:1100,height:820});
   await p.waitForFunction(()=>!document.getElementById('r395SelicLegacySlot'));
   assert.equal(await p.locator('#r395SelicKpis').count(),0);
   assert.equal(await p.evaluate(()=>{window.econRenderTargetV378('selic');return window.nativeR395;}),1,'desktop retains native renderer');
   await p.close();console.log('R363 real Selic extremes, intermediate dates and bounds',width,'PASS');
  }


  // R371 — a mobile Mercado route must not settle below all real content,
  // even when a legacy render reserves extra page height or restores stale Y.
  // The actual router owns fresh navigation and preserves valid history positions.
  {
   const router=index.match(/<script id="v875-router">([\s\S]*?)<\/script>/)[1];
   const guard=router.slice(router.indexOf('var marketFrameR371='),router.indexOf('// V881:'));
   for(const width of [320,390,430,1200]){
    const mobile=width<=820;
    const p=await browser.newPage({viewport:{width,height:720},isMobile:mobile,hasTouch:mobile});
    await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}#v877-stage{display:block;min-height:3500px}#v875-market-menu,#v932812RateNav{height:60px}#sec-mercado{min-height:1800px}.rates-reference-v167{height:800px}#mobileSelicV400{height:500px}#radarMarketDatesR243{height:50px}#mf860Nav{position:fixed;bottom:0;left:0;right:0;height:70px;background:white}</style></head><body><div id="v877-stage"><div id="v875-market-menu">Mercado</div><div id="v932812RateNav">Selic e CDI</div><section id="sec-mercado"><div class="rates-reference-v167">Taxas vigentes</div></section><section id="sec-graficos"><article id="mobileSelicV400">Histórico da Selic</article></section><div id="radarMarketDatesR243">Datas e fontes</div></div><nav id="mf860Nav">Mercado</nav></body></html>');
    await p.evaluate(()=>document.documentElement.dataset.r332Interface='ready');
    await p.addScriptTag({content:"var mobileHistoryMq=matchMedia('(max-width:820px)'),current='mercado',sub='selic',mobileRestoring=false;function by(id){return document.getElementById(id)}function keepIsolation(){}function v879Market(){}"+guard+";bindMarketViewportR371();"});
    const waitFrames=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
    await p.evaluate(()=>{window.scrollTo(0,300);});await p.waitForTimeout(230);
    assert.equal(await p.evaluate(()=>Math.round(scrollY)),300,'valid reading position must not move');
    // A long, now empty tail is left by the old panel.
    await p.evaluate(()=>window.scrollTo(0,3000));await p.waitForTimeout(280);
    const y=await p.evaluate(()=>scrollY);
    if(mobile){assert.ok(y<2600&&y>=1600,'empty viewport repaired: '+y);}
    else assert.ok(y>=2700,'desktop unaffected: '+y);
    // On fresh navigation a late legacy scroll is superseded before paint.
    await p.evaluate(()=>{settleMarketNavigationR371(true);window.scrollTo(0,300);});await waitFrames();
    assert.equal(await p.evaluate(()=>Math.round(scrollY)),mobile?0:300);
    // Back restores a valid Y and a gesture cancels any queued fresh reset.
    await p.evaluate(()=>{settleMarketNavigationR371(false);window.scrollTo(0,450);});await waitFrames();
    assert.equal(await p.evaluate(()=>Math.round(scrollY)),450);
    await p.evaluate(()=>{settleMarketNavigationR371(true);window.dispatchEvent(new Event('pointerdown'));window.scrollTo(0,500);});await waitFrames();
    assert.equal(await p.evaluate(()=>Math.round(scrollY)),500);
    await p.close();console.log('R371 mobile Mercado late scroll, empty viewport and history isolation',width,'PASS');
   }
  }

  // R370 — five mobile periods, true rolling 12 months, responsive isolation.
  {
   const controls=index.match(/<article class="econ-dash-card-v378 econ-dash-card-selic-v378" id="mobileSelicV400">\s*(<header class="econ-dash-card-head-v378">[\s\S]*?<\/header>)/)[1];
   const periodScript=index.match(/<script id="radar-mobile-selic-periods-r369">([\s\S]*?)<\/script>/)[1];
   const periodCss=index.match(/<style id="radar-mobile-r279-selic-cdi">([\s\S]*?)<\/style>/)[1];
   const coreJs=fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8');
   const nativeBind=coreJs.slice(coreJs.indexOf('function econUpdateRangeButtonsV378('),coreJs.indexOf('function econRenderIpcaBarsV378('));
   const rangeFn=index.slice(index.indexOf("const dateOf=k=>new Date(k+'T12:00:00');"),index.indexOf('// D55: label placement derived'));
   for(const width of [320,390,430,1200]){
    const mobile=width<=820;
    const p=await browser.newPage({viewport:{width,height:820}});
    await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><section id="sec-graficos"><article id="mobileSelicV400">'+controls+'</article></section></body></html>');
    await p.evaluate(({cls,mobile})=>{const r=document.documentElement;r.className=cls;r.dataset.v875View='mercado';r.dataset.v875Market='selic';r.toggleAttribute('data-mobile-foundation-v932860',mobile);},{cls:originalClass,mobile});
    await p.addStyleTag({content:periodCss});await p.addStyleTag({content:roleCss});await p.addStyleTag({content:firstPaint361});await p.evaluate(()=>document.documentElement.setAttribute('data-market-r393',''));
    await p.addScriptTag({content:periodScript});
    const read=()=>p.evaluate(()=>{
     const group=document.querySelector('#mobileSelicV400 .econ-dash-range-v378'),buttons=[...group.querySelectorAll('button')],state=window.__ECON_DASH_STATE_V378__;
     return {ranges:buttons.map(b=>b.dataset.dashRange),pressed:buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.dashRange),range:state?.range.selic??null,columns:getComputedStyle(group).gridTemplateColumns.split(/\s+/).length,overflow:group.scrollWidth>group.clientWidth+1,seeded:!!state};
    });
    let result=await read();
    const calendar=p.locator('#mobileSelicV400 .selic-custom-details-v713');
    assert.equal(await calendar.isVisible(),!mobile,'R397 calendar visible only on desktop');
    if(mobile){const geometry=await p.locator('#mobileSelicV400 .econ-dash-range-v378').evaluate(e=>({width:e.getBoundingClientRect().width,parent:e.parentElement.getBoundingClientRect().width,buttons:[...e.children].map(b=>b.getBoundingClientRect().width)}));assert.ok(Math.abs(geometry.width-geometry.parent)<2&&Math.max(...geometry.buttons)-Math.min(...geometry.buttons)<1,JSON.stringify(geometry));}
    assert.deepEqual(result.ranges,mobile?['ytd','12','60','120','all']:['ytd','36','60','120','all']);
    assert.deepEqual(result.pressed,[mobile?'ytd':'120']);assert.equal(result.seeded,mobile);
    if(mobile){assert.equal(result.range,'ytd');assert.equal(result.columns,5);assert.equal(result.overflow,false);assert.equal(await p.locator('[data-dash-range="36"]').count(),0);const geometry=await p.locator('#mobileSelicV400 .econ-dash-range-v378 button').evaluateAll(bs=>bs.map(b=>({top:b.offsetTop,height:b.getBoundingClientRect().height})));assert.equal(new Set(geometry.map(b=>b.top)).size,1);assert.ok(geometry.every(b=>b.height>=44));}
    await p.addScriptTag({content:rangeFn+'\n'+
     "const econDashStateV378=window.__ECON_DASH_STATE_V378__||(window.__ECON_DASH_STATE_V378__={range:{ipca:12,meta:12,selic:120},selicCustomV596:{start:'',end:''},selicNorm:[]});"+
     "econDashStateV378.selicNorm=[['2025-11-01',14],['2025-12-20',15],['2026-02-03',14.75],['2026-12-09',13.75]].map(([d,v])=>({_dt:new Date(d+'T12:00:00'),_valor:v}));"+
     "function econRenderTargetV378(target){window.r369Rendered=buildRange(econDashStateV378.selicNorm,econDashStateV378.range.selic,new Map());}"+nativeBind+
     ";bindIndicadoresDashboardV378();econRenderTargetV378('selic');"});
    if(!mobile){
     await p.locator('[data-dash-range="36"]').click();assert.equal((await read()).range,36);
     await p.setViewportSize({width:390,height:820});await p.waitForSelector('[data-r369-12m]');
     assert.equal((await read()).range,'ytd');
    }
    assert.deepEqual(await p.evaluate(()=>[r369Rendered[0]._dt.getFullYear(),r369Rendered[0]._dt.getMonth(),r369Rendered[0]._dt.getDate(),r369Rendered[0]._valor]),[2026,0,1,15]);
    await p.locator('[data-dash-range="12"]').click();result=await read();assert.equal(result.range,12);assert.deepEqual(result.pressed,['12']);
    assert.equal(await p.locator('[data-dash-range="12"]').getAttribute('aria-label'),'Últimos 12 meses');
    assert.deepEqual(await p.evaluate(()=>[r369Rendered[0]._dt.getFullYear(),r369Rendered[0]._dt.getMonth(),r369Rendered[0]._dt.getDate(),r369Rendered[0]._valor,r369Rendered.at(-1)._valor]),[2025,11,9,14,13.75]);
    await p.locator('[data-dash-range="ytd"]').click();assert.equal((await read()).range,'ytd');
    await p.locator('[data-dash-range="12"]').click();
    await p.setViewportSize({width:1200,height:820});await p.waitForSelector('[data-r369-12m]',{state:'detached'});result=await read();assert.equal(await calendar.isVisible(),true);assert.equal(result.range,mobile?120:36);assert.deepEqual(result.ranges,['ytd','36','60','120','all']);assert.deepEqual(result.pressed,[mobile?'120':'36']);await p.locator('[data-dash-range="36"]').click();assert.equal((await read()).range,36);
    await p.setViewportSize({width:390,height:820});await p.waitForSelector('[data-r369-12m]');result=await read();assert.equal(await calendar.isVisible(),false);assert.equal(result.range,12);assert.deepEqual(result.pressed,['12']);assert.deepEqual(result.ranges,['ytd','12','60','120','all']);
    assert.deepEqual(await p.evaluate(()=>[window.__ECON_DASH_STATE_V378__.range.ipca,window.__ECON_DASH_STATE_V378__.range.meta]),[12,12]);
    await p.close();console.log('R370 five mobile periods, 12M window, desktop 3A isolation',width,'PASS');
   }
  }

  // R399 — shared mobile roles: the same period state across routes, secondary
  // segments distinct from periods, stable touch target and desktop isolation.
  {
   const hierarchy=index.match(/<style id="radar-mobile-hierarchy-r399">([\s\S]*?)<\/style>/)[1];
   for(const width of [320,390,430]){
    const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
    const buttons=(labels,span=false)=>labels.map((t,i)=>'<button aria-pressed="'+(i===0)+'">'+(span?'<span>'+t+'</span>':t)+'</button>').join('');
    const period=buttons(['Mês','Ano','12M']),modes=buttons(['Geral','Por categoria','Negativos']);
    const fixture='<main id="v877-stage"><div id="fundFilterShell"></div><div id="mc335Periods">'+buttons(['Dia','Mês','Ano','12M'],true)+'</div><div id="mr887"><div class="mr-seg" aria-label="Período">'+period+'</div><div class="mr-seg" aria-label="Visão do ranking">'+modes+'</div></div><div id="compareRangesV932851">'+period+'</div><div id="monthlyIndicatorsV445"><div class="monthly-us-currency-toggle-v578">'+buttons(['US$','R$'])+'</div></div><section id="comparWorkspaceV723" data-mc866-active><div class="compar-workspace-controls-v723" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));height:240px;grid-template-rows:60px 70px 100px"><label style="grid-column:1/-1">Buscar<input style="height:44px"></label><label>Categoria<select style="height:44px"></select></label><label>Perfil<select style="height:44px"></select></label><button class="mobile119-exclude" style="grid-column:1/-1">Ocultar monoação e FMP</button></div></section></main>';
    await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>#mc335Periods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.mr-seg,#compareRangesV932851{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}#mc335Periods>button{height:44px;min-width:0}#mc335Periods>button>span{display:block}</style></head><body>'+fixture+'</body></html>');
    await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.setAttribute('data-market-r393','');r.dataset.v875View='catalogo';},originalClass);
    await p.addStyleTag({content:roleCss});await p.addStyleTag({content:hierarchy});
    for(const [name,pref] of presets){
     const state=await p.evaluate(({props,dataset})=>{
      const root=document.documentElement;Object.assign(root.dataset,dataset);for(const [k,v] of Object.entries(props))root.style.setProperty(k,v,'important');
      const c=document.createElement('canvas');c.width=c.height=1;const cx=c.getContext('2d',{willReadFrequently:true});const rgb=v=>{cx.clearRect(0,0,1,1);cx.fillStyle=v;cx.fillRect(0,0,1,1);return Array.from(cx.getImageData(0,0,1,1).data).slice(0,3);};
      const lum=a=>a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
      const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
      const read=(sel,span=false)=>{const b=document.querySelector(sel),e=span?b.firstElementChild:b,st=getComputedStyle(e),fg=rgb(st.color),bg=rgb(st.backgroundColor);return {height:b.getBoundingClientRect().height,bg,fg,contrast:contrast(fg,bg),overflow:b.scrollWidth>b.clientWidth+1};};
      const catalog=read('#mc335Periods button',true);root.dataset.v875View='rankings';const rank=read('#mr887 [aria-label="Período"] button'),rankView=read('#mr887 [aria-label="Visão do ranking"] button');root.dataset.v875View='mercado';const market=read('#compareRangesV932851 button');
      const currency=[...document.querySelectorAll('.monthly-us-currency-toggle-v578 button')].map(b=>({height:b.getBoundingClientRect().height,width:b.getBoundingClientRect().width,fg:rgb(getComputedStyle(b).color),bg:rgb(getComputedStyle(b,'::before').backgroundColor)}));
      const surface=rgb(props['--radar-surface']),accent=rgb(props['--radar-accent']);root.dataset.v875View='comparador';const filters=document.querySelector('.compar-workspace-controls-v723'),toggle=filters.querySelector('.mobile119-exclude'),last=filters.querySelector('label:last-of-type');
      const compact={height:filters.getBoundingClientRect().height,touch:toggle.getBoundingClientRect().height,above:toggle.getBoundingClientRect().top-last.getBoundingClientRect().bottom,below:filters.getBoundingClientRect().bottom-toggle.getBoundingClientRect().bottom};
      return {catalog,rank,rankView,market,surface,accent,currency,compact};
     },tokens(pref));
     assert.deepEqual(state.catalog.bg,state.rank.bg,name);assert.deepEqual(state.market.bg,state.rank.bg,name);assert.deepEqual(state.rankView.bg,state.surface,name);
     assert.deepEqual(state.currency[0].bg,state.surface,name);assert.deepEqual(state.currency[0].fg,state.accent,name);assert.ok(state.currency.every(b=>b.height===44&&b.width>=44),JSON.stringify(state.currency));
     assert.ok(state.compact.height<200&&state.compact.touch===44&&state.compact.above<=4&&state.compact.below<=8,JSON.stringify(state.compact));
     for(const face of [state.catalog,state.rank,state.market,state.rankView]){assert.ok(face.height>=44&&!face.overflow&&face.contrast>=4.5,JSON.stringify({name,width,face}));assert.deepEqual(face.fg,state.accent,name);}
    }
    await p.setViewportSize({width:1200,height:820});assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--r399-soft').trim()),'');
    await p.close();console.log('R399 universal mobile hierarchy and desktop isolation',width,'PASS');
   }
  }
  // R366 — real computed geometry of the bottom navigation and comparator controls.
  // The visual viewport can be 16 CSS px shorter than the Android layout viewport.
  for(const width of [360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   const links=[['inicio','Início'],['catalogo','Catálogo'],['comparador','Comparar'],['rankings','Rankings'],['mercado','Mercado']].map(([id,label])=>'<a href="#'+id+'" data-v875-go="'+id+'"><svg viewBox="0 0 24 24"><path d="M3 3H21V21H3Z"/></svg><span>'+label+'</span></a>').join('');
   const shortcut=index.match(/<button id="r401CompareRankings"[^>]*>[^<]*<\/button>/)[0];
   const fixture='<div id="topo" class="page"><main id="v877-stage"><section id="comparWorkspaceV723" data-mc866-active data-mc876-idle data-mc866-count="0"><div id="comparWorkspaceListV723" class="is-discovery-idle-v779"><div class="compar-workspace-empty-v723 compar-workspace-empty-v779"><strong>Selecione de 2 a 6 fundos</strong><span>Digite 2 caracteres ou use os filtros.</span></div></div>'+shortcut+'</section><div style="height:950px"></div></main></div><nav id="mf860Nav">'+links+'</nav>';
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+fixture+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='comparador';},originalClass);
   await p.addStyleTag({content:roleCss});
   const navInline=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(s=>/mf860Nav|r401CompareRankings|compar-workspace-empty-v723/.test(s));
   for(const content of [...cssFiles,fs.readFileSync('mobile-comparador-v932866.css','utf8'),...navInline])await p.addStyleTag({content});
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset})=>{
     const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');
     const q=s=>document.querySelector(s),parse=c=>c.match(/[\d.]+/g).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
     const readNav=()=>{const n=q('#mf860Nav'),rect=n.getBoundingClientRect(),items=[...n.querySelectorAll('a')].filter(a=>getComputedStyle(a).display!=='none').map(a=>({top:a.getBoundingClientRect().top,bottom:a.querySelector('span').getBoundingClientRect().bottom,linkBottom:a.getBoundingClientRect().bottom}));return {top:rect.top,bottom:rect.bottom,height:rect.height,items,clearance:parseFloat(getComputedStyle(q('#topo')).paddingBottom)};};
     const nav=[];for(const view of ['catalogo','comparador','rankings','mercado']){r.dataset.v875View=view;for(const [gap,reserve,overlay] of [[0,0,0],[16,0,0],[0,20,16],[16,4,0]]){r.style.setProperty('--mf860-viewport-gap',gap+'px');r.style.setProperty('--mf860-system-bottom',reserve+'px');nav.push({view,gap,reserve,overlay,...readNav()});}}
     r.dataset.v875View='comparador';const link=q('#r401CompareRankings'),ws=q('#comparWorkspaceV723'),style=getComputedStyle(link);
     const shortcut={height:link.getBoundingClientRect().height,color:parse(style.color).slice(0,3),background:style.backgroundColor,route:link.dataset.v875Go,emptyVisible:getComputedStyle(q('.compar-workspace-empty-v723')).display!=='none'};
     ws.removeAttribute('data-mc876-idle');shortcut.hiddenOnSearch=getComputedStyle(link).display==='none';ws.setAttribute('data-mc876-idle','');ws.dataset.mc866Count='1';shortcut.hiddenOnSelection=getComputedStyle(link).display==='none';ws.dataset.mc866Count='0';r.dataset.v875View='rankings';shortcut.hiddenOutside=getComputedStyle(link).display==='none';r.dataset.v875View='comparador';
     return {shortcut,expectedAccent:hex(props['--radar-accent']),nav,viewport:innerHeight};
    },tokens(pref));
    assert.ok(state.shortcut.height>=44&&state.shortcut.emptyVisible&&state.shortcut.hiddenOnSearch&&state.shortcut.hiddenOnSelection&&state.shortcut.hiddenOutside,JSON.stringify({name,width,...state.shortcut}));
    assert.equal(state.shortcut.route,'rankings');assert.equal(state.shortcut.background,'rgba(0, 0, 0, 0)');assert.deepEqual(state.shortcut.color,state.expectedAccent);
    for(const n of state.nav){assert.ok(Math.abs(n.bottom-(state.viewport-n.gap))<=1,name+' '+width+' '+JSON.stringify(n));assert.equal(n.items.length,4);assert.ok(n.clearance>=n.height+n.gap-1);for(const a of n.items)assert.ok(a.top>=n.top-1&&a.bottom<=n.bottom-n.overlay+1&&a.linkBottom<=n.bottom-n.overlay+1,name+' clipped nav '+JSON.stringify(n));if(n.reserve)assert.ok(n.height>=56+n.reserve-1,name+' Android reserve missing');}
   }
   await p.setViewportSize({width:1200,height:820});assert.equal(await p.locator('#r401CompareRankings').isVisible(),false);
   await p.close();console.log('R401 mobile nav and idle-only ranking shortcut, all presets',width,'PASS');
  }
  // R403 — run the actual legacy title normalizer, including its inline !important declarations.
  const normalizers=['app-previa-financeira-v932-9-5.js','app-v932-8-31-executive.js'].map(file=>{const src=fs.readFileSync(file,'utf8'),start=src.indexOf('(function normalizeSectionTitlesV303(){');assert.ok(start>=0);return src.slice(start,src.indexOf('})();',start)+5);});
  for(const width of [320,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   const fixture='<main id="v877-stage"><section id="comparWorkspaceV723" data-mc866-active data-mc866-count="1"><div id="comparWorkspaceListV723"><div class="compar-workspace-empty-v723 compar-workspace-empty-v779" role="status"><strong>Continue a busca</strong><span>Digite mais 1 caractere para localizar fundos.</span></div></div><p id="mc866SelectionHelp">Selecione mais 1 fundo.</p><div class="compar-workspace-status-v723"><span>1 fundo</span><span>12M · % CDI</span></div><label class="compar-workspace-item-v723"><input type="checkbox" class="compar-workspace-check-v723"><span class="compar-workspace-check-ui-v723"></span><span class="compar-workspace-meta-v758"><span data-mc878-risk="conservador">Conservador</span></span></label><div class="r256-context" data-route="comparador"><button>Rentabilidades: 24/12/2026</button><details><summary>Referências individuais</summary><div>24/12/2026</div></details></div><div id="comparWorkspacePrimaryActionV767"><button id="comparWorkspaceCompareV723">Comparar</button></div></section></main><div id="comparOverlay" class="compar-overlay open" data-mc866-mobile data-mc880 data-r284-flat data-mc882><div class="compar-panel"><div class="compar-header"><h2 class="compar-title section-title-v302 page-section-title-v302"><span class="section-title-icon-v302" aria-hidden="true"><svg viewBox="0 0 24 24" width="23" height="23"><path d="M12 3v18" stroke="currentColor"/></svg></span><span class="section-title-text-v302">Comparador de fundos</span></h2><span id="mc880Count">2 de 6</span><div class="compar-header-actions-v724"><button id="comparAddFundBtnV724" aria-expanded="false">＋ Adicionar fundo</button><button id="comparClearUx">Limpar seleção</button><button id="comparClose">×</button></div></div><div id="comparQuickAddV724"><button id="mc119-comparator-quick" class="mc119-comparator mobile119-exclude" aria-pressed="true">Ocultar monoação e FMP</button></div><div id="r299DifferenceControl"><button role="switch" aria-checked="true">Mostrar apenas diferenças</button><span class="r299-count">3 iguais ocultos</span></div><div class="compar-scroll"><table id="comparTable"><tbody><tr data-mc880-band><th colspan="2"><span>Risco</span></th></tr><tr data-r284-metric="0"><td class="ct-campo"><span class="ct-indicator-label-v757">Classificação</span></td><td><span class="ct-cell-text-v728" data-r284-risk="conservador">Conservador</span></td></tr><tr><td colspan="2"><p class="r299-equal-note">3 indicadores iguais</p></td></tr></tbody></table></div></div></div>';
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+fixture+'</body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-market-r393','');r.dataset.v875View='comparador';},originalClass);
   await p.addStyleTag({content:roleCss});
   const legacy=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(x=>/comparWorkspaceV723|comparOverlay|@layer radarMarketR393,/.test(x));
   for(const content of [...cssFiles,fs.readFileSync('mobile-comparador-v932866.css','utf8'),...legacy])await p.addStyleTag({content});
   for(const normalizer of normalizers){
   await p.locator('.section-title-text-v302').evaluate(el=>el.textContent='Comparador de fundos');
   await p.addScriptTag({content:normalizer});
   assert.equal(await p.locator('.section-title-text-v302').evaluate(el=>el.style.getPropertyPriority('color')),'important');
   await p.locator('.section-title-text-v302').evaluate(el=>el.textContent='Comparador');
   for(const [name,pref] of presets){
    const state=await p.evaluate(({props,dataset})=>{
     const root=document.documentElement;Object.assign(root.dataset,dataset);for(const[k,v]of Object.entries(props))root.style.setProperty(k,v,'important');
     const q=x=>document.querySelector(x),style=x=>getComputedStyle(q(x)),rgb=c=>(c.match(/[\d.]+/g)||[]).slice(0,3).map(Number),hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),ink=x=>rgb(style(x).color);
     const check=q('.compar-workspace-check-v723'),face=q('.compar-workspace-check-ui-v723'),ws=q('#comparWorkspaceV723'),action=q('#comparWorkspacePrimaryActionV767');
     check.checked=false;const off=rgb(getComputedStyle(face).backgroundColor);check.checked=true;const on=rgb(getComputedStyle(face).backgroundColor);check.checked=false;
     const cta=[];for(const n of [0,1,2,6]){ws.dataset.mc866Count=n;cta.push(getComputedStyle(action).display!=='none');}ws.dataset.mc866Count='1';
     const title=q('.section-title-text-v302'),counter=q('#mc880Count'),close=q('#comparClose'),add=q('#comparAddFundBtnV724');
     const rect=e=>e.getBoundingClientRect(),header=style('.compar-header');
     const empty=q('.compar-workspace-empty-v723'),emptyBg=style('.compar-workspace-empty-v723').backgroundColor,emptyBorder=style('.compar-workspace-empty-v723').borderTopWidth,emptyTitleDisplay=style('.compar-workspace-empty-v723>strong').display,statusHidden=style('.compar-workspace-status-v723').display==='none';
     empty.classList.add('is-no-match-v779');const noMatchBg=getComputedStyle(empty).backgroundColor;empty.classList.remove('is-no-match-v779');
     ws.classList.add('has-results-v780');const resultStatusVisible=style('.compar-workspace-status-v723').display!=='none';ws.classList.remove('has-results-v780');
     ws.setAttribute('data-mc876-idle','');const idleBg=getComputedStyle(empty).backgroundColor;ws.removeAttribute('data-mc876-idle');
     const diff=q('#r299DifferenceControl button'),quick=q('#mc119-comparator-quick'),note=q('.r299-equal-note'),clear=q('#comparClearUx');
     const switches=[diff,quick].map(el=>rgb(getComputedStyle(el,'::before').backgroundColor));
     const equalHidden=getComputedStyle(note).display==='none';diff.setAttribute('aria-checked','false');const equalVisible=getComputedStyle(note).display!=='none';diff.setAttribute('aria-checked','true');
     const actionWidth=rect(add).width,clearLeft=rect(clear).left,addRight=rect(add).right,addFont=parseFloat(getComputedStyle(add).fontSize),addPseudo=getComputedStyle(add,'::before').content;
     return {switches,equalHidden,equalVisible,actionWidth,clearLeft,addRight,addFont,addPseudo,off,on,cta,emptyBg,emptyBorder,emptyTitleDisplay,statusHidden,noMatchBg,resultStatusVisible,idleBg,iconInk:ink('.section-title-icon-v302 svg'),iconBg:style('.section-title-icon-v302').backgroundImage,iconBorder:style('.section-title-icon-v302').borderTopWidth,empty:ink('.compar-workspace-empty-v723 strong'),hint:ink('#mc866SelectionHelp'),status:ink('.compar-workspace-status-v723>span'),risk:ink('.compar-workspace-meta-v758 [data-mc878-risk]'),riskBg:style('.compar-workspace-meta-v758 [data-mc878-risk]').backgroundColor,tableRisk:ink('[data-r284-risk]'),tableLabel:ink('.ct-indicator-label-v757'),headerInk:ink('.section-title-text-v302'),countInk:ink('#mc880Count'),headerBg:header.backgroundImage,closeHeight:rect(close).height,addHeight:rect(add).height,titleRight:rect(title).right,countLeft:rect(counter).left,countRight:rect(counter).right,closeLeft:rect(close).left,expected:{surface:hex(props['--radar-surface']),primary:hex(props['--radar-primary']),text:hex(props['--radar-text']),muted:hex(props['--radar-muted']),positive:hex(props['--radar-positive']),header:hex(props[dataset.radarPreset==='classic'?'--radar-primary-ink':'--radar-text'])}};
    },tokens(pref));
    const e=state.expected;assert.ok(state.switches.every(v=>JSON.stringify(v)===JSON.stringify(e.primary)),JSON.stringify({name,state}));assert.ok(state.equalHidden&&state.equalVisible,name);assert.ok(state.actionWidth>90&&state.addFont>=12&&state.addPseudo==="none"&&state.addRight<=state.clearLeft+1,JSON.stringify({name,width,state}));assert.deepEqual(state.off,e.surface,name);assert.deepEqual(state.on,e.primary,name);assert.deepEqual(state.cta,[false,false,true,true],name);assert.deepEqual(state.empty,e.text,name);for(const v of [state.hint,state.status,state.tableLabel])assert.deepEqual(v,e.muted,name);assert.deepEqual(state.risk,e.positive,name);assert.deepEqual(state.tableRisk,e.positive,name);assert.equal(state.riskBg,'rgba(0, 0, 0, 0)');assert.deepEqual(state.headerInk,e.header,name);assert.deepEqual(state.iconInk,e.header,name);assert.equal(state.iconBg,'none',name);assert.equal(state.iconBorder,'0px',name);assert.equal(state.emptyBg,'rgba(0, 0, 0, 0)',name);assert.equal(state.noMatchBg,state.emptyBg,name);assert.equal(state.idleBg,state.emptyBg,name);assert.equal(state.emptyBorder,'0px',name);assert.equal(state.emptyTitleDisplay,'block',name);assert.ok(state.statusHidden&&state.resultStatusVisible,name);assert.deepEqual(state.countInk,e.header,name);if(name==='classic')assert.match(state.headerBg,/linear-gradient/);assert.ok(state.closeHeight>=44&&state.addHeight>=44,JSON.stringify({name,width,state}));assert.ok(state.titleRight<=state.countLeft+1&&state.countRight<=state.closeLeft+1,JSON.stringify({name,width,state}));
   }
   }
   await p.close();console.log('R404 comparator action label, switches, unique equality and contrast',width,'PASS');
  }
  // R373 — actual component mount, operational selectors, theme tokens and desktop isolation.
  const hoursSource=fs.readFileSync('mobile-catalog-v932862.js','utf8');
  const hoursCode=hoursSource.slice(hoursSource.indexOf('const r373Labels='),hoursSource.indexOf('const exclusionState='));
  const hoursInline=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]).filter(x=>x.includes('#mc862Toolbar')||x.includes('.fund-primary-toolbar-v217'));
  for(const width of [320,360,390,430]){
   const p=await browser.newPage({viewport:{width,height:820},isMobile:true,hasTouch:true});
   await p.route('**/*',r=>r.abort());
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main id="v877-stage"><section id="sec-fundos"><div id="fundFilterShell"><div class="fund-primary-toolbar-v217"><div id="mc862Toolbar"><button id="mc862Toggle"><svg viewBox="0 0 24 24"></svg><span>Filtros</span><span class="mc167-filter-count">2</span></button><button id="mc135Auto" aria-pressed="false"><svg viewBox="0 0 24 24"></svg><span class="mc135-label">Mov. automática</span><span id="mc135AutoCount">13</span></button></div></div></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.setAttribute('data-mobile-catalog-v932862','');r.dataset.v875View='catalogo';},originalClass);
   for(const content of [roleCss,...cssFiles,...hoursInline])await p.addStyleTag({content});
   await p.addScriptTag({content:"const mq=matchMedia('(max-width:820px)'),$=id=>document.getElementById(id),toolbar=$('mc862Toolbar');let mc120Expanded,cards;const active=()=>mq.matches,schedule=()=>r373Sync(),mc120SetAttr=(e,k,v)=>e.setAttribute(k,v);window.applyFilter=()=>{};"+hoursCode+";r373Mount();"});
   for(const [name,pref] of presets){
    await p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');},tokens(pref));
    const markCheck=await p.evaluate(()=>{
     const host=document.createElement('div');host.id='mobileFundCards';document.getElementById('sec-fundos').append(host);
     const parent=document.createElement('div');parent.className='mc120Identity';host.append(parent);
     const auto=document.createElement('span');auto.className='mc135AutoMark';auto.textContent='Mov. automática';
     const hour=document.createElement('span');hour.className='r373-hour-mark';r382HourContent(hour,'Aplic. até 18h');
     r380Operations(parent,[auto,hour]);
     const sample=document.createElement('span');sample.style.setProperty('color','var(--radar-muted)','important');host.append(sample);
     const out={colors:[getComputedStyle(auto).color,getComputedStyle(hour).color],expected:getComputedStyle(sample).color,pair:!!hour.querySelector('.r382-operation-separator'),clock:!!hour.querySelector('.r382-hour-clock'),label:hour.querySelector('.r382-hour-label')?.textContent};
     auto.remove();r380Operations(parent,[hour]);out.single=!hour.querySelector('.r382-operation-separator');host.remove();return out;
    });
    assert.ok(markCheck.colors.every(c=>c===markCheck.expected)&&markCheck.pair&&markCheck.clock&&markCheck.single&&markCheck.label==='Até 18h',name+' '+JSON.stringify(markCheck));
    const trigger=p.locator('#r373Hours');
    const geometry=await p.locator('#mc862Toolbar').evaluate(row=>{
     const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,width:r.width,height:r.height,radius:getComputedStyle(e).borderRadius,nowrap:getComputedStyle(e).whiteSpace,face:e.matches('#mc862Toggle,#mc135Auto')?{top:getComputedStyle(e,'::before').top,bottom:getComputedStyle(e,'::before').bottom}:null};};
     return {row:rect(row),buttons:[...row.querySelectorAll(':scope > button')].map(rect),scroll:row.scrollWidth-row.clientWidth,overflow:getComputedStyle(row).overflowX,gap:getComputedStyle(row).gap};
    });
    const {buttons}=geometry;
    assert.equal(buttons.length,3);assert.ok(buttons.every(b=>b.height===44&&b.radius===buttons[0].radius&&b.y===buttons[0].y&&b.nowrap==='nowrap'),name+' '+width+' '+JSON.stringify(geometry));
    assert.ok(buttons.slice(1).every((b,i)=>Math.abs(b.x-buttons[i].right-6)<=1),name+' '+width+' gap');
    assert.equal(geometry.overflow,'auto');
    assert.ok(buttons.slice(0,2).every(b=>b.face?.top==='0px'&&b.face?.bottom==='0px'),name+' '+width+' face '+JSON.stringify(geometry));
    if(width>=360)assert.ok(geometry.scroll<=1,name+' '+width+' overflow '+JSON.stringify(geometry));
    assert.equal((await trigger.innerText()).trim(),'Até 18h');
    const contrastCheck=async loading=>{
     await p.evaluate(loading=>{document.documentElement.dataset.r332CatalogData=loading?'loading':'ready';},loading);
     const result=await trigger.evaluate(e=>{
      const rgb=v=>(v.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
      const lum=c=>c.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
      const s=getComputedStyle(e),t=getComputedStyle(e.querySelector('span')),icon=getComputedStyle(e.querySelector('svg'));
      const bg=lum(rgb(s.backgroundColor)),fg=lum(rgb(t.webkitTextFillColor||t.color)),ic=lum(rgb(icon.color));
      return {ratio:(Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05),icon:(Math.max(bg,ic)+.05)/(Math.min(bg,ic)+.05),opacity:[s.opacity,t.opacity,icon.opacity],background:s.backgroundColor,text:t.color};
     });
     assert.ok(result.ratio>=4.5&&result.icon>=3&&result.opacity.every(x=>x==='1'),name+' '+width+' '+JSON.stringify(result));
    };
    await contrastCheck(true);await contrastCheck(false);assert.equal(await trigger.locator('.r375-hours-check').evaluate(e=>getComputedStyle(e).visibility),'hidden');await trigger.click();
    assert.equal(await trigger.getAttribute('aria-pressed'),'true');assert.equal(await trigger.locator('.r375-hours-check').evaluate(e=>getComputedStyle(e).visibility),'visible');
    assert.equal(await p.locator('#r373HoursPanel').count(),0);
    assert.equal((await trigger.innerText()).trim(),'Até 18h');
    await contrastCheck(true);await contrastCheck(false);
    await trigger.click();assert.equal(await trigger.getAttribute('aria-pressed'),'false');await p.locator('#mc862Toolbar').evaluate(e=>{e.scrollLeft=0;});
   }
   await p.setViewportSize({width:1200,height:820});assert.equal(await p.locator('#r373Hours').isVisible(),false);assert.equal(await p.evaluate(()=>window.__mobileHoursR373.active()),false);
   await p.close();console.log('R377 three-button row, contrast, width and themes',width,'PASS');
  }

  // R417: sticky only on Mercado, source chevron and five period buttons at phone widths.
  for(const width of [320,360,430]){
   const p=await browser.newPage({viewport:{width,height:720},isMobile:true,hasTouch:true});
   await p.setContent('<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}#v877-stage{min-height:1500px}#v875-market-menu{height:44px}#sec-dolar{padding:12px}#fxDeskV932853 .fx-controls{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}#fxDeskV932853 button{padding-inline:2px}</style></head><body><main id="v877-stage"><div id="mf860Header" class="mf138-header mf139-header">Mercado</div><div id="v875-market-menu" data-r417-back data-r268-more><div class="v875-market-bar"><button>Comparar índices</button><button>Câmbio e ouro</button></div><button id="r417MarketBack">‹</button></div><section id="sec-dolar"><div id="fxDeskV932853"><div class="fx-controls">'+['Mês','No ano','12M','24M','36M'].map((t,i)=>'<button data-fx-range="'+i+'">'+t+'</button>').join('')+'</div><details class="fx-method"><summary>Fontes e metodologia</summary><p>Dados e fontes</p></details></div></section></main></body></html>');
   await p.evaluate(cls=>{const r=document.documentElement;r.className=cls;r.setAttribute('data-mobile-foundation-v932860','');r.dataset.v875View='mercado';r.dataset.v875Market='dolar';r.dataset.fxReadyV932853='true';},originalClass);
   await p.addStyleTag({content:fs.readFileSync('mobile-foundation-v932860.css','utf8')});
   for(const [name,pref] of presets.slice(0,5)){
    await p.evaluate(({props,dataset})=>{const r=document.documentElement;Object.assign(r.dataset,dataset);for(const [k,v] of Object.entries(props))r.style.setProperty(k,v,'important');},tokens(pref));
    const state=await p.evaluate(()=>{const header=document.getElementById('mf860Header'),bar=document.getElementById('v875-market-menu'),year=document.querySelector('.fx-controls button:nth-child(2)'),chevron=getComputedStyle(document.querySelector('.fx-method summary'),'::after');return {header:getComputedStyle(header).position,bar:getComputedStyle(bar).position,year:getComputedStyle(year).whiteSpace,fit:year.scrollWidth<=year.clientWidth+1,chevron:chevron.borderRightStyle,back:getComputedStyle(document.getElementById('r417MarketBack')).display};});
    assert.equal(state.header,'sticky',name+' '+width);assert.notEqual(state.bar,'sticky');assert.equal(state.year,'nowrap');assert.ok(state.fit,name+' year label '+width);assert.equal(state.chevron,'solid');assert.equal(state.back,'grid');
   }
   await p.evaluate(()=>scrollTo(0,230));await p.waitForTimeout(100);
   assert.ok(Math.abs(await p.locator('#mf860Header').evaluate(x=>x.getBoundingClientRect().top))<2,'sticky header remains visible');
   await p.evaluate(()=>{document.documentElement.dataset.v875View='rankings';});
   assert.notEqual(await p.locator('#mf860Header').evaluate(x=>getComputedStyle(x).position),'sticky','other routes unchanged');
   await p.close();console.log('R417 sticky header, five themes, period fit and disclosures',width,'PASS');
  }
 }finally{await browser.close();}
 // Real catalog integration uses the same checkout, never production/network writes.
 const {spawn}=require('node:child_process'),os=require('node:os'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'radar-r373-'));
 fs.symlinkSync(process.cwd(),path.join(dir,'catalogo-fundos-caixa'),'dir');
 const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1','--directory',dir],{stdio:'ignore'});
 try{
  let ready=false;for(let i=0;i<30;i++){try{const r=await fetch('http://127.0.0.1:8765/catalogo-fundos-caixa/');if(r.ok){ready=true;await r.body.cancel();break;}}catch(e){}await new Promise(r=>setTimeout(r,250));}
  assert.ok(ready,'Servidor local R373');
  await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['laboratorio-integracao/teste-horarios-mobile-r373.cjs'],{stdio:'inherit',env:process.env});child.on('exit',code=>code===0?resolve():reject(Error('R373 catalog integration exit '+code)));child.on('error',reject);});
  await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['laboratorio-integracao/teste-rotacao-mobile-r384.cjs'],{stdio:'inherit',env:process.env});child.on('exit',code=>code===0?resolve():reject(Error('R384 rotation integration exit '+code)));child.on('error',reject);});
 }finally{server.kill();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
