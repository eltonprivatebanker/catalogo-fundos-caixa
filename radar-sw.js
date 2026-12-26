/* Radar Fundos — offline R294. Network first; cached public assets only. */
'use strict';
const CACHE='radar-offline-r294';
const scope=new URL(self.registration.scope);
const fallback=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radar Fundos</title><style>body{margin:0;background:#101925;color:#e5edf8;font:16px system-ui}header{padding:20px;border-bottom:1px solid #344152;font-weight:700}main{min-height:75vh;display:grid;place-items:center;padding:20px;box-sizing:border-box}article{max-width:340px;text-align:center;background:#202b38;border:1px solid #344152;border-radius:16px;padding:28px}h1{font-size:21px}p{color:#b5c2d2;font-size:14px}button{width:100%;padding:12px;background:#2563eb;color:white;border:0;border-radius:8px;font:inherit;cursor:pointer}svg{color:#eab65b}</style><header>Radar Fundos</header><main><article><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 2l20 20M8 8a10 10 0 0 1 14 2M2 10a15 15 0 0 1 3-2M5 14a10 10 0 0 1 5-3m4 1a10 10 0 0 1 5 2M9 18a4 4 0 0 1 6 0"/><circle cx="12" cy="21" r="1"/></svg><h1>Você está sem conexão</h1><p>Não há uma cópia disponível para consulta. Conecte-se à internet para acessar o catálogo.</p><button onclick="location.reload()">Tentar novamente</button><p>Reconexão automática quando a rede voltar.</p></article></main><script>addEventListener('online',()=>location.reload());</script></html>`;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('radar-offline-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
function allowed(r){const u=new URL(r.url);return r.method==='GET'&&(u.href.startsWith(scope.href)||u.origin==='https://cdnjs.cloudflare.com')&&(r.mode==='navigate'||['script','style','image','font'].includes(r.destination)||/\.(json|csv)$/i.test(u.pathname));}
// Mobile R308: preserve network-first financial freshness, but do not hold
// the installed app's launch screen until the entire response is cached.
function mobileRequest(r){
 return self.navigator.userAgentData?.mobile===true||
  r.headers.get('sec-ch-ua-mobile')==='?1'||
  /Android|iPhone|iPad|iPod|Mobile/i.test(self.navigator.userAgent||'');
}
async function mobileFallback(r){
 const saved=await (await caches.open(CACHE)).match(r);
 if(saved){
  if(r.mode!=='navigate')return saved;
  const h=new Headers(saved.headers);
  h.set('Content-Type','text/html; charset=utf-8');
  h.delete('Content-Length');h.delete('Content-Encoding');
  const html=await saved.text();
  return new Response(html.replace(/<head(?:\s[^>]*)?>/i,m=>m+'<script>window.__radarOfflineSnapshot=true;</script>'),{headers:h});
 }
 return null;
}
async function mobileNetwork(r){
 const controller=new AbortController();
 let timer;
 // Static, same-origin resources may use HTTP revalidation (ETag/304).
 // HTML, JSON and CSV still bypass the browser HTTP cache.
 const staticAsset=r.mode!=='navigate'&&new URL(r.url).origin===scope.origin&&
  ['script','style','image','font'].includes(r.destination);
 const network=fetch(r,{cache:staticAsset?'no-cache':'no-store',signal:controller.signal}).then(response=>{
  if(!response.ok&&response.type!=='opaque')throw Error('network');
  return response;
 });
 try{
  let response;
  if(r.mode==='navigate'){
   // A slow server must not leave a repeat launch indefinitely on the
   // native splash. Never fabricate data or interrupt a cold launch.
   const expired=Symbol('navigation-timeout');
   response=await Promise.race([network,new Promise(resolve=>{timer=setTimeout(()=>resolve(expired),6000);})]);
   if(response===expired){
    const saved=await mobileFallback(r);
    if(saved){controller.abort();return {response:saved};}
    response=await network;
   }
  }else response=await network;
  // Clone before returning: stream to the page now, persist in parallel.
  let write;
  try{
   const copy=response.clone();
   write=caches.open(CACHE).then(c=>c.put(r,copy)).catch(()=>{});
  }catch(_){}
  return {response,write};
 }catch(_){
  const saved=await mobileFallback(r).catch(()=>null);
  return {response:saved||(r.mode==='navigate'?new Response(fallback,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}):Response.error())};
 }finally{clearTimeout(timer);}
}
self.addEventListener('fetch',e=>{const r=e.request;if(!allowed(r))return;if(mobileRequest(r)){const result=mobileNetwork(r);e.respondWith(result.then(x=>x.response));e.waitUntil(result.then(x=>x.write));return;}e.respondWith((async()=>{const c=await caches.open(CACHE);try{const response=await fetch(r,{cache:'no-store'});if(!response.ok&&response.type!=='opaque')throw Error('network');if(response.ok||response.type==='opaque'){try{await c.put(r,response.clone());}catch(_){}}return response;}catch(_){const saved=await c.match(r);if(saved){if(r.mode==='navigate'){const h=new Headers(saved.headers);h.set('Content-Type','text/html; charset=utf-8');h.delete('Content-Length');h.delete('Content-Encoding');const html=await saved.text();return new Response(html.replace(/<head(?:\s[^>]*)?>/i,m=>m+'<script>window.__radarOfflineSnapshot=true;</script>'),{headers:h});}return saved;}if(r.mode==='navigate')return new Response(fallback,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});return Response.error();}})());});
