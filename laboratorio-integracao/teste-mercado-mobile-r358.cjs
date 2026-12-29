'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.RADAR_BASE||'http://127.0.0.1:8765/catalogo-fundos-caixa/';
const expected=JSON.parse(fs.readFileSync('mercado_atual.json','utf8')).cards;
const formatted=n=>n.toFixed(2).replace('.',',')+'%';
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await ctx.addInitScript(()=>{if(top===window)localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({base:'classic',surface:'classic',accent:'classicBlue',density:'balanced'}));});
 const page=await ctx.newPage();let requests=0,release;
 const gate=new Promise(r=>release=r),external=[];
 await page.route('**/mercado_atual.json*',async r=>{requests++;await gate;await r.continue();});
 await page.route(/https:\/\/(?:api\.bcb\.gov\.br|www\.bcb\.gov\.br)\/(?:dados\/serie\/bcdata\.sgs\.(?:432|433)|api\/servico\/sitebcb\/(?:copom\/comunicados|historicotaxasjuros))/,r=>{external.push(r.request().url());return r.abort();});
 try{
  await page.goto(base+'#indicadores',{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>document.documentElement.dataset.v875Market==='indicadores'&&document.querySelector('#r144Periods:not([hidden])'),{},{timeout:45000});
  assert.equal(await page.locator('#r144Periods button').count(),5);
  assert.equal(await page.locator('#monthlyIndicatorsV445 .monthly-indicators-tabs-v445').isVisible(),false,'legacy period controls flashed before data');
  assert.equal(await page.locator('#r144Periods').isVisible(),true);
 }finally{release();}
 await page.waitForFunction(()=>window.__radarPeekMarketR358?.()?.cards?.selic_meta,{},{timeout:30000});
 await page.goto(base+'#selic-cdi',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(wanted=>document.querySelector('#mc-selic')?.textContent===wanted&&document.querySelector('#selic-last-change')?.textContent!=='—'&&document.querySelector('#mc-cdi')?.textContent!=='—',formatted(expected.selic_meta.valor),{timeout:30000});
 assert.equal(await page.locator('#mc-cdi').textContent(),formatted(expected.cdi.valor));
 const selic=await page.locator('#mc-selic').evaluate(el=>({actual:getComputedStyle(el).color,normal:getComputedStyle(document.documentElement).getPropertyValue('--radar-text').trim()}));
 assert.ok(selic.actual&&selic.normal);
 await page.goto(base+'#inflacao',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(wanted=>document.querySelector('#inflationOverviewV932856 [data-iv56="current"]')?.textContent===wanted,'+'+formatted(expected.ipca.acum_12m),{timeout:30000});
 assert.equal(await page.locator('#inflationOverviewV932856 [data-iv56="monthly"]').textContent(),'+'+formatted(expected.ipca.ultimo_mes));
 await page.goto(base+'#selic-cdi',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#selic109Read strong')?.textContent.includes('%'),{},{timeout:30000});
 assert.equal(requests,1,'one snapshot request per page');
 assert.deepEqual(external,[],'no direct BCB requests for Selic/IPCA/Copom');
 console.log('R358 snapshot-first, stable period controls, stored rates/IPCA, no direct BCB, single request PASS');
 await ctx.close();
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
