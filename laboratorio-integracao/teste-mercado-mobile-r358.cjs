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
 // R359: first-paint contract, with idle legacy conversion disabled.
 const fresh=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await fresh.addInitScript(()=>{if(top!==window)return;localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({base:'classic',surface:'classic',accent:'classicBlue',density:'balanced'}));window.requestIdleCallback=()=>1;window.__r359Frames=[];const sample=()=>{const root=document.documentElement,outer=document.querySelector('#monthlyIndicatorsV445'),card=document.querySelector('#monthlyComparisonChartV580');if(root.dataset.r332Interface==='ready'&&root.dataset.v875Market==='comparar'&&outer&&card&&card.getBoundingClientRect().width>0){window.__r359Frames.push({outer:getComputedStyle(outer).backgroundColor,card:getComputedStyle(card).backgroundColor});}if(window.__r359Frames.length<45)requestAnimationFrame(sample);};requestAnimationFrame(sample);});
 const freshPage=await fresh.newPage();
 await freshPage.goto(base+'#comparar-indices',{waitUntil:'domcontentloaded'});
 await freshPage.waitForFunction(()=>window.__r359Frames.length>=15,{},{timeout:45000});
 const frames=await freshPage.evaluate(()=>window.__r359Frames);
 assert.ok(frames.every(f=>f.outer==='rgba(0, 0, 0, 0)'&&f.card==='rgb(255, 255, 255)'),JSON.stringify(frames));
 await freshPage.goto(base+'#focus',{waitUntil:'domcontentloaded'});
 const focusYear=String(JSON.parse(fs.readFileSync('mercado_atual.json','utf8')).atualizado_em).slice(6,10);
 const focus=JSON.parse(fs.readFileSync('mercado_atual.json','utf8')).focus;
 await freshPage.waitForSelector('#focus115Panel tbody tr');
 const selicRow=freshPage.locator('#focus115Panel tbody tr').filter({has:freshPage.locator('button[data-focus115="Selic"]')});
 assert.equal(await freshPage.locator('#focus115Panel [data-r359-vigente]').count(),0);
 if(!focus.Selic?.[focusYear]){
  assert.equal(await selicRow.locator('td').first().textContent(),'—');
  await selicRow.locator('button').click();
  assert.match(await freshPage.locator('#focus115Detail').textContent(),/Sem projeção/);
 }

 // R360: real canvas pixels outside the final plot edge, not just marker geometry.
 await freshPage.goto(base+'#comparar-indices',{waitUntil:'domcontentloaded'});
 await freshPage.waitForFunction(()=>document.querySelector('#monthlyComparisonChartV580[data-r360-ready]')&&window.Chart?.getChart('goldComparisonCanvasV865')?.data?.datasets?.length,{},{timeout:45000});
 for(const width of [320,390,430]){
  await freshPage.setViewportSize({width,height:844});
  for(const range of ['year','12m','24m','36m']){
   await freshPage.locator('[data-gold-range-v865="'+range+'"]').click();
   await freshPage.waitForFunction(()=>{const c=window.Chart?.getChart('goldComparisonCanvasV865');return c&&c.chartArea&&c.width>0&&c.$mc107Index===c.data.labels.length-1;});
   const check=await freshPage.evaluate(()=>{
    const c=Chart.getChart('goldComparisonCanvasV865'),a=c.chartArea,dpr=c.currentDevicePixelRatio,ctx=c.ctx;
    const i=c.$mc107Index,x=c.scales.x.getPixelForValue(i),points=[];
    c.data.datasets.forEach((ds,j)=>{
     const p=c.getDatasetMeta(j).data[i];
     if(!p||p.skip||ds.data[i]==null)return;
     if(c.data.datasets.slice(j+1).some((other,k)=>other.data[i]!=null&&Math.abs(c.getDatasetMeta(j+k+1).data[i]?.y-p.y)<8))return;
     const [r,g,b]=ds.borderColor.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
     // At least one fully colored pixel 1.5–2.5 CSS px past the chart area.
     let colored=false;
     for(let dx=1.5;dx<=2.5;dx+=.5)for(let dy=-1;dy<=1;dy+=.5){
      const q=ctx.getImageData(Math.round((x+dx)*dpr),Math.round((p.y+dy)*dpr),1,1).data;
      if(q[3]>200&&Math.abs(q[0]-r)+Math.abs(q[1]-g)+Math.abs(q[2]-b)<90)colored=true;
     }
     points.push({name:ds.label,colored});
    });
    return {points,room:c.width-x,axisRoom:x-a.right,legacy:getComputedStyle(document.querySelector('.monthly-comparison-canvas-wrap-v580')).display,animation:c.options.animation};
   });
   assert.ok(check.points.length>0&&check.points.every(p=>p.colored),JSON.stringify({width,range,...check}));
   assert.ok(check.room>=5&&Math.abs(check.axisRoom)<1,JSON.stringify(check));
   assert.equal(check.legacy,'none');assert.equal(check.animation,false);
  }
 }
 console.log('R360 full endpoint pixels at 320/390/430 px across four ranges PASS');
 await fresh.close();
 console.log('R359 first visible comparison frames without idle conversion and Focus projection-only table PASS');

}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
