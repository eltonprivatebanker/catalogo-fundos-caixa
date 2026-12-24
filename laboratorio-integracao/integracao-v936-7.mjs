// V936.3: publicação parcial controlada, sem modificar as linhas financeiras legadas.
import {mountPeriodWorkspace} from './telas-periodos-v936-7.mjs';
const root=document.documentElement;
const mode=new URLSearchParams(location.search).get('financeiro');
const active=mode===null||mode==='periodos';
const sameOrigin=async path=>{
 const res=await fetch(new URL(path,import.meta.url),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!res.ok)throw Error('Recurso de integração indisponível.');
 return res.text();
};
function place(){
 let stage=document.getElementById('v877-stage');
 if(!stage)return false;
 let host=document.getElementById('v936-host');
 if(!host){
  host=document.createElement('section');host.id='v936-host';host.setAttribute('aria-label','Rentabilidades por período');
  host.textContent='Carregando dados dos fundos…';stage.append(host);
  launch(host);
 }else if(host.parentElement!==stage)stage.append(host);
 return true;
}
async function launch(host){
 try{
  const [css,html]=await Promise.all([sameOrigin('./telas-periodos-v936-6.css'),sameOrigin('./telas-periodos-v936-3-1.html')]);
  const shadow=host.attachShadow({mode:'open'}),style=document.createElement('style');
  style.textContent=css;shadow.append(style);
  const template=document.createElement('template');template.innerHTML=html;shadow.append(template.content);
  host.textContent='';mountPeriodWorkspace(host,shadow);
 }catch(e){
  host.dataset.ready='false';host.setAttribute('role','alert');console.warn('[Radar Fundos] Falha ao carregar a interface',e);host.textContent='Dados indisponíveis no momento. ';
  const a=document.createElement('button');a.type='button';a.textContent='Tentar novamente';a.addEventListener('click',()=>location.reload());host.append(a);
 }
}
if(active){
 root.setAttribute('data-v936','');
 const start=()=>{
  if(place())return;
  const mo=new MutationObserver(()=>{if(place())mo.disconnect()});
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(()=>{mo.disconnect();if(!document.getElementById('v936-host')){const alert=document.createElement('section');alert.id='v936-host';alert.setAttribute('role','alert');alert.textContent='Não foi possível abrir a estrutura do Radar Fundos. ';const a=document.createElement('button');a.type='button';a.textContent='Tentar novamente';a.addEventListener('click',()=>location.reload());alert.append(a);document.body.prepend(alert);}},25000);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
