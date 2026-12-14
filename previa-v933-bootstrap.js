// V933: entrada experimental opt-in. O endereço padrão permanece na base atual.
(()=>{"use strict";
const base={referenceDate:"2026-12-08",publicHash:"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267",assetHash:"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9",total:210};
const known={versao:"932.9.5",modo:"previa_experimental",homologado:false,publicar:false,aplicar:false,run_id:48929195672,tentativa:1,pasta:"run-48929195672-1",validado_em:"2026-12-12T04:11:05.744493+00:00",sha256_manifesto:"85033158979ef2d19962f262b89c129b9e3faa6b460815d1cb65da9171f6ea76",sha256_payload:"df8b11e5d0526c09a5a0aee0d171fd6677f33ec1f95d0329718fe513cd766fb3",referencia_publica:base.referenceDate,sha256_referencia_publica:base.publicHash,sha256_asset:base.assetHash};
const root=new URL("./laboratorio-integracao/previa-dinamica/",location.href);
const fetcher=(url,options={})=>fetch(url,{...options,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
const flags=x=>["homologado","publicar","aplicar"].every(k=>x?.[k]===false);
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function valid(p){return flags(p)&&p.versao==="932.9.5"&&p.modo==="previa_experimental"&&Number.isSafeInteger(p.run_id)&&p.run_id>=known.run_id&&Number.isSafeInteger(p.tentativa)&&p.tentativa>0&&p.pasta==="run-"+p.run_id+"-"+p.tentativa&&p.referencia_publica===base.referenceDate&&p.sha256_referencia_publica===base.publicHash&&p.sha256_asset===base.assetHash&&hex(p.sha256_manifesto)&&hex(p.sha256_payload)&&Number.isFinite(Date.parse(p.validado_em));}
async function load(p){
 if(!valid(p))throw Error("Ponteiro incompatível");
 const {loadExperimentalPreview}=await import("./laboratorio-integracao/carregador-dinamico-v932-9-5.mjs");
 const manifestURL=new URL(p.pasta+"/manifesto-dinamico-v932-9-5.json",root);
 let manifest=null;
 const data=await loadExperimentalPreview(manifestURL,{...base,manifestHash:p.sha256_manifesto},{fetcher:async(url,options)=>{
  const res=await fetcher(url,options);
  if(String(url)===String(manifestURL)&&res.ok)manifest=await res.clone().json();
  return res;
 }});
 if(!manifest||manifest.sha256!==p.sha256_payload||(p.resumo&&JSON.stringify(p.resumo)!==JSON.stringify(data.resumo)))throw Error("Manifesto divergente");
 return data;
}
async function resolve(){
 let p,err;
 try{const res=await fetcher(new URL("atual.json",root));if(!res.ok)throw Error("Ponteiro indisponível");p=await res.json();let last=0;try{last=Number(sessionStorage.getItem("v933-last-run")||0)}catch(e){}if(last>p.run_id)throw Error("Ponteiro anterior à última versão exibida");const data=await load(p);return {data,p,mode:"atual",error:""};}catch(e){err=e.message;}
 // Não utilizar uma base mais antiga quando uma referência mais nova já foi observada.
 if(p&&valid(p)&&(p.run_id>known.run_id||p.tentativa>known.tentativa))return {data:null,p:null,mode:"bloqueada",error:err};
 try{
  const last=Number(sessionStorage.getItem("v933-last-run")||0);
  if(last>known.run_id)throw Error("Uma versão mais recente já foi exibida nesta sessão");
  return {data:await load(known),p:known,mode:"reserva",error:err};
 }catch(e){return {data:null,p:null,mode:"bloqueada",error:err+"; "+e.message};}
}
window.__v933Enabled=true;
window.__v93295Input=resolve().then(x=>{
 window.__v933Load=x;
 if(x.data){window.__v93295PayloadHash=x.p.sha256_payload;window.__v93295ValidatedAt=x.p.validado_em;window.__v93295Run=x.p.run_id;try{sessionStorage.setItem("v933-last-run",String(x.p.run_id));}catch(e){}}
 return x.data;
});
function panel(){
 let n=document.getElementById("v933Notice");if(n)return n;
 n=document.createElement("aside");n.id="v933Notice";n.setAttribute("role","status");
 n.style.cssText="box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#292519;color:#f4e0ae;font:13px system-ui;border-bottom:1px solid #655637;";
 const s=document.createElement("span");s.style.flex="1 1 280px";s.textContent="V933 · Conferindo base experimental…";
 const label=document.createElement("label");label.textContent="Referência dos rankings: ";label.hidden=true;
 const select=document.createElement("select");select.setAttribute("aria-label","Referência dos rankings");label.append(select);
 const a=document.createElement("a");a.href="index.html";a.textContent="Catálogo atual";a.style.color="inherit";
 n.append(s,label,a);(document.getElementById("v877-stage")||document.body).prepend(n);
 return n;
}
window.__v93295Ready=(data,dates)=>{
 const n=panel(),status=window.__v933Load,br=d=>d.split("-").reverse().join("/");
 const select=n.querySelector("select");select.replaceChildren(...dates.map(d=>{const o=document.createElement("option");o.value=d;o.textContent=br(d);return o;}));
 n.querySelector("label").hidden=false;n.querySelector("span").textContent="V933 · PRÉVIA NÃO HOMOLOGADA · "+Object.entries(data.resumo.datas_financeiras).map(([d,k])=>k+" "+(d==="sem_cota"?"sem cota":"em "+br(d))).join(" · ")+(status.mode==="reserva"?" · Base de reserva; atualização indisponível":"");
 select.onchange=()=>{window.__v93295RankDate=select.value;try{renderRankings();window.__renderRankingsV562?.();}catch(e){console.error(e)}window.dispatchEvent(new Event("ranking-mobile-data-v932892"));};
 const coverage=document.getElementById("v932828Coverage");if(coverage)coverage.textContent=n.querySelector("span").textContent+" · Auditoria "+status.p.run_id+".";
 const version=document.getElementById("platformVersionV917");if(version)version.textContent="v933.0 · experimental";
 const label=document.querySelector(".desktop-nav-update-label-v730");if(label)label.textContent="COTAS · ÚLTIMA REFERÊNCIA";
 const note=document.querySelector(".v9328a-base-notice");if(note)note.textContent="Prévia não homologada";
 const proc=document.querySelector(".v93283-processing > span");const desktop=matchMedia("(min-width:821px)").matches&&!matchMedia("(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)").matches;const processingLabel=desktop?"Processado em":"Validado em";if(proc&&proc.textContent!==processingLabel)proc.textContent=processingLabel;
};
function init(){const n=panel();window.__v93295Input.then(data=>{if(!data)n.querySelector("span").textContent="V933 · Prévia bloqueada: "+window.__v933Load.error+". Use o catálogo atual; nenhuma base inferior foi aplicada.";});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
