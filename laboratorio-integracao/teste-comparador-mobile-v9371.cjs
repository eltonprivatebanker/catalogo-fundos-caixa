const {chromium}=require('playwright'), assert=require('node:assert/strict');
const [root,out]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 for(const width of [360,390,430]){
  const p=await browser.newPage({viewport:{width,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(22000);
  await p.goto(root+'#comparador',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__radarNativeBridgeV9369?.total===210);
  await p.locator('#radarQuickCompareR229 .r241-leader-chip').first().waitFor();
  const chip=p.locator('#radarQuickCompareR229 .r241-leader-chip').first();
  const style=await chip.evaluate(e=>{const s=getComputedStyle(e);return [s.borderRadius,s.borderTopWidth,s.borderBottomWidth,s.minHeight]});console.log('lista',width,style);
  assert.equal(style[0],'0px');assert.equal(style[1],'0px');assert.equal(style[2],'1px');assert.ok(parseFloat(style[3])>=44);
  assert.equal(await p.locator('#comparWorkspaceSelectionStripV765').isVisible(),false);
  await p.screenshot({path:out+'/'+width+'-v9371-selecao.png'});
  for(const id of ['6446','5187']){
   await p.locator('#radarQuickCompareR229 button.r241-leader-chip[aria-label*="SIART '+id+'"]').click();
   await p.waitForFunction(id=>[...comparSet.values()].some(r=>String(r.codfundo)===id),id);
  }
  await p.evaluate(()=>abrirComparador());
  const overlay=p.locator('#comparOverlay.open[data-r291-compact]');
  await overlay.waitFor();
  await p.waitForFunction(()=>document.querySelector('#comparTable tbody[data-v9371-shared-date]'));
  const state=await p.evaluate(()=>{
   const q=s=>document.querySelector(s),m=q('#comparOverlay .compar-header'),title=q('#comparOverlay .compar-title'),count=q('#mc880Count'),close=q('#comparClose');
   const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}};
   const color=e=>getComputedStyle(e).color,visible=e=>!!(e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
   const cells=[...q('#comparTable tr[data-r284-metric="5"]').querySelectorAll('td.ct-val')].map(c=>({text:c.querySelector('.ct-cell-text-v728').textContent,color:color(c.querySelector('.ct-cell-text-v728')),positive:c.hasAttribute('data-r284-positive'),negative:c.hasAttribute('data-r289-negative')}));
   return {title:rect(title),count:rect(count),close:rect(close),header:rect(m),countText:count.textContent,legend:visible(q('#radarCompareLegendR210')),cells,dates:[...document.querySelectorAll('#comparTable .radar-ref')].map(e=>[e.textContent,visible(e)]),ref:q('[data-v9371-common-date]')?.textContent,scrollWidth:document.documentElement.scrollWidth};
 });
 console.log('comparacao',width,JSON.stringify(state));
 assert.equal(state.countText,'2 de 6');assert.ok(state.title.right<=state.count.left+1&&state.count.right<=state.close.left+2);
 assert.ok(Math.abs(state.title.top-state.count.top)<18);
 assert.equal(state.legend,false);assert.match(state.ref,/Ref\. \d{2}\/\d{2}\/\d{4}/);
 assert.equal(state.dates.length,8);assert.ok(state.dates.every(d=>!d[1]&&state.ref.includes(d[0])));
 assert.equal(state.cells[0].negative,true);assert.equal(state.cells[0].color,'rgb(241, 138, 153)');
 assert.equal(state.cells[1].positive,true);assert.equal(state.cells[1].color,'rgb(85, 214, 166)');
 assert.ok(state.scrollWidth<=width+1);
 await p.screenshot({path:out+'/'+width+'-v9371-comparacao.png'});
 await p.locator('#comparTable button[data-mc885-cad-toggle]').click();
 const reg=await p.evaluate(async()=>{
  const s=document.querySelector('#comparOverlay .compar-scroll'),strip=document.querySelector('#r291FundStrip');
  const r=strip.getBoundingClientRect();s.scrollTop=s.scrollHeight;await new Promise(r=>setTimeout(r,200));
  return {before:r.top,after:strip.getBoundingClientRect().top,scrollTop:s.scrollTop};
 });
 console.log('rolagem',width,reg);assert.ok(reg.scrollTop>0);assert.ok(Math.abs(reg.before-reg.after)<2);
 await p.screenshot({path:out+'/'+width+'-v9371-rolagem.png'});
 await p.evaluate(()=>{fecharComparador();limparComparador()});await p.waitForTimeout(700);
 await p.evaluate(()=>{const b=window.__radarNativeBridgeV9369,gs=b.groups('mes'),ids=[gs[0].siicos[0],gs.find(g=>g.fim!==gs[0].fim).siicos[0]];for(const id of ids){const i=allRows.findIndex(r=>String(r.codfundo)===id);comparToggle(i,allRows[i],null)}abrirComparador()});
 await overlay.waitFor();await p.waitForTimeout(350);
 assert.equal(await p.locator('#comparTable tbody[data-v9371-shared-date]').count(),0);
 assert.equal(await p.locator('#comparTable tr[data-r284-metric="5"] .radar-ref').count(),0);
 await p.evaluate(()=>{fecharComparador();limparComparador()});await p.waitForTimeout(700);
 if(width===390){
  await p.evaluate(()=>{const group=window.__radarNativeBridgeV9369.groups('mes').find(g=>g.total>=6);for(const id of group.siicos.slice(0,6)){const i=allRows.findIndex(r=>String(r.codfundo)===id);comparToggle(i,allRows[i],null)}abrirComparador()});
  await overlay.waitFor(); await p.waitForTimeout(500);
  const horizontal=await p.evaluate(async()=>{const s=document.querySelector('#comparOverlay .compar-scroll'),strip=document.querySelector('#r291FundStrip'),track=strip.querySelector('.r291-track');s.scrollLeft=s.scrollWidth;await new Promise(r=>setTimeout(r,360));return {scroll:s.scrollLeft,transform:track.style.transform,headers:strip.querySelectorAll('.r291-fund').length}});
  console.log('6 fundos',horizontal);assert.equal(horizontal.headers,6);assert.ok(horizontal.scroll>0);assert.ok(horizontal.transform.includes('-'));
  await p.screenshot({path:out+'/'+width+'-v9371-seis-fundos.png'});
  const remove=p.locator('#r291FundStrip button[tabindex="0"]').last();await remove.click();await p.waitForFunction(()=>comparSet.size===5);
 }
 await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});