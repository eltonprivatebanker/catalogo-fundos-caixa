const {chromium}=require("playwright");const assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({headless:true});
 const root="http://127.0.0.1:8765/index.html";
 const ready=p=>p.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&typeof allRows!=="undefined"&&allRows.length===210,{},{timeout:90000});
 try{
  const c=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:"block"});
  const p=await c.newPage();
  await p.goto(root+"#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  const s=await p.evaluate(()=>{
   const counts={};for(const r of allRows){const k=r["Data Rentabilidade Ref"]||"sem_cota";counts[k]=(counts[k]||0)+1;}
   const groups=v93295Preview.grupos_comparaveis.filter(g=>g.periodo==="12m"&&g.total>=2);
   const find=id=>allRows.findIndex(r=>v921Code(r.codfundo)===id);
   const a=find(groups[0].siicos[0]),b=find(groups[0].siicos[1]),c=find(groups[1].siicos[0]);
   comparSet.clear();comparToggle(a,allRows[a]);comparToggle(b,allRows[b]);const valid=comparSet.size;comparToggle(c,allRows[c]);const blocked=comparSet.size;comparSet.clear();comparUpdateBar();
   return {counts,valid,blocked,financial:window.__V932_AUDIT__.financial,ref:window.__V932_AUDIT__.asof,mode:window.__v934PublicacaoSeletiva,hash:window.__V932_AUDIT__.snapshotHash};
  });
  assert.deepEqual(s.counts,{"08/12/2026":68,"10/12/2026":136,"sem_cota":6});assert.equal(s.ref,"2026-12-10");assert.equal(s.financial,204);assert.equal(s.valid,2);assert.equal(s.blocked,2);assert.equal(s.mode,true);
  assert.equal(s.hash,"e312c1cd95d1609bc343a1153beb67fdcabf012f86563c4915b7503a080b597c");
  await p.waitForFunction(()=>document.getElementById("platformVersionV917")?.textContent.includes("v934"));
  assert.ok((await p.locator("#v934Notice span").textContent()).includes("em conferência"));
  await p.goto(root+"?teste=rank#rankings",{waitUntil:"domcontentloaded"});await ready(p);
  for(const d of ["2026-12-10","2026-12-08"]){
   await p.locator("#v934Notice select").selectOption(d);
   assert.ok(await p.evaluate(d=>{const rows=v93295RankRows(allRows);return rows.length>0&&rows.every(x=>x["Data Rentabilidade Ref"]===d.split("-").reverse().join("/"));},d));
  }
  await p.goto(root+"?financeiro=anterior#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.asof),"2026-12-08");assert.equal(await p.evaluate(()=>!!window.__v934PublicacaoSeletiva),false);
  await p.route("**/previa-seletiva-v933-4/**/manifesto-dinamico-v932-9-5.json",r=>r.fulfill({status:503,body:"teste"}));
  await p.goto(root+"?teste=falha#catalogo",{waitUntil:"domcontentloaded"});
  await p.locator("#v934Notice span").filter({hasText:"Base seletiva indisponível"}).waitFor({timeout:90000});
  assert.ok(await p.locator("#v934Notice a").isVisible());await c.close();
  const m=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:"block"});
  const mp=await m.newPage();await mp.goto(root+"#catalogo",{waitUntil:"domcontentloaded"});await ready(mp);
  assert.equal(await mp.evaluate(()=>window.__V932_AUDIT__.asof),"2026-12-08");assert.equal(await mp.evaluate(()=>!!window.__v934PublicacaoSeletiva),false);
  console.log("V934: desktop 136/68/6, comparador, rankings, falha e retorno anterior; mobile original OK",JSON.stringify(s));
  await m.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
