const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const dir=join(__dirname,"previa-seletiva-v933-4");
const pointer=read(join(dir,"atual.json"));
const payload=read(join(dir,pointer.pasta,"previa-dinamica-v932-9-5.json"));
const sebrae=payload.registros.find(x=>x.siico==="5053");
const ingresso=sebrae?.ingresso_v937_8;
if(ingresso){assert.equal(ingresso.siico,"5053");assert.equal(ingresso.versao,"937.8");assert.equal(ingresso.referencia,sebrae.data_referencia_financeira);assert.ok(Number(sebrae.registro_fonte.cota_data_comum)>0);}
const arx=payload.registros.find(x=>x.siico==="7938");
const ingressoArx=arx?.ingresso_v937_9;
if(ingressoArx){assert.equal(ingressoArx.siico,"7938");assert.equal(ingressoArx.versao,"937.9");assert.equal(ingressoArx.referencia,arx.data_referencia_financeira);assert.ok(Number(arx.registro_fonte.cota_data_comum)>0);assert.equal(ingressoArx.divergencia_nominal.cvm,"1.14399658");}
const expectedFinancial=204+Number(Boolean(ingresso))+Number(Boolean(ingressoArx));
assert.equal(payload.registros.filter(x=>x.data_referencia_financeira).length,expectedFinancial);
(async()=>{
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:"block"});
 const page=await context.newPage(),url="http://127.0.0.1:8765/previa-financeira-v933-5.html";
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const ready=()=>page.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&typeof allRows!=="undefined"&&allRows.length===210,{},{timeout:90000});
 try{
  await page.goto(url+"#catalogo",{waitUntil:"domcontentloaded"});await ready();
  const r=await page.evaluate(()=>{
   const groups=v93295Preview.grupos_comparaveis.filter(x=>x.periodo==="12m"&&x.total>=2);
   const find=id=>allRows.findIndex(r=>v921Code(r.codfundo)===id);
   const a=find(groups[0].siicos[0]),b=find(groups[0].siicos[1]),c=find(groups[1].siicos[0]);
   comparSet.clear();comparToggle(a,allRows[a]);comparToggle(b,allRows[b]);
   const valid=comparSet.size;comparToggle(c,allRows[c]);const blocked=comparSet.size;comparSet.clear();comparUpdateBar();
   return {valid,blocked,dates:window.__V932_AUDIT__.dates,financial:window.__V932_AUDIT__.financial,version:document.getElementById("platformVersionV917").textContent};
  });
  assert.equal(r.valid,2);assert.equal(r.blocked,2);assert.equal(r.financial,expectedFinancial);assert.ok(r.version.includes("933.5"));
  await page.goto(url+"?teste=rank#rankings",{waitUntil:"domcontentloaded"});await ready();
  for(const d of r.dates){
   await page.locator("#v93295Notice select").selectOption(d);
   const ok=await page.evaluate(d=>{const rows=v93295RankRows(allRows);return rows.length>0&&rows.every(x=>x["Data Rentabilidade Ref"]===d.split("-").reverse().join("/"));},d);
   assert.ok(ok,"Ranking misturou datas");
  }
  let hits=0;
  await page.route("**/previa-seletiva-v933-4/atual.json",r=>{hits++;return r.fulfill({status:503,body:"teste"});});
  await page.goto(url+"?teste=reserva#catalogo",{waitUntil:"domcontentloaded"});await ready();
  assert.ok(hits>0);assert.equal(await page.evaluate(()=>window.__v9335Reserva),true);
  assert.ok((await page.locator("#v93295Notice span").textContent()).includes("BASE DE RESERVA"));
  await page.route("**/previa-seletiva-v933-4/reserva.json",r=>r.fulfill({status:503,body:"teste"}));
  await page.goto(url+"?teste=bloqueio#catalogo",{waitUntil:"domcontentloaded"});
  await page.locator("#v93295Gate [role=status]").filter({hasText:"Prévia não carregada"}).waitFor({timeout:90000});
  assert.ok(!(await page.evaluate(()=>window.__V932_AUDIT__?.total===210)));
  assert.ok(!errors.some(e=>/v93295|v9335|comparSet|v927Cdi/.test(e)),errors.join("\n"));
  console.log("V933.5 desktop OK: catálogo, comparação, rankings, reserva e bloqueio",JSON.stringify(r));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
