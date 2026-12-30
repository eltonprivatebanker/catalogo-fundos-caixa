const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const ptr=JSON.parse(fs.readFileSync("laboratorio-integracao/publicacao-v934/atual.json"));
const reserve=JSON.parse(fs.readFileSync("laboratorio-integracao/publicacao-v934/reserva.json"));
const expected=Object.fromEntries(Object.entries(ptr.resumo.datas_financeiras).map(([d,n])=>[d==="sem_cota"?d:d.split("-").reverse().join("/"),n]));
const preview=JSON.parse(fs.readFileSync("laboratorio-integracao/previa-dinamica/atual.json"));
const dates=Object.keys(ptr.resumo.datas_financeiras).filter(d=>d!=="sem_cota").sort().reverse();
(async()=>{
 const browser=await chromium.launch({headless:true});const root="http://127.0.0.1:8765/index.html";
 const ready=p=>p.waitForFunction(()=>window.__V932_AUDIT__?.total===210&&typeof allRows!=="undefined"&&allRows.length===210,{},{timeout:90000});
 try{
 for(const width of [1440,390]){
  const c=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390,serviceWorkers:"block"});
  const p=await c.newPage();
  const scripts=[];
  p.on("request",r=>{if(r.resourceType()==="script")scripts.push(new URL(r.url()).pathname.split("/").pop());});
  // O endereço público usa os renderizadores nativos, com a mesma ponte verificada.
  await p.goto(root+"#catalogo",{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>window.__radarNativeBridgeV9369?.total===210,{},{timeout:90000});
  assert.equal(await p.locator("#sec-fundos").isVisible(),true);
  assert.equal(await p.locator("#v936-host").count(),0);
  assert.equal(await p.evaluate(()=>String(window.__v93295Run)),String(ptr.run_id));
  // A apresentação de continuidade independente permanece na rota explícita.
  await p.goto(root+"?layout=periodos#catalogo",{waitUntil:"domcontentloaded"});
  const host=p.locator("#v936-host");
  await host.locator('#workspace').waitFor({state:"visible",timeout:60000});
  assert.equal(await host.getAttribute("data-ready"),"true");
  assert.equal(await host.locator(".version-bar").count(),0);
  assert.match(await host.locator("#catalog-results").innerText(),/210 fundos/);
  assert.equal(await p.evaluate(()=>window.__V936_AUDIT__.hash),ptr.sha256_payload);
  assert.equal(await p.evaluate(()=>window.__V936_AUDIT__.referencia_cvm),dates[0]);
  // Os seletores abaixo pertencem à interface legada e são exercitados no modo explícito.
  scripts.length=0;
  await p.goto(root+"?financeiro=atual&contingencia=tecnica#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  assert.equal(scripts.filter(s=>s==="publicacao-seletiva-v934-1.js").length,1);
  assert.ok(!scripts.includes("previa-v933-bootstrap.js"));
  const s=await p.evaluate(()=>{
   const counts={};for(const r of allRows){const k=r["Data Rentabilidade Ref"]||"sem_cota";counts[k]=(counts[k]||0)+1;}
   return {counts,ref:window.__V932_AUDIT__.asof,hash:window.__V932_AUDIT__.snapshotHash,mode:window.__v934PublicacaoSeletiva};
  });
  assert.deepEqual(s.counts,expected);assert.equal(s.hash,ptr.sha256_payload);assert.equal(s.ref,dates[0]);assert.equal(s.mode,true);
  assert.equal(await p.locator("#v934Notice select").isVisible(),false);
  assert.equal(await p.locator("#v934Notice").isVisible(),false);
  assert.equal(await p.locator("#v934Notice span").isVisible(),false);
  const notice=await p.locator("#v932828Coverage").textContent();
  assert.ok(notice.indexOf(dates[0].split("-").reverse().join("/"))>=0);
  assert.ok(!notice.includes("sem cota")||notice.indexOf("sem cota")>notice.indexOf(dates[0].split("-").reverse().join("/")));
  // The financial modes must run independently of layout regression checks.
  if(process.argv.includes("--finance-only")){
   scripts.length=0;
   await p.goto(root+"?financeiro=previa&contingencia=tecnica#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
   assert.equal(scripts.filter(s=>s==="previa-v933-bootstrap.js").length,1);
   assert.ok(!scripts.includes("publicacao-seletiva-v934-1.js"));
   assert.equal(await p.evaluate(()=>window.__v933Load?.mode),"atual");
   assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),preview.sha256_payload);
   await p.route("**/publicacao-v934/atual.json",r=>r.fulfill({status:503,body:"teste"}));
   await p.goto(root+"?financeiro=atual&contingencia=tecnica&teste=reserva#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
   assert.equal(await p.evaluate(()=>window.__v934Reserva),true);
   assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),reserve.sha256_payload);
   scripts.length=0;
   await p.goto(root+"?financeiro=anterior&contingencia=tecnica#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
   assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.asof),"2026-12-08");
   assert.ok(scripts.includes("app-v932-8-31-executive.js"));
   assert.ok(!scripts.includes("publicacao-seletiva-v934-1.js")&&!scripts.includes("previa-v933-bootstrap.js"));
   console.log("V934.2 modos financeiros OK",width,JSON.stringify(s));
   await c.close();continue;
  }
  if(width===1440){
   const official=JSON.parse(fs.readFileSync("laboratorio-integracao/base-comercial-v932-2/fundos.json")).filter(r=>r.ic_mov_automatica===true);
   assert.equal(official.length,13);
   const expectedAuto=official.map(r=>String(r.co_siico)+"|"+r.nu_cnpj).sort();
   const auto=p.locator('#d17CatalogQuick button[data-d17-key="auto"]');
   await auto.waitFor({state:"visible"});
   await p.waitForFunction(()=>document.querySelector('#tableBody tr[data-idx] td.col-fundo')&&getComputedStyle(document.querySelector('#tableBody tr[data-idx] td.col-fundo')).paddingTop==="5px");
   const firstRow=p.locator('#tableBody tr[data-idx]').first();
   // V929.3 deliberately hides the initial desktop table until its geometry is stable.
   await p.waitForFunction(()=>!document.getElementById('mainTable')?.hasAttribute('data-v9293-initial'),{},{timeout:30000});
   await firstRow.locator('.fundo-cell-name').waitFor({state:"visible",timeout:30000});
   // D30 intentionally hides only aligned sources; exceptions must remain visible.
   // Keep checking the financial metadata even when the aligned label is hidden.
   await firstRow.locator('.v923-fund-source[data-v9321-cota]').waitFor({state:"attached",timeout:30000});
   assert.ok(await firstRow.locator('.fundo-cell-name').isVisible());
   const d30=await p.evaluate(()=>document.documentElement.hasAttribute('data-d30-catalog'));
   const sourceRows=await p.locator('#tableBody tr[data-idx]').evaluateAll(rows=>rows.map(tr=>{
    const r=filtered[Number(tr.dataset.idx)],n=tr.querySelector('.v923-fund-source');
    const meta=tr.querySelector('.fundo-cell-meta');
    return {date:String(r?.["Data Rentabilidade Ref"]||"").trim(),source:String(r?.["Fonte Financeira"]||"").trim(),
     state:n?.dataset.v9321Cota,exception:n?.dataset.v929Exception,title:meta?.title,pontual:!!tr.querySelector('.v9352-quote'),
     label:n?.textContent.trim(),visible:!!n&&!!(n.offsetWidth||n.offsetHeight||n.getClientRects().length)&&getComputedStyle(n).visibility!=="hidden"};
   }));
   assert.ok(sourceRows.length>0);
   for(const row of sourceRows){
    assert.ok(['aligned','divergent','missing'].includes(row.state),JSON.stringify(row));
    assert.ok(row.label,JSON.stringify(row));
    assert.ok(row.title?.includes(row.date||'indisponível')&&row.title?.includes(row.source||'não informada'),JSON.stringify(row));
    if(d30){
     assert.equal(row.exception,String(row.state!=='aligned'),JSON.stringify(row));
     assert.equal(row.visible,row.state!=='aligned'&&!row.pontual,JSON.stringify(row));
     if(row.state==='aligned'){
      assert.equal(row.date,dates[0].split('-').reverse().join('/'));
      assert.equal(row.source.toUpperCase(),'CVM');
     }
    }else if(row===sourceRows[0])assert.equal(row.visible,true,JSON.stringify(row));
   }
   console.log("V934.1 fontes do catálogo OK",width,"D30="+d30,"linhas="+sourceRows.length);
   const advanced=p.locator('#filtersAdvancedV9278');
   await advanced.click();
   const geometry=await p.evaluate(()=>['.catalog-risk-trigger-v813','#strategyToggleV901','.application-input-v902'].map(s=>{const e=document.querySelector('#fundFilterShell '+s),r=e.getBoundingClientRect();return {top:r.top,height:r.height};}));
   assert.ok(geometry.every(g=>Math.abs(g.height-34)<1));
   assert.ok(Math.max(...geometry.map(g=>g.top))-Math.min(...geometry.map(g=>g.top))<=4);
   await advanced.click();

   await p.waitForFunction(()=>document.getElementById("desktopAutoCountV93431")?.textContent==="13");
   assert.equal(await p.locator("#filtersAdvancedV9278").getAttribute("aria-expanded"),"false");
   await auto.click();
   await p.waitForFunction(()=>filtered.length===13);
   assert.equal(await auto.getAttribute("aria-pressed"),"true");
   assert.deepEqual(await p.evaluate(()=>filtered.map(r=>String(r.codfundo).replace(/^0+/,"")+"|"+String(r.CNPJ).replace(/\D/g,"")).sort()),expectedAuto);
   await p.locator("#tableBody .fundo-cell-name .desktop-auto-mark-v9343").first().waitFor({state:"visible"});
   assert.equal(await p.locator("#filtersAdvancedV9278").textContent(),"Filtros avançados");
   await auto.click();
   await p.waitForFunction(()=>filtered.length===210);
   await auto.click();
   await p.waitForFunction(()=>filtered.length===13);
   await p.locator("#clearAllV903").click();
   await p.waitForFunction(()=>filtered.length===210);
   assert.equal(await auto.getAttribute("aria-pressed"),"false");
  }else{
   assert.equal(await p.locator("#desktopAutoFilterV9343").count(),0);
   assert.equal(await p.evaluate(()=>matchMedia('(min-width:821px)').matches),false);

   assert.equal(await p.locator(".desktop-auto-mark-v9343").count(),0);
  }
  await p.evaluate(()=>location.hash="#rankings");
  await p.waitForFunction(()=>document.documentElement.dataset.v875View==="rankings"&&document.getElementById("v934Notice")?.dataset.ready==="true",{},{timeout:30000});
  if(width===1440){
   assert.equal(await p.locator("#v934Notice select").isVisible(),false);
   assert.equal(await p.locator('select[aria-label="Referência dos rankings"]').isVisible(),false);
   assert.equal(await p.locator("#desktop-public-notice-v93421").count(),1);
   assert.equal(await p.locator("#v934Notice label").isVisible(),false);
   assert.equal(await p.locator("#v934Notice").isVisible(),false);
   assert.equal(await p.evaluate(()=>window.__v93295RankDate),dates[0]);
   assert.ok(await p.evaluate(d=>{const r=v93295RankRows(allRows);return r.length>0&&r.every(x=>x["Data Rentabilidade Ref"]===d.split("-").reverse().join("/"));},dates[0]));
  }else{
   // MR131 hides the native select and forwards real menu clicks to its change event.
   const native=p.locator('#rankingsSection :is(#v934Notice,#mr141RankRef) select[data-mr131-native]');
   const trigger=p.locator('#mf860Header > button.mr131-date-trigger');
   const menu=p.locator('#mr131DateMenu[role="listbox"]');
   await trigger.waitFor({state:"visible",timeout:30000});
   assert.equal(await native.count(),1);
   assert.equal(await p.locator("button.mr131-date-trigger").count(),1);
   assert.equal(await native.isVisible(),false);
   assert.equal(await trigger.getAttribute("aria-controls"),"mr131DateMenu");
   assert.equal(await p.locator("#v934Notice > span").isVisible(),false);
   const options=await native.locator('option').evaluateAll(os=>os.map(o=>({value:o.value,label:o.textContent.trim()})));
   assert.deepEqual(options.map(o=>o.value).sort(),[...dates].sort());
   // Exercise every date, including a genuine change back to the latest date.
   for(const d of [...dates.slice().reverse(),dates[0]]){
    const i=options.findIndex(o=>o.value===d),label=options[i].label;
    await trigger.click();
    await menu.waitFor({state:"visible",timeout:30000});
    assert.equal(await trigger.getAttribute("aria-expanded"),"true");
    assert.deepEqual(await menu.getByRole("option").evaluateAll(bs=>bs.map(b=>b.querySelector('span')?.textContent.trim())),options.map(o=>o.label));
    const option=menu.locator('button[role="option"][data-index="'+i+'"]');
    assert.ok(await option.isVisible());
    assert.equal(await option.locator('span').first().textContent(),label);
    await option.click();
    await menu.waitFor({state:"hidden",timeout:30000});
    await p.waitForFunction(({d,label})=>{
     const n=document.querySelector('#rankingsSection :is(#v934Notice,#mr141RankRef) select[data-mr131-native]'),b=document.querySelector('#mf860Header > button.mr131-date-trigger');
     return n?.value===d&&b?.getAttribute('aria-label')==='Data-base: '+label&&window.__v93295RankDate===d;
    },{d,label},{timeout:30000});
    assert.equal(await native.inputValue(),d);
    assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    assert.equal(await trigger.getAttribute("aria-label"),"Data-base: "+label);
    assert.ok(await p.evaluate(d=>{const r=v93295RankRows(allRows);return r.length>0&&r.every(x=>x["Data Rentabilidade Ref"]===d.split("-").reverse().join("/"));},d));
    if(width===390){
     // Uma data com cota pode nao ter nenhum retorno de 12 meses calculavel.
     // O ranking deve estar carregado e nunca misturar referencias.
     const payload=JSON.parse(fs.readFileSync("laboratorio-integracao/previa-seletiva-v933-4/"+ptr.pasta+"/previa-dinamica-v932-9-5.json"));
     const has12m=payload.grupos_comparaveis.some(g=>g.periodo==="12m"&&g.fim===d&&g.total>0);
     const result=await p.evaluate(d=>{const s=window.__rankingMobileSnapshotV932887({period:"12m",mobilePresentationV894:true});return {loaded:s.loaded,total:s.rows.length,sameDate:s.rows.every(x=>x.row["Data Rentabilidade Ref"]===d.split("-").reverse().join("/"))};},d);
     assert.ok(result.loaded&&result.sameDate);
     if(has12m)assert.ok(result.total>0,"Ranking 12m com dados elegiveis");
     else assert.equal(result.total,0,"Ranking 12m sem historico deve permanecer vazio");
    }
    console.log("V934.2 MR131 OK",width,d,label);
   }
  }
  const compare=await p.evaluate(()=>{
   const gs=v93295Preview.grupos_comparaveis.filter(g=>g.periodo==="dia");
   const group=gs.find(g=>g.total>=2),other=gs.find(g=>g.fim!==group.fim);
   const find=id=>allRows.findIndex(r=>v921Code(r.codfundo)===id);
   const a=find(group.siicos[0]),b=find(group.siicos[1]),c=other?find(other.siicos[0]):-1;
   comparSet.clear();comparToggle(a,allRows[a]);comparToggle(b,allRows[b]);const valid=comparSet.size;if(c>=0)comparToggle(c,allRows[c]);const blocked=comparSet.size;comparSet.clear();comparUpdateBar();return {valid,blocked};
  });assert.equal(compare.valid,2);assert.equal(compare.blocked,2);
  // Mercado e indicadores: suite visual separada da integridade financeira.
  if(!process.argv.includes("--skip-market-ui")){
  await p.evaluate(()=>location.hash="#indicadores");await p.locator("#v934Notice").waitFor({state:"hidden",timeout:30000});
  const marketBar=p.locator("#v875-market-menu .v875-market-bar");
  await marketBar.waitFor({state:"visible"});
  const expectedMarket=width===1440?["indicadores","comparar","selic","juros","dolar","focus"]:["indicadores","comparar","selic","dolar","juros","focus"];
  assert.deepEqual(await marketBar.locator(":scope > button[data-v875-market]").evaluateAll(bs=>bs.map(b=>b.dataset.v875Market)),expectedMarket);
  assert.equal(await marketBar.locator(":scope > :last-child").getAttribute("id"),"v932836DataNote");
  if(width===1440){
   await marketBar.locator('button[data-v875-market="comparar"]').click();
   await p.waitForFunction(()=>document.documentElement.dataset.v875Market==="comparar");
   const method=p.locator("#goldComparisonPanelV865 .gold-chart-method-v871");
   await method.waitFor({state:"visible",timeout:30000});
   await method.evaluate(el=>{el.open=true});
   const note=method.locator("#goldChartNoteV865");
   await note.waitFor({state:"visible"});
   const noteGeometry=await note.evaluate(el=>({width:el.getBoundingClientRect().width,parent:el.parentElement.clientWidth,max:getComputedStyle(el).maxWidth}));
   assert.equal(noteGeometry.max,"none");
   assert.ok(noteGeometry.width>=noteGeometry.parent*.95);
   await method.evaluate(el=>{el.open=false});
   assert.equal(await note.isVisible(),false);
   await marketBar.locator('button[data-v875-market="juros"]').click();
   await p.waitForFunction(()=>document.documentElement.dataset.v875Market==="juros");
   await marketBar.locator('button[data-v875-market="dolar"]').click();
   await p.waitForFunction(()=>document.documentElement.dataset.v875Market==="dolar");
   const fxMethod=p.locator("#fxDeskV932853 > .fx-method");
   await fxMethod.waitFor({state:"visible",timeout:30000});
   await fxMethod.evaluate(el=>{el.open=true});
   await p.waitForFunction(()=>document.getElementById("fxAuditV932853")?.textContent.trim()&&document.getElementById("fxSourceV932853")?.textContent.trim());
   const technical=fxMethod.locator(".fx-tech-toggle-v93444");
   await technical.waitFor({state:"visible"});
   assert.equal(await fxMethod.locator("#fxAuditV932853").isVisible(),false);
   await technical.click();
   assert.equal(await technical.getAttribute("aria-expanded"),"true");
   const fxGeometry=await fxMethod.evaluate(el=>{
    const paragraphs=Array.from(el.querySelectorAll(":scope > p"));
    return {count:paragraphs.length, max:paragraphs.map(p=>getComputedStyle(p).maxWidth),widths:paragraphs.map(p=>p.getBoundingClientRect().width),parent:el.clientWidth-parseFloat(getComputedStyle(el).paddingLeft)-parseFloat(getComputedStyle(el).paddingRight),link:paragraphs[0]?.querySelector("a")?.href};
   });
   assert.equal(fxGeometry.count,4);
   assert.ok(fxGeometry.max.every(v=>v==="none"));
   assert.ok(fxGeometry.widths.every(v=>v>=fxGeometry.parent*.95));
   assert.equal(fxGeometry.link,"https://www.bcb.gov.br/estabilidadefinanceira/historicocotacoes");
   await technical.click();
   assert.equal(await fxMethod.locator("#fxAuditV932853").isVisible(),false);
   await fxMethod.evaluate(el=>{el.open=false});
   assert.equal(await fxMethod.locator("#fxAuditV932853").isVisible(),false);

   await marketBar.locator('button[data-v875-market="focus"]').click();
   await p.waitForFunction(()=>document.documentElement.dataset.v875Market==="focus");
   const focusToggle=p.locator("#focusGrid .focus-toggle-v93444");
   await focusToggle.waitFor({state:"visible",timeout:30000});
   assert.equal(await p.locator("#focusGrid .focus-card-v802").count(),5);
   assert.equal(await p.locator("#focusGrid .focus-card-v802 .fcad-row").count(),20);
   assert.equal(await p.locator("#focusDesktopSummaryV93444").isVisible(),false);
   await focusToggle.click();
   assert.equal(await p.locator("#focusDesktopSummaryV93444").isVisible(),true);
   await focusToggle.click();
   assert.equal(await p.locator("#focusDesktopSummaryV93444").isVisible(),false);
   await marketBar.locator('button[data-v875-market="indicadores"]').click();
   await p.waitForFunction(()=>document.documentElement.dataset.v875Market==="indicadores");
  }
  }


  scripts.length=0;
  await p.goto(root+"?financeiro=previa&contingencia=tecnica#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  assert.equal(scripts.filter(s=>s==="previa-v933-bootstrap.js").length,1);
  assert.ok(!scripts.includes("publicacao-seletiva-v934-1.js"));
  assert.equal(await p.evaluate(()=>window.__v933Load?.mode),"atual");
  assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),preview.sha256_payload);
  await p.route("**/publicacao-v934/atual.json",r=>r.fulfill({status:503,body:"teste"}));
  await p.goto(root+"?financeiro=atual&contingencia=tecnica&teste=reserva#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  assert.equal(await p.evaluate(()=>window.__v934Reserva),true);assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.snapshotHash),reserve.sha256_payload);
  assert.ok((await p.locator("#v934Notice span").textContent()).includes("Base de reserva"));
  assert.equal(await p.locator("#v934Notice span").isVisible(),true);
  scripts.length=0;
  await p.goto(root+"?financeiro=anterior&contingencia=tecnica#catalogo",{waitUntil:"domcontentloaded"});await ready(p);
  assert.equal(await p.evaluate(()=>window.__V932_AUDIT__.asof),"2026-12-08");
  assert.ok(scripts.includes("app-v932-8-31-executive.js"));
  assert.ok(!scripts.includes("publicacao-seletiva-v934-1.js")&&!scripts.includes("previa-v933-bootstrap.js"));
  console.log("V934.1 OK",width,JSON.stringify(s));await c.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});


