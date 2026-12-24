const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.argv[2]||'http://127.0.0.1:8765/',out=process.argv[3]||'/tmp/v9369/screens';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [1440,390]){
   const mobile=width<821;
   const page=await browser.newPage({viewport:{width,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
   await page.goto(base+'?layout=validacao-nativa#catalogo',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__radarNativeBridgeV9369?.total===210,null,{timeout:90000});
   const state=await page.evaluate(()=>{
    const b=window.__radarNativeBridgeV9369,r=allRows.find(r=>String(r.codfundo).replace(/^0+(?=\d)/,'')==='7990');
    const group=b.groups('dia').find(g=>g.fim==='2026-12-21');
    return {total:b.total,financial:b.financial('7990'),cell:b.cell(r,'dia'),rank:b.groupRows('dia',group.key).linhas.length,
      nativeCatalog:!!document.getElementById('sec-fundos'),nativeCompare:!!document.getElementById('comparWorkspaceV723'),nativeRank:!!document.getElementById('rankingsSection'),nativeFilters:!!document.getElementById('fundFilterShell')};
   });
   assert.equal(state.total,210);assert.equal(state.financial.cotaPublicada.data,'2026-12-08');
   assert.equal(state.cell.data,'21/12/2026');assert.equal(state.rank,199);
   assert.ok(state.nativeCatalog&&state.nativeCompare&&state.nativeRank&&state.nativeFilters);
   // A versão pública não troca o renderizador enquanto esta etapa é testada.
   const host=page.locator('#v936-host[data-ready="true"]');await host.waitFor({timeout:60000});
   assert.equal(await page.locator('#sec-fundos').isVisible(),false);
   assert.match(await host.locator('#catalog-results').innerText(),/210 fundos/);
   await page.screenshot({path:path.join(out,width+'-publicacao-preservada.png')});
   await page.close();console.log('OK dados vinculados às linhas reais nativas; publicação inalterada',width);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
