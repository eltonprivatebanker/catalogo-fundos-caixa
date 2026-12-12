const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
await p.goto('http://127.0.0.1:8765/index.html#catalogo');await p.waitForFunction(()=>typeof allRows!=='undefined'&&allRows.length===210&&!!document.querySelector('#mc862Toggle'),{},{timeout:60000});
const counts=await p.evaluate(()=>{const x=window.__mobileExclusionsV9328117;return [allRows.filter(x.isMono).length,allRows.filter(x.isFmp).length]});assert.deepEqual(counts,[8,9]);
const wait=n=>p.waitForFunction(n=>typeof filtered!=='undefined'&&filtered.length===n,n);
await p.locator('#mc862Toggle').click();await p.locator('#mc117-mono').check();await wait(202);await p.locator('#mc117-fmp').check();await wait(193);
await p.locator('#mc867FilterApply').click();await p.getByRole('button',{name:'Remover filtro: Sem monoação',exact:true}).click();await wait(201);
await p.locator('#mc862Toggle').click();await p.locator('#mc117-mono').check();await wait(193);
await p.setViewportSize({width:1440,height:900});await wait(210);assert.equal(await p.locator('#mc117Exclusions').isVisible(),false);
await p.setViewportSize({width:390,height:844});await wait(193);await p.locator('#mc862Toggle').click();await p.locator('#mc867FilterClear').click();await wait(210);
await p.goto('http://127.0.0.1:8765/index.html#rankings');await p.waitForSelector('#mr887',{timeout:60000});assert.equal(await p.locator('#mr117-mono').count(),1);assert.equal(await p.locator('#mr117-fmp').count(),1);
console.log('Exclusoes mobile: 210/202/201/193, reset e desktop OK');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
