/* Radar Fundos R217 — rede, sem Cache Storage e sem dados financeiros offline. */
'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET'||r.mode!=='navigate'||!r.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
  try{return await fetch(r,{cache:'no-store'});}
  catch(_){
   return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radar Fundos</title><body style="font:16px system-ui;background:#0a0e17;color:#e5edf8;padding:24px"><h1>Radar Fundos</h1><p>Sem conexão no momento. Conecte-se à internet para consultar dados atualizados.</p><p>Quando a conexão voltar, reabra o aplicativo ou atualize esta página.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  }
 })());
});
