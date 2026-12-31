'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.goto('http://127.0.0.1:8765/catalogo-fundos-caixa/#catalogo',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.documentElement.dataset.r332CatalogData==='ready'&&!!document.querySelector('#r373Hours')&&typeof allRows!=='undefined'&&allRows.length>0,{},{timeout:60000});
  const clear=()=>p.evaluate(()=>document.getElementById('clearFiltersTop').click());
  await clear();await p.waitForTimeout(400);
  const total=await p.evaluate(()=>filtered.length);assert.ok(total>100);
  const trigger=p.locator('#r373Hours');
  await trigger.click();
  await p.waitForFunction(()=>filtered.length===8&&filtered.every(window.__mobileHoursR373.allows));
  await p.locator('#mobileFundCards .r373-hour-mark:visible').first().waitFor({timeout:10000});
  assert.equal(await trigger.getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('#r373HoursPanel').count(),0);
  assert.equal(await p.locator('#mc870Chips button').filter({hasText:'Após 17h'}).count(),0);
  const app=await p.evaluate(()=>filtered.filter(r=>r.__fundosMeta?.ic_aberto_captacao===true).length);
  assert.equal(app,7);
  await trigger.click();await p.waitForFunction(n=>filtered.length===n,total);
  assert.equal(await trigger.getAttribute('aria-pressed'),'false');
  await trigger.click();await p.waitForFunction(()=>filtered.length===8);
  await clear();await p.waitForFunction(n=>filtered.length===n,total);
  assert.equal(await trigger.getAttribute('aria-pressed'),'false');
  await trigger.click();await p.waitForFunction(()=>filtered.length===8);
  await p.setViewportSize({width:1280,height:900});
  await p.waitForFunction(()=>!window.__mobileHoursR373.active()&&filtered.length>100);
  assert.equal(await trigger.isVisible(),false);
  console.log('R375 catálogo real: após 17h, 8 fundos, 7 aplicações, toggle, limpar e desktop PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
