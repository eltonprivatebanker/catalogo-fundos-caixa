const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8765/';
const cases=[
 ['', 'catalogo'],['?financeiro=atual','catalogo'],
 ['?financeiro=anterior','catalogo'],['?financeiro=previa','catalogo'],
 ['?financeiro=periodos','catalogo'],['?financeiro=desconhecido','catalogo'],
 ['?financeiro=atual&aviso=ciclo-posterior&utm_source=teste','catalogo'],
 ['?financeiro=atual&teste=reserva','catalogo'],
 ['?financeiro=anterior','comparador'],['?financeiro=previa','rankings']
];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const c=await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800,serviceWorkers:'block'});
   const page=await c.newPage();
   for(const [query,view] of cases){
    await page.goto(base+query+'#'+view,{waitUntil:'domcontentloaded',timeout:60000});
    const host=page.locator('#v936-host[data-ready="true"]');
    await host.waitFor({timeout:60000});
    const u=new URL(page.url());assert.equal(u.hash,'#'+view);assert.equal(u.searchParams.has('financeiro'),false);assert.equal(u.searchParams.has('aviso'),false);assert.equal(u.searchParams.has('teste'),false);
    if(query.includes('utm_source'))assert.equal(u.searchParams.get('utm_source'),'teste');
    await host.locator('#'+view).waitFor({state:'visible'});
    assert.equal(await host.locator('.version-bar,#legacy-link').count(),0);
    if(view==='catalogo'){
     assert.match(await host.locator('#catalog-results').innerText(),/210 fundos/);
     await host.locator('#catalog-search').fill('6360');
     assert.match(await host.locator('[data-fii-monthly="2026-11"]').filter({visible:true}).innerText(),/78,21/);
    }
    console.log('OK URL pública',width,query||'(sem parâmetro)',view);
   }
   await page.goto(base+'?financeiro=atual&contingencia=tecnica#catalogo',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&typeof allRows!=='undefined'&&allRows.length===210,null,{timeout:90000});
   assert.equal(await page.locator('#v936-host').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-v936')),false);
   await page.route('**/dados-periodos-v936-3.b64',r=>r.fulfill({body:'aW52YWxpZA==',contentType:'text/plain'}));
   await page.goto(base+'?financeiro=atual#catalogo',{waitUntil:'domcontentloaded',timeout:60000});
   const failed=page.locator('#v936-host[data-ready="false"]');await failed.waitFor({timeout:60000});
   assert.equal(await failed.locator('#workspace').isVisible(),false);
   assert.equal(await failed.locator('#load-status a').count(),0);
   assert.equal(await page.locator('#sec-fundos').isVisible(),false);
   await page.unroute('**/dados-periodos-v936-3.b64');
   await failed.locator('#load-status button').click();
   await page.locator('#v936-host[data-ready="true"]').waitFor({timeout:60000});
   console.log('OK contingência técnica e nova tentativa sem dados antigos',width);
   await c.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
