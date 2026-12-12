const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
const ctx=await browser.newContext({viewport});const p=await ctx.newPage();await p.goto('http://127.0.0.1:8765/central-controle.html#homologacao');await p.waitForSelector('#h33-content:not([hidden])',{timeout:30000});await p.waitForFunction(()=>document.querySelector('#h33-count').textContent.includes('210 de 210'));assert.equal(await p.locator('#h33-kpis button').count(),4);
await p.locator('#h33-priority').selectOption('P0_sem_serie');assert.match(await p.locator('#h33-count').textContent(),/6 de 210/);
await p.locator('#h33-search').fill('5053');assert.match(await p.locator('#h33-count').textContent(),/1 de 210/);await p.locator('#h33-list button').click();assert.match(await p.locator('#h33-detail').textContent(),/SEBRAE/);
await p.locator('#h33-review-state').selectOption('em_revisao');await p.locator('#h33-review-note').fill('Teste local de evidência');await p.locator('#h33-save').click();await p.reload();await p.waitForSelector('#h33-content:not([hidden])');await p.locator('#h33-search').fill('5053');await p.locator('#h33-list button').click();assert.equal(await p.locator('#h33-review-state').inputValue(),'em_revisao');assert.equal(await p.locator('#h33-review-note').inputValue(),'Teste local de evidência');
await p.locator('#h33-clear').click();await p.locator('#h33-evidence').selectOption('ancoras');assert.match(await p.locator('#h33-count').textContent(),/25 de 210/);
await p.locator('#h33-clear').click();await p.locator('#h33-next').click();assert.match(await p.locator('#h33-page').textContent(),/Página 2/);
const overflow=await p.locator('#area-homologacao').evaluate(e=>e.scrollWidth-e.clientWidth);assert.ok(overflow<=4,'overflow '+overflow);
await p.locator('#area-tab-geral').click();assert.equal(await p.locator('#area-homologacao').isVisible(),false);await p.locator('#area-tab-homologacao').click();assert.equal(await p.locator('#area-homologacao').isVisible(),true);
await ctx.close();console.log('V933.3.2 navegador OK '+viewport.width);
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
