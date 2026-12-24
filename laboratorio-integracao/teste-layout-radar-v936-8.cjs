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
   await p.screenshot({path:path.join(out,width+'-catalogo-refinado.png')});
   const fund=h.locator(mobile?'.fund-card':'.catalog-table tbody tr').filter({visible:true}).first();
   await fund.locator('[data-toggle]').click();assert.match(await h.locator('#catalog-compare-shortcut').innerText(),/1 selecionado/);
   await h.locator('#catalog-compare-shortcut').click();await h.locator('#comparador').waitFor({state:'visible'});await h.locator('#compare-clear').click();
   await p.evaluate(()=>location.hash='catalogo');await h.locator('#catalogo').waitFor({state:'visible'});
   await p.evaluate(()=>location.hash='comparador');await h.locator('#comparador').waitFor({state:'visible'});if(mobile)assert.equal(await h.locator('#compare-title').evaluate(e=>e.getBoundingClientRect().height),1);
   await p.screenshot({path:path.join(out,width+'-comparador-vazio.png')});
   await h.locator('#compare-search').fill('5395');await h.locator('#compare-pick').selectOption('5395');await h.locator('#compare-add').click();
   assert.match(await h.locator('.compare-single .compare-head-name').innerText(),/Sustentabilidade/);
   await h.locator('.compare-single [data-remove]').click();assert.equal(await h.locator('.compare-single').count(),0);
   await h.locator('#compare-pick').selectOption('5395');await h.locator('#compare-add').click();
   await h.locator('#compare-search').fill('5397');await h.locator('#compare-pick').selectOption('5397');await h.locator('#compare-add').click();
   assert.equal(await h.locator('[data-comparison="mes"]').getAttribute('data-compatible'),'true');
   assert.equal(await h.locator('[data-comparison="ano"]').getAttribute('data-compatible'),'false');
   const sc=h.locator('.compare-scroll');
   if(mobile&&width<=390){assert.ok(await sc.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'Dois fundos devem caber sem rolagem horizontal');}
   assert.equal(await h.locator('.compare-table thead th').count(),3);
   assert.match(await h.locator('[data-compare-fund="5395"] .compare-head-name').innerText(),/Sustentabilidade Empresarial/);
   if(width<=390)assert.ok(await h.locator('[data-compare-fund="5395"] .compare-head-name').evaluate(e=>{const node=e.firstChild,t=node.textContent,i=t.indexOf('Sustentabilidade'),r=document.createRange();r.setStart(node,i);r.setEnd(node,i+'Sustentabilidade'.length);return r.getClientRects().length===1;}),'O nome não pode quebrar uma palavra no meio');
   assert.ok(await h.locator('.compare-summary').innerText().then(t=>t.includes('Menor aplicação inicial')));
   assert.equal(await h.locator('.compare-quote').count(),1);
   const equalQuote=h.locator('.compare-quote td').nth(1);
   assert.equal(await equalQuote.locator('.quote-val').count(),1,'Cota idêntica não duplica');
   assert.equal(await h.locator('.compare-quote td').nth(2).locator('.quote-val').count(),2,'Cotas divergentes permanecem explícitas');
   assert.equal(await h.locator('[data-comparison="ano"] .period-cdi').count(),0);
   assert.equal(await h.locator('[data-comparison="mes"] .period-cdi').count(),2);
   await p.screenshot({path:path.join(out,width+'-comparador-refinado.png')});
   for(const code of ['6160','6447','5902','6397']){
     await h.locator('#compare-search').fill(code);await h.locator('#compare-pick').selectOption(code);await h.locator('#compare-add').click();
   }
   assert.equal(await h.locator('.compare-table thead th').count(),7);
   await sc.scrollIntoViewIfNeeded();await sc.evaluate(e=>{e.scrollLeft=0;e.scrollTop=0});
   const head=h.locator('.compare-table thead th').first(), before=await head.boundingBox();
   const dims=await sc.evaluate(e=>({w:e.scrollWidth-e.clientWidth,h:e.scrollHeight-e.clientHeight}));
   assert.ok(dims.h>20);
   await sc.evaluate(e=>{e.scrollTop=60;e.scrollLeft=e.scrollWidth});
   const after=await head.boundingBox();assert.ok(Math.abs(before.y-after.y)<2,'Cabeçalho perdeu referência na rolagem vertical');
   assert.ok(Math.abs(before.x-after.x)<2,'Indicador perdeu referência na rolagem horizontal');
   if(mobile){assert.ok(dims.w>20);assert.equal(await h.locator('.compare-scroll-hint').isVisible(),true);}
   await p.screenshot({path:path.join(out,width+'-comparador-rolagem.png')});
   await h.locator('[data-compare-fund="6397"] [data-remove]').click();
   assert.equal(await h.locator('.compare-table thead th').count(),6);
   await h.locator('#compare-clear').click();assert.equal(await h.locator('.compare-table').count(),0);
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
