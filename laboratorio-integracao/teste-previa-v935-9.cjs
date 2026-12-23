"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const zlib=require("node:zlib");
const input=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const original=fs.readFileSync(input,"utf8");
async function ready(page){
 await page.goto(pathToFileURL(input).href);
 await page.waitForFunction(()=>document.body.dataset.ready==="true",{},{timeout:15000});
 assert.equal(await page.locator("#workspace").isVisible(),true);
}
async function width(page,expected){
 const dims=await page.evaluate(()=>({w:innerWidth,html:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
 assert.equal(dims.w,expected);assert(dims.html<=expected+1&&dims.body<=expected+1,JSON.stringify(dims));
}
async function selectTab(page,tab){
 await page.locator('[data-tab="'+tab+'"]').click();assert.equal(await page.locator("#"+tab).isVisible(),true);
 assert.equal(await page.locator('[data-tab="'+tab+'"]').getAttribute("aria-selected"),"true");
}
async function selectDate(page,id,val){await page.locator(id).selectOption(val);}
async function verify(page,w,h,mobile,label){
 const errors=[],network=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 await ready(page);await width(page,w);
 assert.equal(await page.locator(mobile?".mobile-cards":".catalog-desktop").isVisible(),true);
 assert.match(await page.locator("#catalog-results").textContent(),/210 fundos/);
 await page.screenshot({path:path.join(out,label+"-catalogo.png"),fullPage:false});
 await page.locator("#catalog-search").fill("5397");
 const row=page.locator(mobile?'[data-card="5397"]':'[data-row="5397"]');
 assert.equal(await row.isVisible(),true);
 assert.match(await row.locator('[data-period="dia"]').textContent(),/18\/12\/2026/);
 assert.match(await row.locator('[data-period="mes"]').textContent(),/18\/12\/2026/);
 assert.match(await row.locator('[data-period="ano"]').textContent(),/08\/12\/2026/);
 assert.match(await row.locator('[data-period="12m"]').textContent(),/08\/12\/2026/);
 await row.locator("[data-detail]").click();assert(await page.locator("#details").isVisible());
 assert.match(await page.locator("#detail-content").textContent(),/Cota publicada.*08\/12\/2026.*Cota observada CVM.*18\/12\/2026/s);
 await page.screenshot({path:path.join(out,label+"-detalhes.png")});await page.locator("#detail-close").click();
 await page.locator("#catalog-reset").click();await selectDate(page,"#catalog-period","mes");
 await selectDate(page,"#catalog-date","2026-12-18");assert.match(await page.locator("#catalog-results").textContent(),/199 fundos/);
 await selectDate(page,"#catalog-date","2026-12-08");assert.match(await page.locator("#catalog-results").textContent(),/5 fundos/);
 await selectDate(page,"#catalog-date","indisponivel");assert.match(await page.locator("#catalog-results").textContent(),/6 fundos/);
 await page.locator("#catalog-reset").click();await page.locator("#catalog-state").selectOption("simulacao_parcial");
 assert.match(await page.locator("#catalog-results").textContent(),/26 fundos/);
 await page.locator("#next").click();assert.match(await page.locator("#page-info").textContent(),/Página 2/);
 await page.locator("#previous").click();assert.match(await page.locator("#page-info").textContent(),/Página 1/);
 await selectTab(page,"comparador");await width(page,w);
 for(const p of ["dia","mes"])assert.equal(await page.locator('[data-comparison="'+p+'"]').getAttribute("data-compatible"),"true");
 for(const p of ["ano","12m"]){
  const r=page.locator('[data-comparison="'+p+'"]');assert.equal(await r.getAttribute("data-compatible"),"false");assert.equal(await r.locator(".metric-value").count(),0);assert.match(await r.textContent(),/08\/12\/2026.*18\/12\/2026/s);
 }
 await page.screenshot({path:path.join(out,label+"-comparador.png")});
 await page.locator("#compare-search").fill("7992");await page.locator("#compare-pick").selectOption("7992");await page.locator("#compare-add").click();
 assert.match(await page.locator("#compare-count").textContent(),/3 de 6/);
 assert.equal(await page.locator('[data-comparison="dia"]').getAttribute("data-compatible"),"false");assert.equal(await page.locator('[data-comparison="mes"]').getAttribute("data-compatible"),"true");
 await page.locator('[data-remove="7992"]').click();assert.match(await page.locator("#compare-count").textContent(),/2 de 6/);
 for(const id of ["5563","6160","5902","6447"]){await page.locator("#compare-search").fill(id);await page.locator("#compare-pick").selectOption(id);await page.locator("#compare-add").click();}
 assert.match(await page.locator("#compare-count").textContent(),/6 de 6/);assert.equal(await page.locator("#compare-add").isDisabled(),true);
 await width(page,w);const box=page.locator(".compare-scroll");assert(await box.evaluate(el=>el.scrollWidth>el.clientWidth));
 await box.evaluate(el=>el.scrollLeft=el.scrollWidth);const sticky=await page.locator(".compare-table th:first-child").evaluate(el=>({left:el.getBoundingClientRect().left,box:el.closest(".compare-scroll").getBoundingClientRect().left}));assert(Math.abs(sticky.left-sticky.box)<4);
 await page.screenshot({path:path.join(out,label+"-comparador-6.png")});
 await page.locator("#compare-clear").click();assert.match(await page.locator("#compare-count").textContent(),/0 de 6/);assert.match(await page.locator("#compare-content").textContent(),/Adicione fundos/);
 await selectTab(page,"rankings");await width(page,w);
 await page.locator("#rank-period").selectOption("mes");
 assert.match(await page.locator("#rank-count").textContent(),/199 fundos/);
 const rankRows=page.locator(mobile?".rank-card":".rank-table tbody tr");
 assert.equal(await rankRows.count(),30);assert((await rankRows.allTextContents()).every(t=>t.includes("18/12/2026")));
 await page.screenshot({path:path.join(out,label+"-rankings.png")});
 await page.locator("#rank-more").click();assert.equal(await rankRows.count(),60);
 const groups=await page.locator("#rank-group option").allTextContents();assert.equal(groups.length,2);assert.match(groups[1],/08\/12\/2026.*5 fundos/);
 await page.locator("#rank-group").selectOption({index:1});assert.match(await page.locator("#rank-count").textContent(),/5 fundos/);
 assert.equal(await rankRows.count(),5);assert((await rankRows.allTextContents()).every(t=>t.includes("08/12/2026")));
 await page.locator("#theme").click();assert.equal(await page.locator("html").getAttribute("data-theme"),"light");
 await selectTab(page,"catalogo");await page.locator("#catalog-reset").click();await page.locator("#catalog-search").fill("5397");await width(page,w);
 await page.screenshot({path:path.join(out,label+"-light.png")});
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 console.log("OK "+label+" "+w+"×"+h+" catálogo, detalhes, filtros, comparador 2–6, ranking, tema, zero requisições externas");
}
async function corrupted(browser){
 const pattern=/<script id="data-compressed" type="application\/octet-stream">([A-Za-z0-9+/=]+)<\/script>/;
 const match=original.match(pattern);assert(match);
 const json=JSON.parse(zlib.gunzipSync(Buffer.from(match[1],"base64")).toString("utf8"));json.resumo.periodos_simulados=50;
 const value=zlib.gzipSync(Buffer.from(JSON.stringify(json))).toString("base64");
 const f=path.join(out,"tamper.html");fs.writeFileSync(f,original.replace(match[1],value));
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto(pathToFileURL(f).href);await page.waitForFunction(()=>document.body.dataset.ready==="false");
 assert(await page.locator("#load-status").isVisible());assert.match(await page.locator("#load-status").textContent(),/integridade divergente/);assert.equal(await page.locator("#workspace").isVisible(),false);
 await page.close();fs.unlinkSync(f);console.log("OK payload adulterado bloqueado");
}
(async()=>{const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
 try{
  for(const [w,h,mobile,label] of [[1440,900,false,"desktop"],[390,844,true,"mobile"]]){
   const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});await verify(page,w,h,mobile,label);await page.close();
  }
  const narrow=await browser.newPage({viewport:{width:360,height:800},deviceScaleFactor:1,isMobile:true,hasTouch:true});await ready(narrow);await width(narrow,360);await narrow.screenshot({path:path.join(out,"mobile360-catalogo.png")});await selectTab(narrow,"comparador");await width(narrow,360);await narrow.screenshot({path:path.join(out,"mobile360-comparador.png")});await selectTab(narrow,"rankings");await width(narrow,360);await narrow.close();
  await corrupted(browser);console.log("PASSOU: telas 1440, 390 e 360 px; teste de integridade");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
