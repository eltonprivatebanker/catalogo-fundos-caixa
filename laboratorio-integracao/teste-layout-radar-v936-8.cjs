const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8765/',out=process.argv[3]||'/tmp/v9368/screens';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 for(const width of [1440,390,360,800]){
   const mobile=width<=820,p=await b.newPage({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.goto(base+'#catalogo',{waitUntil:'domcontentloaded'});const h=p.locator('#v936-host[data-ready="true"]');await h.waitFor({timeout:60000});
   assert.match(await h.locator('#catalog-results').innerText(),/210 fundos/);
   assert.equal(await h.locator('#catalog-quick [data-quick="catalog:auto"]').innerText(),'Resgate automático (13)');
   assert.equal(await h.locator('#catalog-quick [data-quick="catalog:mono"]').innerText(),'Excluir monoação (8)');
   assert.equal(await h.locator('#catalog-quick [data-quick="catalog:fmp"]').innerText(),'Excluir FMP / FGTS (9)');
   await h.locator('[data-quick="catalog:auto"]').click();assert.match(await h.locator('#catalog-results').innerText(),/13 fundos/);
   await h.locator('#catalog-reset').click();
   await h.locator('[data-quick="catalog:mono"]').click();await h.locator('[data-quick="catalog:fmp"]').click();assert.match(await h.locator('#catalog-results').innerText(),/193 fundos/);
   await h.locator('#catalog-reset').click();
   assert.match(await h.locator('#catalog-results').innerText(),/210 fundos/);
   if(!mobile){await h.locator('[data-category="Investimento Imobiliário"]').click();assert.match(await h.locator('#catalog-results').innerText(),/3 fundos/);await h.locator('#catalog-reset').click();}
   else assert.equal(await h.locator('#catalog-category').isVisible(),true);
   await h.locator('#catalog-size').selectOption('5');
   assert.equal(await h.locator(mobile?'.fund-card':'.catalog-table tbody tr').filter({visible:true}).count(),5);
   await h.locator('#catalog-size').selectOption('10');
   const bbox=await h.boundingBox();assert.ok(bbox.width<=width+1);
   const top=await h.locator(mobile?'.fund-card':'.catalog-table').first().boundingBox();assert.ok(top.y< (mobile?530:360),'Lista precisa iniciar na primeira tela: '+top.y);
   if(mobile)assert.equal(await h.locator('#catalog-title').evaluate(e=>e.getBoundingClientRect().height),1);
   await p.screenshot({path:path.join(out,width+'-catalogo.png')});
   await p.evaluate(()=>location.hash='comparador');await h.locator('#comparador').waitFor({state:'visible'});if(mobile)assert.equal(await h.locator('#compare-title').evaluate(e=>e.getBoundingClientRect().height),1);
   await p.screenshot({path:path.join(out,width+'-comparador-vazio.png')});
   await h.locator('#compare-search').fill('5395');await h.locator('#compare-pick').selectOption('5395');await h.locator('#compare-add').click();
   await h.locator('#compare-search').fill('5397');await h.locator('#compare-pick').selectOption('5397');await h.locator('#compare-add').click();
   assert.equal(await h.locator('[data-comparison="mes"]').getAttribute('data-compatible'),'true');
   assert.equal(await h.locator('[data-comparison="ano"]').getAttribute('data-compatible'),'false');
   await p.screenshot({path:path.join(out,width+'-comparador.png')});
   await p.evaluate(()=>location.hash='rankings');await h.locator('#rankings').waitFor({state:'visible'});if(mobile)assert.equal(await h.locator('#rank-title').evaluate(e=>e.getBoundingClientRect().height),1);
   await h.locator('[data-quick="rank:fmp"]').click();assert.equal(await h.locator('[data-rank="6600"]').count(),0);await h.locator('[data-quick="rank:fmp"]').click();
   await p.screenshot({path:path.join(out,width+'-rankings.png')});
   await p.evaluate(()=>location.hash='indicadores');
   await p.waitForFunction(()=>document.documentElement.dataset.v875View==='mercado'&&document.documentElement.dataset.v875Market==='indicadores',null,{timeout:20000});
   const table=p.locator('#monthlyIndicatorsV445 .monthly-indicators-table-v445');
   await table.locator('tbody tr').first().waitFor({state:'attached',timeout:30000});
   await p.waitForFunction(()=>{const t=document.querySelector('#monthlyIndicatorsRowsV445');return t&&(t.querySelector('td[data-market-indicator="sp500"]')||t.querySelector('.monthly-mobile-all-grid-v633,.monthly-mobile-all-grid-v634'));},null,{timeout:45000});
   if(mobile){
      await p.waitForFunction(()=>!!document.querySelector('#monthlyIndicatorsRowsV445 .monthly-mobile-all-grid-v633,#monthlyIndicatorsRowsV445 .monthly-mobile-all-grid-v634'),null,{timeout:20000});
      assert.equal(await table.locator('tbody tr').first().locator('td').count(),2);
      assert.ok(await table.locator('tbody tr').first().locator('details.mm897-month').count()>0,'Histórico mensal deve ser expansível');
   }
   await table.scrollIntoViewIfNeeded();
   await p.screenshot({path:path.join(out,width+'-historico-mercado.png')});
   assert.deepEqual(errs,[]);
   await p.close();console.log('OK densidade, filtros, cabeçalhos, comparador e Mercado',width);
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
