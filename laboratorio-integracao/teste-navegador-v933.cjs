const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const base=process.env.TEST_URL||"http://127.0.0.1:8765/";
(async()=>{
 const browser=await chromium.launch({headless:true});
 async function run(viewport,mobile){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,serviceWorkers:"block"});
  const page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const ready=()=>page.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&typeof allRows!=="undefined"&&allRows.length===210,{},{timeout:90000});
  await page.goto(base+"index.html#catalogo",{waitUntil:"domcontentloaded"});
  await ready();assert.equal(await page.evaluate(()=>!!window.__v933Enabled),false);
  const original=await page.evaluate(()=>window.__V932_AUDIT__.asof);
  assert.equal(original,"2026-12-08");
  await page.goto(base+"index.html?financeiro=previa#catalogo",{waitUntil:"domcontentloaded"});await ready();
  assert.equal(await page.evaluate(()=>window.__V932_AUDIT__.experimental),true);
  const result=await page.evaluate(()=>{
   const groups=v93295Preview.grupos_comparaveis.filter(x=>x.periodo==="12m");
   if(groups.length<2)throw Error("Grupos insuficientes para o teste");
   const find=id=>allRows.findIndex(r=>v921Code(r.codfundo)===id);
   const first=find(groups[0].siicos[0]),same=find(groups[0].siicos[1]),other=find(groups[1].siicos[0]);
   comparSet.clear();comparToggle(first,allRows[first]);comparToggle(same,allRows[same]);
   const valid=comparSet.size;comparToggle(other,allRows[other]);const blocked=comparSet.size;comparSet.clear();comparUpdateBar();
   return {valid,blocked,dates:window.__V932_AUDIT__.dates,financial:window.__V932_AUDIT__.financial};
  });
  assert.equal(result.valid,2);assert.equal(result.blocked,2);assert.equal(result.financial,204);
  await page.goto(base+"index.html?financeiro=previa#rankings",{waitUntil:"domcontentloaded"});await ready();
  const select=page.locator("#v933Notice select");
  for(const date of result.dates){
   await select.selectOption(date);
   await page.waitForFunction(d=>window.__v93295RankDate===d,date);
   const r=await page.evaluate(({date,mobile})=>{
    const rows=v93295RankRows(allRows),ref=date.split("-").reverse().join("/");
    const snapshot=mobile?window.__rankingMobileSnapshotV932887({period:"12m",view:"geral",universe:"todos",mobilePresentationV894:true}):null;
    return {total:rows.length,correct:rows.every(x=>x["Data Rentabilidade Ref"]===ref),mobile:snapshot?snapshot.rows.every(x=>x.row["Data Rentabilidade Ref"]===ref):null};
   },{date,mobile});
   assert.ok(r.total>0&&r.correct);if(mobile)assert.equal(r.mobile,true);
  }
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);assert.ok(overflow<=4,"Overflow horizontal: "+overflow);
  let intercepted=0;
  const pointerURL=u=>u.pathname.endsWith("/previa-dinamica/atual.json");
  await page.route(pointerURL,async r=>{intercepted++;await r.fulfill({status:503,body:"indisponível"});});
  // Alterar apenas o hash não recarrega o documento nem executa o bootstrap.
  await page.goto(base+"index.html?financeiro=previa&teste=recuperacao#catalogo",{waitUntil:"domcontentloaded"});await ready();
  assert.ok(intercepted>0,"A simulação HTTP 503 precisa interceptar o ponteiro");
  assert.equal(await page.evaluate(()=>window.__v933Load.mode),"reserva");
  await page.unroute(pointerURL);
  assert.ok(!errors.some(x=>/v93295|v933|v927Cdi|comparSet/.test(x)),errors.join("\n"));
  console.log("V933 navegador",mobile?"mobile":"desktop","OK",JSON.stringify(result),"erros não classificados",errors);
  await context.close();
 }
 try{await run({width:1440,height:900},false);await run({width:390,height:844},true);}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
