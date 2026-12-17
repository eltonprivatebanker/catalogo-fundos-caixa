const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const dir="conferencia-cvm-dados/",ptr=JSON.parse(fs.readFileSync(dir+"cotas-pontuais-atual.json"));
const quotes=JSON.parse(fs.readFileSync(dir+ptr.arquivo));
const published=JSON.parse(fs.readFileSync("laboratorio-integracao/publicacao-v934/atual.json"));
const root="http://127.0.0.1:8765/index.html";
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 for(const width of [1440,390]){
  const c=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390,serviceWorkers:"block"}),p=await c.newPage();
  await p.goto(root+"#catalogo",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&window.__V9352_QUOTE_AUDIT__?.estado==="ativo",{},{timeout:90000});
  assert.deepEqual(await p.evaluate(()=>window.__V9352_QUOTE_AUDIT__),{estado:"ativo",pontuais:31,total:204,referencias:{"2026-12-14":204},homologado:false});
  assert.match(await p.locator("#v9352Coverage").textContent(),/204 cotas CVM localizadas · 204 em 14\/12\/2026 · 31/);
  const original=await p.evaluate(()=>allRows.map(r=>[r.codfundo,r["Cota (R$)"],r["Data Rentabilidade Ref"],r["Variacao Dia (%)"],r["Acum. Mes (%)"],r["Acum. Ano (%)"],r["Acum. 12M (%)"],v927CdiRatio(r)]));
  const counts=await p.evaluate(()=>Object.fromEntries([...new Set(allRows.map(r=>r["Data Rentabilidade Ref"]||"sem_cota"))].map(d=>[d,allRows.filter(r=>(r["Data Rentabilidade Ref"]||"sem_cota")===d).length])));
  assert.deepEqual(counts,{"08/12/2026":31,"14/12/2026":173,sem_cota:6});
  for(const sid of ["5911","8515"]){
   // Render the actual catalogue row after selecting the exact product by code.
   await p.evaluate(sid=>{const input=document.getElementById("searchInput");input.value=sid;input.dispatchEvent(new Event("input",{bubbles:true}));},sid);
   const sel=width===390?"#mobileFundCards .v9352-quote":"#tableBody .v9352-quote";
   const note=p.locator(sel+'[data-siico="'+sid+'"]');await note.waitFor({state:"visible",timeout:30000});
   assert.equal(await note.getAttribute("data-data-cota"),"2026-12-14");assert.equal(await note.getAttribute("data-data-serie"),"2026-12-08");
   const q=quotes.registros.find(x=>x.siico===sid);
   assert.match(await note.innerText(),/Cota CVM 14\/12/);assert.match(await note.innerText(),/Rentab\. 08\/12/);
   assert.ok((await note.getAttribute("title")).includes(q.cota.replace(".",",")));
   if(sid==="8515")assert.match(await note.getAttribute("title"),/7TMPF1787344237/);
   if(width===390){const card=note.locator("xpath=ancestor::article");assert.ok(await card.locator(".fund-metric-label[data-v9352-series]").count()>0)}
   if(width===1440){assert.equal(await note.locator("xpath=ancestor::tr").locator(".v923-fund-source").isVisible(),false)}
  }
  await p.evaluate(()=>{const input=document.getElementById("searchInput");input.value="7938";input.dispatchEvent(new Event("input",{bubbles:true}));});
  await p.waitForFunction(()=>filtered.some(r=>String(r.codfundo).replace(/^0+/,"")==="7938"));assert.equal(await p.locator('.v9352-quote[data-siico="7938"]').count(),0);
  assert.deepEqual(await p.evaluate(()=>allRows.map(r=>[r.codfundo,r["Cota (R$)"],r["Data Rentabilidade Ref"],r["Variacao Dia (%)"],r["Acum. Mes (%)"],r["Acum. Ano (%)"],r["Acum. 12M (%)"],v927CdiRatio(r)])),original);
  assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),published.sha256_payload);
  await p.evaluate(()=>location.hash="#rankings");
  await p.waitForFunction(()=>document.documentElement.dataset.v875View==="rankings");
  assert.equal(await p.locator("#v9352Coverage").isVisible(),false);
  assert.equal(await p.evaluate(()=>v93295RankRows(allRows).length),173);
  const compare=await p.evaluate(()=>{const a=allRows.find(r=>v921Code(r.codfundo)==="5911"),b=allRows.find(r=>r["Data Rentabilidade Ref"]==="14/12/2026");comparSet.clear();const ai=allRows.indexOf(a),bi=allRows.indexOf(b);comparToggle(ai,a);comparToggle(bi,b);const size=comparSet.size;comparSet.clear();comparUpdateBar();return size});
  assert.equal(compare,1);
  // Tampered quote-only overlay must not cause loss of the existing financial data.
  await p.route("**/conferencia-cvm-dados/cotas-pontuais-run-*.json",r=>r.fulfill({status:200,body:"{}",contentType:"application/json"}));
  await p.goto(root+"?teste=cota-adulterada#catalogo",{waitUntil:"domcontentloaded"});await p.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&window.__V9352_QUOTE_AUDIT__?.estado==="preservado",{},{timeout:90000});
  assert.equal(await p.locator(".v9352-quote").count(),0);assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),published.sha256_payload);
  console.log("V935.2 desktop/mobile: cobertura, busca, cotas, subclasse, retorno, ranking, comparador, integridade OK",width);
  await c.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
