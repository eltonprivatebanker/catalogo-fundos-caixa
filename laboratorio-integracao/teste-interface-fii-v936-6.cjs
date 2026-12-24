const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8765/',out=process.argv[3]||'/tmp/v9366/screens';
fs.mkdirSync(out,{recursive:true});
const expected={'5859':'77,73','6360':'78,21','6589':'72,63'};
async function ready(page){
 await page.locator('#v936-host[data-ready="true"]').waitFor({timeout:60000});
 return page.locator('#v936-host');
}
async function inspect(browser,width,height){
 const mobile=width<800,page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 await page.goto(base+'#catalogo',{waitUntil:'domcontentloaded',timeout:60000});
 const h=await ready(page),search=h.locator('#catalog-search');
 assert.match(await h.locator('#catalog-results').innerText(),/210 fundos/);
 assert.equal(await h.locator('.version-bar,#legacy-link').count(),0);
 const loc=code=>h.locator(mobile?'[data-card="'+code+'"]':'[data-row="'+code+'"]');
 for(const [id,value] of Object.entries(expected)){
  await search.fill(id);await loc(id).waitFor({state:'visible'});
  const r=loc(id),monthly=r.locator('[data-fii-monthly="2026-11"]');
  assert.ok(await monthly.isVisible());
  assert.match(await monthly.innerText(),new RegExp(value));
  assert.match(await monthly.innerText(),/Cota patrimonial/);
  assert.match(await monthly.innerText(),/nov\/2026/);
  assert.match(await monthly.innerText(),/Sem série diária/);
  assert.equal(await r.locator('[data-period]').count(),0);
  if(!mobile)assert.equal(await r.locator('.fii-monthly-cell').getAttribute('colspan'),'6');
  assert.ok(await monthly.evaluate(n=>n.scrollWidth<=n.clientWidth+1),'resumo mensal sem estouro');
  if(id==='5859')await page.screenshot({path:path.join(out,width+'-catalogo-fii.png')});
  await r.locator('[data-detail="'+id+'"]').click();
  const d=h.locator('#details');
  assert.ok(await d.isVisible());
  assert.match(await d.locator('[data-fii-quote]').innerText(),new RegExp(value));
  assert.equal(await d.locator('.detail-period').count(),0);
  assert.equal(await d.locator('.fii-history tbody tr').count(),11);
  assert.match(await d.locator('.fii-history tbody tr').first().textContent(),/nov\/2026/);
  assert.match(await d.locator('.fii-history tbody tr').last().textContent(),/jan\/2026/);
  assert.match(await d.locator('.fii-detail-stats').innerText(),/Patrimônio líquido/);
  assert.equal(await d.locator('.fii-source-note a').getAttribute('href'),'https://dados.cvm.gov.br/dataset/fii-doc-inf_mensal');
  if(id==='5859'){
   await page.screenshot({path:path.join(out,width+'-detalhe-fii.png')});
   await d.locator('.fii-history summary').click();
   assert.ok(await d.locator('.fii-history tbody tr').first().isVisible());
   await page.screenshot({path:path.join(out,width+'-historico-fii.png')});
  }
  await h.locator('#detail-close').click();
 }
 await search.fill('5395');
 assert.equal(await loc('5395').locator('[data-fii-monthly]').count(),0);
 assert.equal(await loc('5395').locator('[data-period]').count(),4);
 await loc('5395').locator('[data-toggle="5395"]').click();
 await search.fill('5859');await loc('5859').locator('[data-toggle="5859"]').click();
 await page.evaluate(()=>location.hash='comparador');
 await h.locator('#comparador').waitFor({state:'visible'});
 assert.equal(await h.locator('#compare-content [data-fii-monthly]').count(),0);
 for(const period of ['dia','mes','ano','12m']){
  assert.equal(await h.locator('[data-comparison="'+period+'"]').getAttribute('data-compatible'),'false');
  assert.equal(await h.locator('[data-comparison="'+period+'"] .metric-value').count(),0);
 }
 await page.evaluate(()=>location.hash='rankings');
 await h.locator('#rankings').waitFor({state:'visible'});
 await h.locator('#rank-category').selectOption('Investimento Imobiliário');
 assert.match(await h.locator('#rank-count').innerText(),/0 fundos/);
 assert.equal(await h.locator('[data-fii-monthly]').filter({visible:true}).count(),0);
 await page.close();console.log('OK FII, catálogo, detalhes, histórico, comparador e ranking',width);
}
async function isolatedFail(browser){
 const p=await browser.newPage({viewport:{width:1440,height:850}});
 await p.route('**/fii-mensal-v936-6.json',r=>r.fulfill({status:503,body:'indisponível'})); 
 await p.goto(base+'#catalogo',{waitUntil:'domcontentloaded',timeout:60000});const h=await ready(p);
 await h.locator('#catalog-search').fill('5859');
 const row=h.locator('[data-row="5859"]');assert.equal(await row.locator('[data-fii-monthly]').count(),0);
 assert.equal(await row.locator('[data-period]').count(),4);assert.match(await row.innerText(),/Sem cota/);
 await h.locator('#catalog-search').fill('5395');assert.match(await h.locator('[data-row="5395"] [data-period="dia"]').innerText(),/21\/12\/2026/);
 await p.close();console.log('OK falha isolada do arquivo mensal, catálogo diário preservado');
}
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox']});try{for(const [w,h] of [[1440,900],[390,844],[360,800]])await inspect(browser,w,h);await isolatedFail(browser);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
