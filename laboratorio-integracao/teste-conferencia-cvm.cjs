const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),crypto=require('node:crypto');
const root='http://127.0.0.1:8766/',index=JSON.parse(fs.readFileSync('conferencia-cvm-dados/indice.json'));
const current=JSON.parse(fs.readFileSync('conferencia-cvm-dados/'+index.snapshots[0].arquivo));
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(root+'conferencia-cvm.html');
  await p.waitForFunction(()=>document.querySelector('#total').textContent==='210');
  assert.equal(await p.locator('#body tr').count(),210);
  assert.equal(await p.locator('#available').textContent(),String(current.cotas));
  assert.match(await p.locator('#catalogMeta').textContent(),/Base atual do catálogo/);
  const counts=await p.locator('.stats strong').allTextContents();
  assert.equal(Number(counts[2])+Number(counts[3]),current.cotas);
  const base=JSON.parse(fs.readFileSync('laboratorio-integracao/publicacao-v934/atual.json'));if(current.run_id===49930214972&&base.run_id===49747469844){assert.equal(counts[2],'136');assert.equal(counts[3],'68')}
  await p.locator('#q').fill('0058');assert.equal(await p.locator('#body tr').count(),1);
  assert.match(await p.locator('#body tr').innerText(),/SIICO 58 /);
  const bank=p.locator('#body input');await bank.fill('34,00');assert.notEqual(await p.locator('#body tr td').last().textContent(),'—');
  await p.locator('#q').fill('');await p.locator('#q').fill('0058');assert.equal(await p.locator('#body input').inputValue(),'34,00');
  await p.locator('#q').fill('');await p.locator('#filter').selectOption('missing');assert.equal(await p.locator('#body tr').count(),210-current.cotas);
  const download=await Promise.all([p.waitForEvent('download'),p.locator('#csv').click()]);assert.match(download[0].suggestedFilename(),/conferencia-cvm-\d{4}-\d{2}-\d{2}-run-/);
  await p.locator('#filter').selectOption('all');
  await p.locator('#reload').click();await p.waitForFunction(()=>document.querySelector('#total').textContent==='210');
  assert.deepEqual(errors,[]);
  await p.screenshot({path:'/tmp/conferencia-desktop.png'});
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,hasTouch:true});
  await mobile.goto(root+'conferencia-cvm.html');await mobile.waitForFunction(()=>document.querySelector('#total').textContent==='210');
  assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await mobile.screenshot({path:'/tmp/conferencia-mobile.png'});
  // Em caso de adulteração, não mostrar valores nem exportar.
  const broken=await browser.newPage();await broken.route('**/conferencia-cvm-dados/run-*.json',route=>route.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await broken.goto(root+'conferencia-cvm.html');await broken.waitForFunction(()=>document.querySelector('#meta').textContent.includes('Integridade'));
  assert.equal(await broken.locator('#body tr').count(),0);assert.equal(await broken.locator('#csv').isDisabled(),true);
  console.log('Central: busca, 210 produtos, base atual, filtro, CSV, mobile e proteção de integridade OK',counts);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
