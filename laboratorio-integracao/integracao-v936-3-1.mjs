// V936.3: publicação parcial controlada, sem modificar as linhas financeiras legadas.
import {RELEASE,newerVerifiedCycle} from './autorizacao-publicacao-v936-3.mjs';
import {mountPeriodWorkspace} from './telas-periodos-v936-3-1.mjs';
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
  // Antes de exibir a fotografia aprovada, nunca bloquear ou mascarar um ciclo posterior já verificado.
  if(mode===null&&window.__v93295Input){
   const legacy=await window.__v93295Input;
   if(newerVerifiedCycle({legacy,hash:window.__v93295PayloadHash,run:window.__v93295Run,reserve:!!window.__v934Reserva})){
    const next=new URL(location.href);next.searchParams.set('financeiro','atual');next.searchParams.set('aviso','ciclo-posterior');location.replace(next.href);return;
   }
  }
  const [css,html]=await Promise.all([sameOrigin('./telas-periodos-v936-3-1.css'),sameOrigin('./telas-periodos-v936-3-1.html')]);
  const shadow=host.attachShadow({mode:'open'}),style=document.createElement('style');
  style.textContent=css;shadow.append(style);
  const template=document.createElement('template');template.innerHTML=html;shadow.append(template.content);
  host.textContent='';mountPeriodWorkspace(host,shadow);
 }catch(e){
  host.dataset.ready='false';host.setAttribute('role','alert');console.warn('[Radar Fundos] Falha ao carregar a interface',e);host.textContent='Dados indisponíveis no momento. ';
  const a=document.createElement('a');a.href=location.pathname+'?financeiro=atual#catalogo';a.textContent=' Consultar a base anterior.';host.append(a);
 }
}
if(active){
 root.setAttribute('data-v936','');
 const start=()=>{
  if(place())return;
  const mo=new MutationObserver(()=>{if(place())mo.disconnect()});
  mo.observe(document.body,{childList:true,subtree:true});
  setTimeout(()=>{mo.disconnect();if(!document.getElementById('v936-host')){const alert=document.createElement('section');alert.id='v936-host';alert.setAttribute('role','alert');alert.textContent='Não foi possível abrir a estrutura do Radar Fundos. ';const a=document.createElement('a');a.href=location.pathname+'?financeiro=atual#catalogo';a.textContent='Consultar a base anterior.';alert.append(a);document.body.prepend(alert);}},25000);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
