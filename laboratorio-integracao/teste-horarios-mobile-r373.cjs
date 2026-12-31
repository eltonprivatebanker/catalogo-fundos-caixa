'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.addInitScript(()=>{localStorage.setItem('catalogo-caixa-mobile-view-v1','lista');localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({base:'classic',surface:'classic',accent:'classicBlue',density:'balanced'}));});
  await p.route('**/ponte-layout-nativo-v936-9.mjs',async route=>{await new Promise(r=>setTimeout(r,3000));await route.continue();});
  await p.goto('http://127.0.0.1:8765/catalogo-fundos-caixa/#catalogo',{waitUntil:'commit'});
  await p.waitForSelector('#r373Hours',{timeout:60000});
  const state=await p.evaluate(()=>({loading:document.documentElement.dataset.r332CatalogData==='loading',auto:document.getElementById('mc135AutoCount')?.textContent,context:document.querySelector('.r256-context>button')?.textContent}));
  if(state.loading){assert.equal(state.auto,'—');assert.doesNotMatch(state.context||'',/indisponível/i);}
  console.log('R376 inicialização real Classic',JSON.stringify(state));
  await p.waitForFunction(()=>document.documentElement.dataset.r332CatalogData==='ready'&&!!document.querySelector('#r373Hours')&&typeof allRows!=='undefined'&&allRows.length>0,{},{timeout:60000});
  const clear=()=>p.evaluate(()=>document.getElementById('clearFiltersTop').click());
  await clear();await p.waitForTimeout(400);
  const total=await p.evaluate(()=>filtered.length);assert.ok(total>100);
  const trigger=p.locator('#r373Hours');
  assert.equal((await trigger.innerText()).trim(),'Até 18h');
  const inspect=async width=>{
   await p.setViewportSize({width,height:844});
   const g=await p.locator('#mc862Toolbar').evaluate(row=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,h:r.height,radius:getComputedStyle(e).borderRadius,face:e.matches('#mc862Toggle,#mc135Auto')?{top:getComputedStyle(e,'::before').top,bottom:getComputedStyle(e,'::before').bottom}:null};};
    return {row:rect(row),buttons:[...row.querySelectorAll(':scope > button')].map(rect),scroll:row.scrollWidth-row.clientWidth,overflow:getComputedStyle(row).overflowX,status:rect(document.getElementById('mc862Status')),search:rect(document.getElementById('searchInput').closest('.search-wrap'))};
   });
   assert.equal(g.buttons.length,3);
   assert.ok(g.buttons.every(b=>b.h===44&&b.y===g.buttons[0].y&&b.radius===g.buttons[0].radius),JSON.stringify(g));
   assert.ok(g.buttons.slice(1).every((b,i)=>Math.abs(b.x-g.buttons[i].right-6)<=1),JSON.stringify(g));
   assert.equal(g.overflow,'auto');
   assert.ok(g.row.y-g.search.bottom>=6&&g.row.y-g.search.bottom<=8,JSON.stringify(g));
   assert.ok(g.buttons.slice(0,2).every(b=>b.face.top==='0px'&&b.face.bottom==='0px'),JSON.stringify(g));
   assert.ok(g.status.y-g.row.bottom>=10&&g.status.y-g.row.bottom<=14,JSON.stringify(g));
   if(width>=360)assert.ok(g.scroll<=1,JSON.stringify(g));
   console.log('R377 catálogo real',width,JSON.stringify(g));
  };
  for(const width of [320,360,390,430])await inspect(width);
  await p.setViewportSize({width:390,height:844});
  await trigger.click();
  await p.waitForFunction(()=>filtered.length===7&&filtered.every(window.__mobileHoursR373.allows));
  await p.locator('#mobileFundCards .r373-hour-mark:visible').first().waitFor({timeout:10000});
  assert.equal(await trigger.getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#r373HoursPanel').count(),0);
  assert.equal(await p.locator('#mc870Chips button').filter({hasText:'Até 18h'}).count(),0);
  const app=await p.evaluate(()=>filtered.filter(r=>r.__fundosMeta?.ic_aberto_captacao===true).length);
  assert.equal(app,7);
  await p.waitForFunction(()=>document.querySelectorAll('#mobileFundCards > .fund-card-mobile-v26').length===7&&perPage===10);
  assert.equal(await p.locator('#mc870Pager').isVisible(),false);
  assert.equal(await p.locator('#mc121PageControl').isVisible(),false);
  const ops=await p.locator('.mc120Row .r380-operations').filter({has:p.locator('.mc135AutoMark')}).first().evaluate(group=>({labels:[...group.children].map(m=>m.textContent),ys:[...group.children].map(m=>m.getBoundingClientRect().y),color:[...group.children].map(m=>getComputedStyle(m).color),theme:getComputedStyle(group).getPropertyValue('--radar-muted').trim(),clock:!!group.querySelector('.r382-hour-clock'),separator:group.querySelector('.r382-operation-separator')?.textContent,aria:group.querySelector('.r373-hour-mark')?.getAttribute('aria-label'),label:group.querySelector('.r382-hour-label')?.textContent}));
  assert.equal(ops.labels.length,2,JSON.stringify(ops));assert.ok(ops.ys[0]===ops.ys[1],JSON.stringify(ops));
  assert.equal(ops.color[0],ops.color[1],JSON.stringify(ops));assert.equal(ops.clock,true);assert.equal(ops.separator,'·');assert.equal(ops.aria,'Aplicação até 18h');assert.equal(ops.label,'Até 18h');
  console.log('R383 7 fundos sem paginação; indicações alinhadas',JSON.stringify(ops));
  for(const width of [320,360,390,430]){
   await p.setViewportSize({width,height:844});
   const lines=await p.locator('.mc120Row > .r380-operations').evaluateAll(groups=>groups.map(g=>({height:g.getBoundingClientRect().height,ys:[...g.children].map(m=>m.getBoundingClientRect().y),width:g.getBoundingClientRect().width,scroll:g.scrollWidth-g.clientWidth})));
   assert.equal(lines.length,7);assert.ok(lines.every(g=>g.ys[0]===g.ys[1]&&g.scroll<=1),width+' '+JSON.stringify(lines));
   console.log('R383 operational row',width,JSON.stringify(lines[0]));
  }
  await p.setViewportSize({width:390,height:844});
  await trigger.click();await p.waitForFunction(n=>filtered.length===n,total);
  assert.equal(await trigger.getAttribute('aria-pressed'),'false');
  await p.waitForFunction(()=>perPage===5&&document.querySelectorAll('#mobileFundCards > .fund-card-mobile-v26').length===5);
  assert.equal(await p.locator('#mc121PageControl').isVisible(),true);
  await trigger.click();await p.waitForFunction(()=>filtered.length===7);
  await clear();await p.waitForFunction(n=>filtered.length===n,total);
  assert.equal(await trigger.getAttribute('aria-pressed'),'false');
  await trigger.click();await p.waitForFunction(()=>filtered.length===7);
  await p.setViewportSize({width:1280,height:900});
  await p.waitForFunction(()=>!window.__mobileHoursR373.active()&&filtered.length>100);
  assert.equal(await trigger.isVisible(),false);
  console.log('R377 catálogo real: 7 fundos, linha única, toggle, limpar e desktop PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
