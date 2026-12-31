'use strict';
// Deterministic unit coverage of the actual inline telemetry, without a real browser.
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=readFileSync('index.html','utf8');
const source=html.match(/<script id="radar-rotation-r384">([\s\S]*?)<\/script>/)[1];
function harness(w=390,h=844,coarse=true){
 let t=0,serial=0,published=0;
 const frames=new Map(),timers=new Map(),listeners=new Map(),visualListeners=new Map();
 const root={dataset:{v875View:'catalogo'},hasAttribute:key=>['data-mobile-foundation-v932860','data-mobile-catalog-v932862'].includes(key)};
 const ctx={window:null,innerWidth:w,innerHeight:h,performance:{now:()=>t},document:{documentElement:root,getElementById:()=>null},
  matchMedia:q=>({get matches(){return q.includes('pointer:coarse')?coarse&&ctx.innerWidth>ctx.innerHeight&&ctx.innerWidth<=1024&&ctx.innerHeight<=600:ctx.innerWidth<=820;}}),
  addEventListener:(k,cb)=>listeners.set(k,cb),Event:class{constructor(type){this.type=type;}},
  dispatchEvent:e=>{if(e.type==='radar:rotation-r386')published++;},
  requestAnimationFrame:cb=>{frames.set(++serial,cb);return serial;},cancelAnimationFrame:id=>frames.delete(id),
  setTimeout:(cb,delay)=>{timers.set(++serial,{cb,due:t+delay});return serial;},clearTimeout:id=>timers.delete(id),
  visualViewport:{addEventListener:(k,cb)=>visualListeners.set(k,cb)}};
 ctx.window=ctx;vm.runInNewContext(source,ctx);
 const api=ctx.__radarRotationR384;
 function step(ms=16){t+=ms;const due=[...frames.values()];frames.clear();for(const cb of due)cb(t);for(const [id,x] of [...timers])if(x.due<=t){timers.delete(id);x.cb();}}
 function settle(){for(let i=0;i<40;i++)step();}
 function rotate(w,h,route='catalogo'){root.dataset.v875View=route;ctx.innerWidth=w;ctx.innerHeight=h;listeners.get('orientationchange')?.();listeners.get('resize')?.();visualListeners.get('resize')?.();api.skipLegacyCatalog();step();}
 return {ctx,api,step,settle,rotate,published:()=>published,frames:()=>frames.size};
}
{
 const h=harness();assert.equal(h.frames(),0);assert.equal(h.api.snapshot(),null);
 h.rotate(780,390);assert.equal(h.api.snapshot().pending,true);h.settle();const m=h.api.snapshot();
 assert.equal(m.resize,1);assert.equal(m.visualResize,1);assert.equal(m.orientationEvents,1);assert.equal(m.skippedLegacy,1);assert.equal(m.to.orientation,'horizontal');assert.equal(m.to.mobile,true);assert.equal(m.timedOut,false);assert.equal(h.frames(),0);assert.equal(h.published(),2);
 h.rotate(390,844,'rankings');h.step(100);h.settle();const r=h.api.snapshot();assert.equal(r.route,'rankings');assert.ok(r.maxFrameMs>=100);assert.ok(r.totalMs>=100);assert.equal(h.api.history().length,2);assert.equal(h.api.worst().id,r.id);
 h.rotate(844,390,'mercado');h.settle();assert.equal(h.api.snapshot().to.mobile,false);assert.equal(h.api.skipLegacyCatalog(),false);
 h.rotate(390,844,'mercado');h.step(100);h.rotate(780,390,'mercado');h.settle();assert.equal(h.api.history().at(-2).interrupted,true);assert.equal(h.api.snapshot().to.orientation,'horizontal');
}
{
 const h=harness();h.rotate(780,390);for(let i=0;i<40;i++)h.step(100);const m=h.api.snapshot();assert.equal(m.timedOut,true);assert.ok(m.totalMs>=3500);assert.equal(h.frames(),0);
}
{
 const h=harness(1366,768,false);assert.equal(h.api,undefined);assert.equal(h.frames(),0);
}
console.log('R386: telemetry unit PASS (batch, two directions, interruption, timeout, breakpoint, desktop idle)');

// R387: inactive legacy geometry is never reached on modern mobile, but
// native catalog fallback and the existing desktop path remain available.
{
 const m=html.match(/function catalogHiddenR387\(\)\{[^\n]+\}\nfunction skipCatalogGeometryR387\(\)\{[^\n]+\}/);
 assert.ok(m);
 let mode=true,native=false,route='rankings';
 const root={dataset:{get v875View(){return route;}},hasAttribute:k=>k==='data-mobile-foundation-v932860'?mode:k==='data-mobile-catalog-v932862'?native:false};
 const api=vm.runInNewContext(m[0]+';({hidden:catalogHiddenR387,skip:skipCatalogGeometryR387})',{document:{documentElement:root}});
 for(const r of ['inicio','comparador','rankings','mercado']){route=r;assert.equal(api.hidden(),true);assert.equal(api.skip(),true);}
 route='catalogo';assert.equal(api.hidden(),false);assert.equal(api.skip(),false);native=true;assert.equal(api.skip(),true);
 mode=false;route='rankings';assert.equal(api.hidden(),false);assert.equal(api.skip(),false);
}
console.log('R387: active route / hidden legacy catalog / desktop fallback PASS');
