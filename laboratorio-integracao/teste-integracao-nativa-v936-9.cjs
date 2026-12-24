const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for(const width of [1440,390,1920,360]){
 const mobile=width<821,p=await browser.newPage({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))});
 p.setDefaultTimeout(18000);
 await p.goto(process.argv[2]+'?layout=validacao-nativa#catalogo',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__radarNativeBridgeV9369?.total===210);
 await p.locator('#sec-fundos').waitFor();
 assert.equal(await p.locator('#v936-host').count(),0);
 await p.waitForTimeout(700);
 const inspect=async name=>{
 console.log(width,name,await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.innerText.slice(0,550)]));
 await p.screenshot({path:process.argv[3]+'/'+width+'-'+name+'.png'});
 };
 await inspect('catalogo');
 if(mobile){
 const card=p.locator('#mobileFundCards .fund-card-mobile').first();
 await card.waitFor();
 assert.equal(await card.locator('[data-period="12m"]').first().textContent(),'21/12/2026');
 }
 if(!mobile){
 await p.locator('#searchInput').fill('7990');
 await p.waitForFunction(()=>filtered.length===1&&String(filtered[0].codfundo).endsWith('7990'));
 await inspect('busca');
 assert.ok(!(await p.locator('#tableBody').innerText()).includes('Rentab. 08/12'));
 assert.ok((await p.locator('#tableBody').innerText()).includes('Cota publicada 08/12'));
 const row=p.locator('#tableBody tr[data-idx]').first();
 assert.equal(await row.locator('[data-period="dia"]').first().textContent(),'21/12/2026');
 assert.equal(await row.locator('[data-period="ano"]').count(),0);
 await p.locator('#searchInput').fill('');
 }
 for(const [route,id] of [['comparador','comparWorkspaceV723'],['rankings','rankingsSection']]){
 await p.evaluate(r=>location.hash=r,route);await p.locator(mobile&&route==='rankings'?'#mr887:visible, #rankingsSection:visible':'#'+id).first().waitFor();await p.waitForTimeout(450);await inspect(route);
 if(route==='comparador'){
 await p.evaluate(()=>{for(const id of ['5395','5397']){const i=allRows.findIndex(r=>String(r.codfundo)===id);comparToggle(i,allRows[i],null)}abrirComparador()});
 await p.waitForTimeout(450);
 await inspect('comparacao');
 const body=await p.locator('#comparTable').evaluate(t=>t.textContent);
 console.log('comparacao',body.slice(0,700));
 assert.equal(await p.evaluate(()=>comparSet.size),2);
 assert.match(body,/21\/12\/2026/);
 assert.equal(await p.locator('#comparTable [data-period="ano"]').count(),0);
 await p.evaluate(()=>{fecharComparador();limparComparador()});await p.waitForTimeout(950);
 }
 }
 const check=await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369,rs=['5395','5397'].map(id=>allRows.find(r=>String(r.codfundo)===id));return [b.compare(rs,'mes').comparavel,b.compare(rs,'ano').comparavel,b.groups('dia')[0].total]});
 assert.deepEqual(check,[true,false,199]);await p.goto(process.argv[2]+'#catalogo',{waitUntil:'domcontentloaded'});await p.locator('#v936-host[data-ready="true"]').waitFor();assert.equal(await p.locator('#sec-fundos').isVisible(),false);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});