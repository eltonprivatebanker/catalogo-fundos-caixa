'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.RADAR_CHROME_PATH?{executablePath:process.env.RADAR_CHROME_PATH}:{channel:'chrome'}),headless:true});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await p.addInitScript(()=>{localStorage.setItem('catalogo-caixa-mobile-view-v1','lista');localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({base:'classic',surface:'classic',accent:'classicBlue',density:'balanced'}));});
  await p.goto('http://127.0.0.1:8765/catalogo-fundos-caixa/#catalogo',{waitUntil:'commit'});
  await p.waitForFunction(()=>document.documentElement.dataset.r332CatalogData==='ready'&&window.__radarRotationR384&&window.__radarNavigateR220&&document.getElementById('r373Hours'),{},{timeout:60000});
  // Let delayed startup jobs drain before starting our measurement.
  await p.waitForTimeout(1800);
  const baseline=await p.evaluate(()=>filtered.length);
  await p.locator('#r373Hours').click();
  await p.waitForFunction(n=>document.getElementById('r373Hours')?.getAttribute('aria-pressed')==='true'&&filtered.length>0&&filtered.length<=n,baseline);
  const initialCatalog=await p.evaluate(()=>({count:filtered.length,pageSize:perPage}));
  const rotate=async (width,height,route,id,expectedMobile=true)=>{
   await p.setViewportSize({width,height});
   await p.waitForFunction(n=>{const s=window.__radarRotationR384.snapshot();return s&&!s.pending&&s.id>n;},id,{timeout:12000});
   const m=await p.evaluate(()=>window.__radarRotationR384.snapshot());
   assert.equal(m.route,route,JSON.stringify(m));assert.equal(m.to.w,width,JSON.stringify(m));assert.equal(m.to.h,height,JSON.stringify(m));assert.equal(m.to.mobile,expectedMobile,JSON.stringify(m));
   assert.ok(m.resize+m.visualResize>=1,JSON.stringify(m));assert.ok(Number.isFinite(m.totalMs)&&m.totalMs>=0,JSON.stringify(m));
   console.log('R384 rotação',JSON.stringify(m));return m;
  };
  let id=0;
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Profiler.enable');
  async function profileRotation(route,w,h,id){
   await cdp.send('Profiler.start');
   try{return await rotate(w,h,route,id);}
   finally{
    const {profile}=await cdp.send('Profiler.stop');
    const byId=new Map(profile.nodes.map(n=>[n.id,n.callFrame]));
    const time=new Map();
    for(let i=0;i<(profile.samples||[]).length;i++){const f=byId.get(profile.samples[i]);if(!f||f.functionName==='(idle)')continue;const key=f.functionName+' '+(f.url||'native').split('/').pop()+':'+(f.lineNumber+1);time.set(key,(time.get(key)||0)+(profile.timeDeltas?.[i]||0)/1000);}
    console.log('R385 CPU '+route,JSON.stringify([...time].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([fn,ms])=>({fn,ms:Math.round(ms)}))));
   }
  }
  for(const route of ['catalogo','comparador','rankings','mercado']){
   if(route!=='catalogo')await p.evaluate(route=>window.__radarNavigateR220(route),route);
   await p.waitForFunction(route=>document.documentElement.dataset.v875View===route&&document.getElementById('mf860Nav'),route);
   await p.waitForTimeout(500);
   await p.evaluate(()=>{window.__r384Nav=document.getElementById('mf860Nav');window.__r384Header=document.getElementById('mf860Header');});
   for(const [w,h] of [[780,390],[390,844]]){
    const m=await (w===780&&['rankings','mercado'].includes(route)?profileRotation(route,w,h,id):rotate(w,h,route,id));id=m.id;
    assert.equal(m.modeSwitches,0,JSON.stringify(m));
    assert.ok(m.skippedLegacy>0,JSON.stringify(m));
    assert.equal(await p.evaluate(route=>document.documentElement.dataset.v875View===route&&window.__r384Nav===document.getElementById('mf860Nav')&&window.__r384Header===document.getElementById('mf860Header'),route),true);
    if(route==='catalogo'){assert.equal(await p.locator('#r373Hours').getAttribute('aria-pressed'),'true');assert.deepEqual(await p.evaluate(()=>({count:filtered.length,pageSize:perPage})),initialCatalog);}
   }
  }
  // Crossing 820 is deliberately measured, not masked. It will motivate a separate change.
  const wide=await rotate(844,390,'mercado',id,false);id=wide.id;
  const back=await rotate(390,844,await p.evaluate(()=>document.documentElement.dataset.v875View),id,true);
  assert.equal(back.from.mobile,false);
  await p.evaluate(()=>window.__radarNavigateR220('catalogo'));
  await p.waitForSelector('#mf860Header .mf138-info');
  await p.locator('#mf860Header .mf138-info').click();
  await p.locator('.ra198-technical-toggle').click();
  await p.locator('[data-r384-rotation="time"]').waitFor();
  assert.match(await p.locator('[data-r384-rotation="time"] strong').innerText(),/\d+ ms/);
  assert.match(await p.locator('[data-r384-rotation="direction"] strong').innerText(),/horizontal.*vertical/);
  for(const route of ['catalogo','comparador','rankings','mercado']){
   const value=await p.locator('[data-r384-rotation="route-'+route+'"] strong').innerText();
   assert.match(value,/ ms.* \/ .*ms/,route+' '+value);
  }
  // Keep the technical panel open during a fresh rotation: it must update without reopening.
  await p.setViewportSize({width:699,height:330});
  await p.waitForFunction(()=>window.__radarRotationR384.snapshot()?.to.w===699&&!window.__radarRotationR384.snapshot()?.pending,{},{timeout:15000});
  assert.match(await p.locator('[data-r384-rotation="direction"] strong').innerText(),/vertical.*horizontal/);
  await p.setViewportSize({width:360,height:699});
  await p.waitForFunction(()=>window.__radarRotationR384.snapshot()?.to.w===360&&!window.__radarRotationR384.snapshot()?.pending,{},{timeout:15000});
  assert.match(await p.locator('[data-r384-rotation="direction"] strong').innerText(),/horizontal.*vertical/);
  console.log('R384 4 abas, estados, retorno de viewport e painel técnico PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
