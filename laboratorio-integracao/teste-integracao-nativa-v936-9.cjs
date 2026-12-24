const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const ptr=JSON.parse(fs.readFileSync('laboratorio-integracao/publicacao-v934/atual.json'));
 const latest=Object.keys(ptr.resumo.datas_financeiras).filter(d=>d!=='sem_cota').sort().at(-1);
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for(const width of [1440,390,1920,360]){
 const mobile=width<821,p=await browser.newPage({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 p.on('pageerror',e=>console.log('pageerror',e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))});
 p.setDefaultTimeout(18000);
 await p.goto(process.argv[2]+'#catalogo',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__radarNativeBridgeV9369?.total===210);
 await p.locator('#sec-fundos').waitFor();
 assert.equal(await p.locator('#v936-host').count(),0);
 await p.waitForTimeout(700);
 assert.equal(await p.evaluate(()=>String(window.__v93295Run)),String(ptr.run_id));
 const data=await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369,fields={dia:'Variacao Dia (%)',mes:'Acum. Mes (%)',ano:'Acum. Ano (%)','12m':'Acum. 12M (%)'};let total=0,errors=[];for(const r of allRows)for(const [period,field] of Object.entries(fields)){const t=b.period(r,period);total++;if(t.disponivel?Math.abs(Number(String(r[field]).replace(',','.'))-Number(t.valor))>1e-10:String(r[field]).trim()!=='')errors.push([r.codfundo,period,r[field],t.valor]);}return {total,errors,latest:b.groups('dia').map(g=>g.fim).sort().at(-1)}});
 assert.equal(data.total,840);assert.deepEqual(data.errors,[]);assert.equal(data.latest,latest);
 const inspect=async name=>{
 console.log(width,name,await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.innerText.slice(0,550)]));
 await p.screenshot({path:process.argv[3]+'/'+width+'-'+name+'.png'});
 };
 await inspect('catalogo');
 if(mobile){
 const card=p.locator('#mobileFundCards .fund-card-mobile').first();
 await card.waitFor();
 const expected=await card.evaluate(c=>window.__radarNativeBridgeV9369.period(filtered[Number(c.dataset.idx)],'12m').referenciaBR);
 const cell=card.locator('[data-period="12m"]').first();
 if(expected)assert.equal(await cell.textContent(),expected);else assert.equal(await cell.count(),0);
 }
 if(!mobile){
 await p.locator('#searchInput').fill('7990');
 await p.waitForFunction(()=>filtered.length===1&&String(filtered[0].codfundo).endsWith('7990'));
 await p.waitForFunction(()=>document.querySelector('#tableBody')?.innerText.includes('Cota publicada 08/12'));
 await inspect('busca');
 assert.ok(!(await p.locator('#tableBody').innerText()).includes('Rentab. 08/12'));
 assert.ok((await p.locator('#tableBody').innerText()).includes('Cota publicada 08/12'));
 const row=p.locator('#tableBody tr[data-idx]').first();
 const expected=await row.evaluate(c=>window.__radarNativeBridgeV9369.period(filtered[Number(c.dataset.idx)],'dia').referenciaBR);
 assert.equal(await row.locator('[data-period="dia"]').first().textContent(),expected);
 assert.equal(await row.locator('[data-period="ano"]').count(),0);
 await p.locator('#searchInput').fill('');
 }
 for(const [route,id] of [['comparador','comparWorkspaceV723'],['rankings','rankingsSection']]){
 await p.evaluate(r=>location.hash=r,route);await p.locator(mobile&&route==='rankings'?'#mr887:visible, #rankingsSection:visible':'#'+id).first().waitFor();await p.waitForTimeout(450);await inspect(route);
 if(route==='comparador'){
 const pair=await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369,g=b.groups('mes').find(g=>g.total>=2);return {ids:g.siicos.slice(0,2),date:g.fim.split('-').reverse().join('/')};});
 await p.evaluate(ids=>{for(const id of ids){const i=allRows.findIndex(r=>String(r.codfundo)===id);comparToggle(i,allRows[i],null)}abrirComparador()},pair.ids);
 await p.waitForTimeout(450);
 await inspect('comparacao');
 const body=await p.locator('#comparTable').evaluate(t=>t.textContent);
 console.log('comparacao',body.slice(0,700));
 assert.equal(await p.evaluate(()=>comparSet.size),2);
 assert.ok(body.includes(pair.date));
 assert.equal(await p.locator('#comparTable [data-period="mes"]').count(),2);
 await p.evaluate(()=>{fecharComparador();limparComparador()});await p.waitForTimeout(950);
 const mixed=await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369,gs=b.groups('mes');return [gs[0].siicos[0],gs.find(g=>g.fim!==gs[0].fim).siicos[0]];});
 await p.evaluate(ids=>{for(const id of ids){const i=allRows.findIndex(r=>String(r.codfundo)===id);comparToggle(i,allRows[i],null)}abrirComparador()},mixed);
 await p.waitForTimeout(500);
 assert.equal(await p.locator('#comparTable [data-period="mes"]').count(),0);
 await inspect('comparacao-datas-distintas');
 await p.evaluate(()=>{fecharComparador();limparComparador()});await p.waitForTimeout(950);
 }
 }
 const check=await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369;return ['dia','mes','ano','12m'].every(period=>{const g=b.groups(period).find(g=>g.fim===window.__v93295RankDate);const rows=v93295RankRows(allRows,period);return g?rows.length===g.total&&rows.every(r=>g.siicos.includes(String(r.codfundo))):rows.length===0;})});
 assert.ok(check);await p.goto(process.argv[2]+'?layout=periodos#catalogo',{waitUntil:'domcontentloaded'});await p.locator('#v936-host[data-ready="true"]').waitFor();assert.equal(await p.locator('#sec-fundos').isVisible(),false);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});