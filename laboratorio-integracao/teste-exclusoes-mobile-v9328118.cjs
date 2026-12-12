const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.TEST_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await p.goto(base+'index.html#catalogo',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>typeof allRows!=='undefined'&&allRows.length===210&&window.__mobileExclusionsV9328117&&document.getElementById('mc862Toggle'),{},{timeout:90000});
 const initial=await p.evaluate(()=>{const x=window.__mobileExclusionsV9328117;return {total:filtered.length,mono:allRows.filter(x.isMono).map(r=>String(r.codfundo)),fmp:allRows.filter(x.isFmp).map(r=>String(r.codfundo)),expected:filtered.filter(r=>x.allow(r,{mono:true,fmp:true})).length,monoOnly:filtered.filter(r=>x.allow(r,{mono:true,fmp:false})).length,fmpOnly:filtered.filter(r=>x.allow(r,{mono:false,fmp:true})).length}});
 assert.deepEqual(initial.mono.sort(),['48','5301','5420','6420','6447','6499','6602','7971'].sort());
 assert.equal(initial.fmp.length,9);assert.equal(initial.total,210);
 await p.locator('#mc862Toggle').click();await p.locator('#mc117-mono').waitFor({state:'visible'});
 assert.equal(await p.locator('#mc117-mono').isChecked(),false);assert.equal(await p.locator('#mc117-fmp').isChecked(),false);
 assert.equal(await p.locator('#mc118-count-mono').textContent(),'8');assert.equal(await p.locator('#mc118-count-fmp').textContent(),'9');
 async function count(n){await p.waitForFunction(n=>filtered.length===n,n);await p.waitForFunction(n=>document.querySelector('#mc862Status span').textContent.startsWith(String(n)+' '),n);}
 await p.locator('#mc117-mono').check();await count(initial.monoOnly);
 await p.locator('#mc117-fmp').check();await count(initial.expected);
 await p.locator('#mc117-mono').uncheck();await count(initial.fmpOnly);
 await p.locator('#mc117-mono').check();await count(initial.expected);
 await p.locator('#mc867FilterApply').click();
 await p.getByRole('button',{name:'Remover filtro: Sem monoação',exact:true}).click();await count(initial.fmpOnly);
 await p.getByRole('button',{name:'Remover filtro: Sem FMP / FGTS',exact:true}).click();await count(initial.total);
 await p.locator('#mc862Toggle').click();await p.locator('#mc117-mono').check();await p.locator('#mc117-fmp').check();await count(initial.expected);
 await p.locator('#mc867FilterClear').click();await count(initial.total);
 const ranks=await p.evaluate(()=>{const x=window.__mobileExclusionsV9328117,s={period:'12m',view:'geral',universe:'todos',mobilePresentationV894:true},a=window.__rankingMobileSnapshotV932887(s),b=window.__rankingMobileSnapshotV932887({...s,mono:true,fmp:true});return {before:a.total,after:b.total,expected:a.rows.filter(y=>x.allow(y.row,{mono:true,fmp:true})).length,valid:b.rows.every(y=>!x.isMono(y.row)&&!x.isFmp(y.row))}});
 assert.ok(ranks.before>ranks.after&&ranks.valid);assert.equal(ranks.after,ranks.expected);
 await p.locator('#mc862Toggle').click(); // toggle if still open/closed only for desktop guard via state
 await p.evaluate(()=>{const x=window.__mobileExclusionsV9328117;x.catalog.mono=true;x.catalog.fmp=true;window.applyFilter()});
 await p.setViewportSize({width:1440,height:900});
 await p.waitForFunction(()=>!matchMedia('(max-width:820px)').matches&&!window.__mobileExclusionsV9328117.enabled()&&filtered.length===210);
 assert.equal(await p.locator('#mc117Exclusions').isVisible(),false);
 console.log('V932.8.118 OK',JSON.stringify({initial,ranks,desktop:210}));
 await p.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
