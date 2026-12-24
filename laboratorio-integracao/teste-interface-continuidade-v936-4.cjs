const crypto=require('node:crypto');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8765/',out=process.argv[3]||'/tmp/v936/screens';
fs.mkdirSync(out,{recursive:true});
const url=(flag,route)=>base+'?financeiro='+flag+(flag==='atual'?'&contingencia=tecnica':'')+'#'+route;
async function ready(page){
 await page.locator('#v936-host[data-ready]').waitFor({timeout:60000});
 const state=await page.locator('#v936-host').getAttribute('data-ready');
 if(state!=='true')throw Error('Falha no host: '+await page.locator('#v936-host #load-status').textContent().catch(()=>'(sem status)'));
}
async function route(page,id){
 // Exercitar os links reais do Radar Fundos, e não somente mudar a hash.
 const nav=page.locator(page.viewportSize().width<800?'#mf860Nav':'#desktopAnchorNavV131');
 await nav.locator('a[href="#'+id+'"]').first().click();

 await page.waitForFunction(id=>document.documentElement.dataset.v875View===id,id,{timeout:15000});
 await page.locator('#v936-host #'+id).waitFor({state:'visible',timeout:15000});
}
async function visibleLegacy(page){
 const ids=['#sec-fundos','#comparWorkspaceV723','#rankingsSection','#comparOverlay','#comparBar','#v875-home'];
 return await page.evaluate(ids=>ids.filter(id=>{const e=document.querySelector(id);return e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'}),ids);
}
async function inspect(page,name){
 await page.screenshot({path:path.join(out,name+'.png'),fullPage:false});
}
async function testViewport(browser,w,h){
 const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:w<800,hasTouch:w<800});
 const errors=[];page.on('pageerror',e=>errors.push(String(e.message)));
 await page.goto(base+'#catalogo',{waitUntil:'domcontentloaded',timeout:60000});
 await ready(page);
 const host=page.locator('#v936-host');assert.equal(await host.evaluate(e=>e.parentElement.id),'v877-stage');
 if(w<800){
  const header=page.locator('#mf860Header');await header.waitFor({state:'visible',timeout:15000});
  assert.equal(await host.evaluate(e=>{const h=document.getElementById('mf860Header');return !!(h.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)}),true,'Header nativo precisa preceder o módulo.');
 }
 assert.equal(await page.evaluate(()=>window.__V936_AUDIT__.referencia_cvm),"2026-12-21");
 assert.match(await host.locator("#cycle-date").innerText(),/21\/12\/2026/);
 assert.equal(await page.evaluate(()=>window.__V936_AUDIT__.periodos_preservados),788);
 assert.equal(await page.evaluate(()=>window.__V936_AUDIT__.retificacoes),3);
 assert.equal(await page.evaluate(()=>window.__V936_PUBLICACAO__.autorizacao),'exibicao_publica_parcial');
 assert.equal(await host.locator('.version-bar,#legacy-link,#cycle-simulated,#catalog-state').count(),0);
 assert.doesNotMatch(await host.locator('#workspace').innerText(),/publicação parcial|Atualização parcial|retif\.|períodos atualizados|· atualizado/i);
 await host.locator('#catalog-date').selectOption('2026-12-21');
 assert.match(await host.locator('#catalog-results').innerText(),/199 fundos/);
 await host.locator('#catalog-date').selectOption('2026-12-08');
 assert.match(await host.locator('#catalog-results').innerText(),/5 fundos/);
 await host.locator('#catalog-date').selectOption('indisponivel');
 assert.match(await host.locator('#catalog-results').innerText(),/6 fundos/);
 await host.locator('#catalog-reset').click();
 assert.match(await host.locator('#catalog-results').innerText(),/210 fundos/);
 assert.equal(await page.evaluate(()=>window.__V936_AUDIT__.periodos_simulados),52);
 assert.deepEqual(await visibleLegacy(page),[]);
 const search=host.locator('#catalog-search');await search.fill('7990');
 const nominal=host.locator(w<800?'[data-card="7990"]':'[data-row="7990"]');
 assert.match(await nominal.locator('[data-period="dia"]').innerText(),/0,15%.*21\/12\/2026/s);
 await nominal.locator('[data-detail="7990"]').click();
 assert.match(await host.locator('#detail-content').innerText(),/21\/12\/2026/);
 assert.doesNotMatch(await host.locator('#detail-content').innerText(),/Retificação histórica|Atualização parcial|Atualizado \(conferido\)|Preservado|retif\./i);
 await host.locator('#details').evaluate(e=>e.close());
 await search.fill('5397');
 assert.match(await host.locator('#catalog-results').innerText(),/1 fundo encontrado/);
 await host.locator('#catalog-commercial summary').click();
 await host.locator('#catalog-risco').selectOption('Conservador');
 assert.match(await host.locator('#catalog-results').innerText(),/0 fundos encontrados/);
 await host.locator('#catalog-risco').selectOption('Arrojado');
 await host.locator('#catalog-maxTaxa').fill('1,99');
 assert.match(await host.locator('#catalog-results').innerText(),/0 fundos encontrados/);
 await host.locator('#catalog-maxTaxa').fill('2');
 assert.match(await host.locator('#catalog-results').innerText(),/1 fundo encontrado/);
 await inspect(page,w+'-filtros-comerciais');
 await host.locator('#catalog-commercial-reset').click();
 await host.locator('#catalog-commercial summary').click();

 let card=host.locator(w<800?'[data-card="5397"]':'[data-row="5397"]');
 assert.match(await card.locator('[data-period="mes"]').innerText(),/21\/12\/2026/);
 assert.match(await card.locator('[data-period="ano"]').innerText(),/08\/12\/2026/);
 await card.locator('[data-detail="5397"]').click();
 assert.equal(await host.locator('#details').evaluate(e=>e.open),true);
 assert.match(await host.locator('.commercial-detail').innerText(),/Arrojado/);
 assert.equal(await host.locator('.document-list a[href*="RG_5397.pdf"]').count(),1);
 if(w===1440){
  await host.locator('.document-list').scrollIntoViewIfNeeded();
  await inspect(page,w+'-documentos');
  const dialogBox=await host.locator('#details').boundingBox(),closeBox=await host.locator('#detail-close').boundingBox();
  assert.ok(closeBox.y>=dialogBox.y-1&&closeBox.y+closeBox.height<=dialogBox.y+dialogBox.height,'Fechar deve ficar visível no scroll do modal');
 }
 await inspect(page,w+'-detalhes');await host.locator('#detail-close').click();
 await card.locator('[data-toggle="5397"]').click();
 await search.fill('5395');card=host.locator(w<800?'[data-card="5395"]':'[data-row="5395"]');await card.locator('[data-toggle="5395"]').click();
 await route(page,'comparador');
 assert.equal(await host.locator('[data-comparison="mes"]').getAttribute('data-compatible'),'true');
 if(w<800){assert.equal(await page.locator('#v936CompareCount').innerText(),'2 de 6');assert.equal(await page.locator('#r271CompareCount').isVisible(),false);}
 assert.equal(await host.locator('[data-comparison="ano"]').getAttribute('data-compatible'),'false');
 assert.equal(await host.locator('[data-comparison="ano"] .metric-value').count(),0);
 assert.match(await host.locator('.compare-commercial').first().innerText(),/Arrojado/);
 if(w===1440){
  for(const format of ['csv','xlsx']){
   const [download]=await Promise.all([page.waitForEvent('download'),host.locator('[data-export="compare:'+format+'"]').click()]);
   const where=path.join(out,'comparador.'+format);await download.saveAs(where);assert.ok(fs.statSync(where).size>200);
   if(format==='csv'){assert.match(fs.readFileSync(where,'utf8'),/PUBLICAÇÃO PARCIAL/);assert.match(fs.readFileSync(where,'utf8'),/"Não"/);}
  }
  const [popup]=await Promise.all([page.waitForEvent('popup'),host.locator('[data-export="compare:print"]').click()]);
  assert.match(await popup.locator('body').innerText(),/PUBLICAÇÃO PARCIAL/);await popup.close();
 }
 await host.locator('#compare-commercial summary').click();
 await host.locator('#compare-risco').selectOption('Conservador');
 assert.match(await host.locator('#compare-count').textContent(),/2 de 6/);
 await host.locator('#compare-commercial-reset').click();
 await host.locator('#compare-commercial summary').click();
 await inspect(page,w+'-comparador');
 for(const code of ['6160','6447','5902','6397']){
  await host.locator('#compare-search').fill(code);
  await host.locator('#compare-pick').selectOption(code);
  await host.locator('#compare-add').click();
 }
 assert.match(await host.locator('#compare-count').textContent(),/6 de 6/);
 if(w<800)assert.equal(await page.locator('#v936CompareCount').innerText(),'6 de 6');
 assert.equal(await host.locator('.compare-table th').count(),7);
 if(w<800){
  const sc=host.locator('.compare-scroll');assert.equal(await sc.evaluate(e=>e.scrollWidth>e.clientWidth),true);
  const left=await sc.locator('thead th').first().evaluate(e=>e.getBoundingClientRect().left);
  await sc.evaluate(e=>{e.scrollLeft=e.scrollWidth});
  assert.ok(Math.abs(await sc.locator('thead th').first().evaluate(e=>e.getBoundingClientRect().left)-left)<2,'Coluna fixa se moveu');
 }
 await inspect(page,w+'-comparador-6');
 await host.locator('#compare-clear').click();assert.match(await host.locator('#compare-count').textContent(),/0 de 6/);
 if(w<800)assert.equal(await page.locator('#v936CompareCount').innerText(),'0 de 6');

 await route(page,'rankings');
 await host.locator('#rank-period').selectOption('mes');
 const group=host.locator('#rank-group');assert.equal(await group.locator('option').count(),2);
 await group.selectOption({index:0});assert.match(await host.locator('#rank-count').innerText(),/199/);
 await host.locator('#rank-commercial summary').click();await host.locator('#rank-risco').selectOption('Moderado');
 assert.match(await host.locator('#rank-count').innerText(),/98 fundos/);
 assert.equal(await host.locator(w<800?'.rank-pos':'.rank-table tbody tr td:first-child').first().innerText(),'1');
 await host.locator('#rank-commercial-reset').click();await host.locator('#rank-commercial summary').click();
 await inspect(page,w+'-rankings');
 await group.selectOption({index:1});assert.match(await host.locator('#rank-count').innerText(),/5 fundos/);
 await route(page,'catalogo');await search.fill('');await inspect(page,w+'-catalogo');
 assert.deepEqual(await visibleLegacy(page),[]);
 const box=await host.boundingBox();assert.ok(box&&box.width<=w+1,'Host transborda');
 // Início separado existe no desktop; o roteador nativo mobile remapeia início para catálogo.
 await page.evaluate(()=>{location.hash='inicio'});
 if(w===1440){
  await page.waitForFunction(()=>document.documentElement.dataset.v875View==='inicio',null,{timeout:15000});
  assert.equal(await host.isVisible(),false);
  await page.locator('#v875-home').waitFor({state:'visible',timeout:15000});
  const query=page.locator('#desktopHomeQueryD01');await query.waitFor({state:'visible',timeout:15000});await query.fill('7990');
  await page.locator('#d48HomeOption0').waitFor({state:'visible',timeout:15000});await page.locator('#d48HomeOption0').click();
  await page.waitForFunction(()=>document.documentElement.dataset.v875View==='catalogo');
  await host.locator('#details').waitFor({state:'visible',timeout:15000});
  assert.match(await host.locator('#detail-content').innerText(),/21\/12\/2026/);
 assert.doesNotMatch(await host.locator('#detail-content').innerText(),/Retificação histórica|Atualização parcial|Atualizado \(conferido\)|Preservado|retif\./i);
  await host.locator('#detail-close').click();
 }else{
  await page.waitForFunction(()=>document.documentElement.dataset.v875View==='catalogo',null,{timeout:15000});
  assert.equal(await host.isVisible(),true);
 }
 // Mercado nativo não foi substituído.
 await page.evaluate(()=>{location.hash='indicadores'});
 await page.waitForFunction(()=>document.documentElement.dataset.v875View==='mercado',null,{timeout:15000});
 assert.equal(await host.isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('OK interface Radar original',w+'x'+h,'catálogo, comparador, ranking, Mercado, bloqueio legado; erros nativos:',JSON.stringify(errors.slice(0,5)));
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const [w,h] of [[1440,900],[390,844],[360,800]])await testViewport(browser,w,h);
  const legacy=await browser.newPage({viewport:{width:1440,height:900}});
  await legacy.goto(url('atual','catalogo'),{waitUntil:'domcontentloaded',timeout:60000});
  await legacy.waitForFunction(()=>!document.documentElement.classList.contains('v93286-boot'),null,{timeout:60000});
  assert.equal(await legacy.locator('#v936-host').count(),0);assert.equal(await legacy.evaluate(()=>document.documentElement.hasAttribute('data-v936')),false);
  assert.equal(await legacy.locator('#sec-fundos').isVisible(),true);await legacy.close();
  const blocked=await browser.newPage({viewport:{width:390,height:844}});
  await blocked.route('**/dados-periodos-v936-3.b64',r=>r.fulfill({body:'aW52YWxpZA==',contentType:'text/plain'}));
  await blocked.goto(url('periodos','catalogo'),{waitUntil:'domcontentloaded',timeout:60000});
  await blocked.locator('#v936-host[data-ready="false"]').waitFor({timeout:60000});
  assert.equal(await blocked.locator('#v936-host #workspace').isVisible(),false);
  assert.deepEqual(await visibleLegacy(blocked),[]);
  assert.match(await blocked.locator('#v936-host #load-status').innerText(),/Dados indisponíveis no momento/);assert.equal(await blocked.locator('#v936-host #load-status button').innerText(),'Tentar novamente');assert.equal(await blocked.locator('#v936-host #load-status a').count(),0);await inspect(blocked,'blocked-tamper');await blocked.close();
  // Simulação de transporte, com JSON válido e hashes recompostos, sem inventar cotas.
  // Exercita a rejeição de uma publicação com run posterior, porém sem avanço financeiro.
  const p=JSON.parse(fs.readFileSync('laboratorio-integracao/publicacao-v934/atual.json'));
  const origin='laboratorio-integracao/previa-seletiva-v933-4/'+p.pasta+'/';
  const payload=fs.readFileSync(origin+'previa-dinamica-v932-9-5.json','utf8')+'\n';
  const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
  const m=JSON.parse(fs.readFileSync(origin+'manifesto-dinamico-v932-9-5.json'));
  m.sha256=hash(payload);const manifest=JSON.stringify(m);
  p.run_id+=1;p.pasta='run-'+p.run_id+'-'+p.tentativa;p.sha256_payload=m.sha256;p.sha256_manifesto=hash(manifest);
  const next=await browser.newPage({viewport:{width:1440,height:900}});
  await next.route('**/publicacao-v934/atual.json',r=>r.fulfill({body:JSON.stringify(p),contentType:'application/json'}));
  await next.route('**/'+p.pasta+'/manifesto-dinamico-v932-9-5.json',r=>r.fulfill({body:manifest,contentType:'application/json'}));
  await next.route('**/'+p.pasta+'/previa-dinamica-v932-9-5.json',r=>r.fulfill({body:payload,contentType:'application/json'}));
  await next.goto(base+'#catalogo',{waitUntil:'domcontentloaded',timeout:60000});
  // O transporte simula um run mais novo, mas contém os mesmos dados.
  // Não há avanço de referência: a aplicação deve bloquear, sem mostrar a interface anterior.
  await next.locator('#v936-host[data-ready="false"]').waitFor({timeout:60000});
  assert.equal(await next.locator('#v936-host #workspace').isVisible(),false);
  assert.match(await next.locator('#v936-host #load-status').innerText(),/Dados indisponíveis no momento/);
  assert.equal(await next.locator('#v936-ciclo-posterior').count(),0);
  await next.close();
  console.log('PASSOU: publicação padrão controlada; visão anterior preservada; run posterior sem avanço financeiro bloqueado; adulteração bloqueada sem fallback silencioso.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
