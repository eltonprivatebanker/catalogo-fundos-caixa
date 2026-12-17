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
  // A cota nova e a serie historica sao diferentes eixos; as rentabilidades nao vazam no CSV.
  await p.locator('#filter').selectOption('exact-newer');
  const newer=await p.locator('#body tr').count();
  if(current.run_id===49970603736&&base.run_id===49970603736){assert.equal(newer,0);assert.deepEqual(counts,['210','204','204','0']);}
  for(const tr of await p.locator('#body tr').all()){
    assert.match(await tr.locator('td').nth(9).innerText(),/CNPJ coincide · cota mais recente localizada/);
    for(let i=5;i<=8;i++)assert.equal(await tr.locator('td').nth(i).textContent(),'—');
  }
  if(newer){
    const dl=await Promise.all([p.waitForEvent('download'),p.locator('#csv').click()]);
    assert.match(fs.readFileSync(await dl[0].path(),'utf8'),/Identidade da cota/);
  }
  await p.locator('#filter').selectOption('pontual-integrada');
  if(current.run_id===49970603736&&base.run_id===49970603736){
    assert.equal(await p.locator('#body tr').count(),31);
    assert.match(await p.locator('#quoteMeta').textContent(),/31 cotas pontuais.*173 séries/);
    for(const tr of await p.locator('#body tr').all()){
      assert.match(await tr.locator('td').nth(1).innerText(),/14\/12\/2026.*Série: 08\/12\/2026/s);
      for(let i=5;i<=8;i++)assert.equal(await tr.locator('td').nth(i).textContent(),'—');
    }
    await p.locator('#q').fill('8515');assert.equal(await p.locator('#body tr').count(),1);
    assert.match(await p.locator('#body tr').innerText(),/subclasse 7TMPF1787344237/);
    assert.equal(await p.locator('#body input').isDisabled(),false);
    const cvm=await p.locator('#body tr td').nth(4).textContent();
    assert.equal(await p.locator('#body tr td').nth(2).textContent(),cvm);
    const dl=await Promise.all([p.waitForEvent('download'),p.locator('#csv').click()]);
    const csv=fs.readFileSync(await dl[0].path(),'utf8');
    assert.match(csv,/Data série financeira do catálogo/);assert.match(csv,/08\/12\/2026/);
    assert.match(csv,/Cota coincide · série em conferência/);
    await p.locator('#q').fill('');
  }
  await p.locator('#filter').selectOption('all');
  await p.locator('#q').fill('0058');assert.equal(await p.locator('#body tr').count(),1);
  assert.match(await p.locator('#body tr').innerText(),/SIICO 58 /);
  const bank=p.locator('#body input');await bank.fill('34,00');assert.notEqual(await p.locator('#body tr td').last().textContent(),'—');
  await p.locator('#q').fill('');await p.locator('#q').fill('0058');assert.equal(await p.locator('#body input').inputValue(),'34,00');
  await p.locator('#q').fill('');await p.locator('#filter').selectOption('missing');assert.equal(await p.locator('#body tr').count(),210-current.cotas);
  const download=await Promise.all([p.waitForEvent('download'),p.locator('#csv').click()]);assert.match(download[0].suggestedFilename(),/conferencia-cvm-\d{4}-\d{2}-\d{2}-run-/);
  await p.locator('#filter').selectOption('all');
  assert.equal(await p.locator('#history option').count(),index.snapshots.length);
  await p.locator('#history').selectOption('run-48574467796-1.json');
  await p.waitForFunction(()=>document.querySelector('#meta').textContent.includes('08/12/2026')&&document.querySelector('#total').textContent==='210');
  assert.match(await p.locator('#source').textContent(),/Referência histórica preservada/);
  assert.equal(await p.locator('#available').textContent(),'204');
  assert.equal(await p.locator('#body tr').count(),210);
  await p.locator('#q').fill('0058');
  assert.equal(await p.locator('#body input').inputValue(),'');
  assert.match(await p.locator('#body tr td').nth(4).innerText(),/07\/12\/2026/);
  await p.locator('#q').fill('');
  const historicalDownload=await Promise.all([p.waitForEvent('download'),p.locator('#csv').click()]);
  assert.match(historicalDownload[0].suggestedFilename(),/2026-12-08/);
  await p.locator('#history').selectOption(index.snapshots[0].arquivo);
  await p.waitForFunction(ref=>document.querySelector('#meta').textContent.includes(ref)&&document.querySelector('#total').textContent==='210',current.referencia.split('-').reverse().join('/'));
  await p.locator('#q').fill('0058');assert.equal(await p.locator('#body input').inputValue(),'34,00');
  await p.locator('#q').fill('');
  const redirected=await browser.newPage();await redirected.goto(root+'conferencia-cvm-20261208.html');
  await redirected.waitForURL('**/conferencia-cvm.html');
  await redirected.waitForFunction(()=>document.querySelector('#total').textContent==='210');
  assert.ok((await redirected.locator('#meta').textContent()).includes(current.referencia.split('-').reverse().join('/')));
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
  // Camada pontual adulterada: preserva series e nao finge coincidencia.
  const partial=await browser.newPage();await partial.route('**/conferencia-cvm-dados/cotas-pontuais-run-*.json',r=>r.fulfill({status:200,contentType:'application/json',body:'{}'}));
  await partial.goto(root+'conferencia-cvm.html');await partial.waitForFunction(()=>document.querySelector('#total').textContent==='210');
  assert.match(await partial.locator('#catalogMeta').textContent(),/Cotas pontuais indisponíveis/);
  if(current.run_id===49970603736&&base.run_id===49970603736)assert.deepEqual(await partial.locator('.stats strong').allTextContents(),['210','204','173','31']);
  console.log('Central: busca, 210 produtos, base atual, filtro, CSV, mobile e proteção de integridade OK',counts);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


