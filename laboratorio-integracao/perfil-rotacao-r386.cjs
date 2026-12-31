'use strict';
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
const p=await browser.newPage({viewport:{width:360,height:699},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await p.addInitScript(()=>{
 const stats=new Map(); let enabled=false;
 const site=()=>String(new Error().stack).split('\n').slice(3,6).map(x=>x.trim().replace(/https?:\/\/[^/]+\//,'')).join(' | ');
 const wrap=(fn,k)=>{if(!enabled)return fn;const name=k+' '+site();return function(...args){if(!enabled)return fn.apply(this,args);const start=performance.now();try{return fn.apply(this,args)}finally{const d=performance.now()-start,v=stats.get(name)||{n:0,ms:0};v.n++;v.ms+=d;stats.set(name,v)}}};
 const raf=window.requestAnimationFrame;window.requestAnimationFrame=function(fn){return raf.call(this,wrap(fn,'RAF'))};
 const timeout=window.setTimeout;window.setTimeout=function(fn,...args){return timeout.call(this,typeof fn==='function'?wrap(fn,'timeout'):fn,...args)};
 const MO=window.MutationObserver;window.MutationObserver=class extends MO{constructor(fn){const name='MO '+site();super(function(...args){if(!enabled)return fn.apply(this,args);const t=performance.now();try{return fn.apply(this,args)}finally{const v=stats.get(name)||{n:0,ms:0};v.n++;v.ms+=performance.now()-t;stats.set(name,v)}})}};
 const RO=window.ResizeObserver;window.ResizeObserver=class extends RO{constructor(fn){const name='RO '+site();super(function(...args){if(!enabled)return fn.apply(this,args);const t=performance.now();try{return fn.apply(this,args)}finally{const v=stats.get(name)||{n:0,ms:0};v.n++;v.ms+=performance.now()-t;stats.set(name,v)}})}};
 window.r386Profile={start:()=>{stats.clear();enabled=true},end:()=>{enabled=false;return [...stats].sort((a,b)=>b[1].ms-a[1].ms).slice(0,25).map(([source,v])=>({source,n:v.n,ms:Math.round(v.ms)}))}};
});
await p.goto('http://127.0.0.1:8765/catalogo-fundos-caixa/#catalogo',{waitUntil:'commit'});
await p.waitForFunction(()=>document.documentElement.dataset.r332CatalogData==='ready'&&window.__radarRotationR384&&window.__radarNavigateR220,{}, {timeout:60000});
await p.waitForTimeout(1800);
for(const route of ['catalogo','comparador','rankings','mercado']){
 await p.evaluate(route=>window.__radarNavigateR220(route),route);await p.waitForTimeout(500);
 for(const [width,height] of [[699,330],[360,699]]){
  await p.evaluate(()=>r386Profile.start());await p.setViewportSize({width,height});await p.waitForTimeout(3800);
  const r=await p.evaluate(()=>({m:window.__radarRotationR384.snapshot(),profile:r386Profile.end()}));console.log('R386 DEVICE',route,width,JSON.stringify(r.m));console.log('R386 CALLBACK',route,width,JSON.stringify(r.profile.slice(0,12)));
 }
}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
