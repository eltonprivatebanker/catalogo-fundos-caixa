// V934.1: base publicada comum, somente ponteiro aprovado. Flags de homologação intactas.
(()=>{"use strict";
const base={referenceDate:"2026-12-08",publicHash:"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267",assetHash:"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9",total:210};
const initial={"versao":"932.9.5","referencia_publica":"2026-12-08","sha256_referencia_publica":"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267","sha256_asset":"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9","resumo":{"total":210,"estados":{"referencia_publica_preservada":74,"avanco_simulado":136},"motivos":{"fora_do_lote_financeiro_p3":74},"datas_financeiras":{"2026-12-08":68,"2026-12-10":136,"sem_cota":6},"cotas_publicas_reproduzidas":136,"grupos_comparaveis":8},"homologado":false,"publicar":false,"aplicar":false,"modo":"previa_experimental","run_id":48952947120,"tentativa":1,"pasta":"run-48952947120-1","validado_em":"2026-12-12T14:27:56Z","sha256_manifesto":"29d09e82e1476ffb6f38f2e905ebec9aedf8e4c7a8cc2f1142c2f220872f4dff","sha256_payload":"e312c1cd95d1609bc343a1153beb67fdcabf012f86563c4915b7503a080b597c"};
const root=new URL("./laboratorio-integracao/previa-seletiva-v933-4/",location.href);
const fetcher=(url,options={})=>fetch(url,{...options,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
window.__v933Enabled=true;window.__v934PublicacaoSeletiva=true;
function panel(){
 let n=document.getElementById("v934Notice");if(n)return n;
 n=document.createElement("aside");n.id="v934Notice";n.hidden=true;n.setAttribute("role","status");
 n.style.cssText="box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#292519;color:#f4e0ae;font:13px system-ui;border-bottom:1px solid #655637;";
 const s=document.createElement("span");s.style.flex="1 1 280px";s.textContent="CVM · Conferindo atualização seletiva…";
 const label=document.createElement("label");label.hidden=true;label.textContent="Referência dos rankings: ";
 const select=document.createElement("select");select.setAttribute("aria-label","Referência dos rankings");label.append(select);
 const a=document.createElement("a");a.href="?financeiro=anterior"+(location.hash||"#catalogo");a.textContent="Base anterior (08/12)";a.style.color="inherit";a.hidden=true;
 n.append(s,label,a);(document.getElementById("v877-stage")||document.body).prepend(n);
 const style=document.createElement("style");style.textContent="#v934Notice[hidden],#v934Notice [hidden]{display:none!important} @media(max-width:820px){#v934Notice{font-size:11px!important;padding:6px 8px!important;gap:5px!important} #v934Notice select{min-height:36px;max-width:100%} #v934Notice[data-compact=true]{display:none!important}} @media (width > 820px){#v934Notice label,#v934Notice select,#v934Notice:has(>span[hidden]){display:none!important}}";document.head.append(style);return n;
}
async function load(release){
 if(!release||release.versao!==initial.versao||release.modo!==initial.modo||!['homologado','publicar','aplicar'].every(k=>release[k]===false)||release.sha256_asset!==base.assetHash||release.sha256_referencia_publica!==base.publicHash||release.referencia_publica!==base.referenceDate||!Number.isSafeInteger(release.run_id)||release.run_id<initial.run_id||!Number.isSafeInteger(release.tentativa)||release.tentativa<1||release.pasta!==`run-${release.run_id}-${release.tentativa}`||!['sha256_manifesto','sha256_payload'].every(k=>/^[a-f0-9]{64}$/.test(release[k]||''))||!Number.isFinite(Date.parse(release.validado_em)))throw Error('Ponteiro público inválido');
 const loader=await import("./laboratorio-integracao/carregador-dinamico-v932-9-5.mjs");
 const manifestURL=new URL(release.pasta+"/manifesto-dinamico-v932-9-5.json",root);
 let manifest;
 const data=await loader.loadExperimentalPreview(manifestURL,{...base,manifestHash:release.sha256_manifesto},{fetcher:async(url,options)=>{
  const res=await fetcher(url,options);if(String(url)===String(manifestURL)&&res.ok)manifest=await res.clone().json();return res;
 }});
 if(!manifest||manifest.sha256!==release.sha256_payload||JSON.stringify(data.resumo)!==JSON.stringify(release.resumo))throw Error("Base publicada divergente");
 window.__v93295PayloadHash=release.sha256_payload;window.__v93295ValidatedAt=release.validado_em;window.__v93295Run=release.run_id;
 return data;
}
async function published(){
 const res=await fetcher(new URL("./laboratorio-integracao/publicacao-v934/atual.json",location.href));
 if(!res.ok)throw Error("Ponteiro público indisponível");
 return res.json();
}
window.__v93295Input=(async()=>{
 try{return await load(await published());}catch(e){window.__v934Erro=String(e.message);}
 // A reserva é a última publicação aprovada, nunca a base experimental mutável.
 try{const res=await fetcher(new URL("./laboratorio-integracao/publicacao-v934/reserva.json",location.href));if(!res.ok)throw Error("Reserva indisponível");const d=await load(await res.json());window.__v934Reserva=true;return d;}catch(e){}
 try{const d=await load(initial);window.__v934Reserva=true;return d;}catch(e){window.__v934Erro=String(e.message);return null;}
})();
const br=d=>d.split("-").reverse().join("/");
function view(){
 const n=document.getElementById("v934Notice");if(!n)return;
 const ranking=document.documentElement.dataset.v875View==="rankings";
 n.querySelector("label").hidden=!(ranking&&n.dataset.ready==="true");
 const warning=!!window.__v934Reserva||n.dataset.failed==="true";
 n.querySelector("span").hidden=!warning;
 n.hidden=!(warning||(ranking&&n.dataset.ready==="true"));
 n.dataset.compact=String(n.hidden);
 if(!warning&&ranking){n.style.background="transparent";n.style.color="inherit";n.style.borderBottom="0";n.style.padding="4px 12px";}
}
function labels(){
 const audit=window.__V932_AUDIT__;if(!audit||!window.__v934PublicacaoSeletiva)return;
 const version=document.getElementById("platformVersionV917");if(version&&version.textContent!=="v934.1 · seletiva")version.textContent="v934.1 · seletiva";
 const label=document.querySelector("#desktopNavUpdateBoxV730 .desktop-nav-update-label-v730");if(label&&label.textContent!=="COTAS · ÚLTIMA REFERÊNCIA")label.textContent="COTAS · ÚLTIMA REFERÊNCIA";
 const note=document.querySelector("#desktopNavUpdateBoxV730 .v9328a-base-notice");if(note&&note.textContent!=="Em conferência")note.textContent="Em conferência";
 const proc=document.querySelector(".v93283-processing > span");const desktop=matchMedia("(min-width:821px)").matches&&!matchMedia("(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)").matches;const processingLabel=desktop?"Processado em":"Validado em";if(proc&&proc.textContent!==processingLabel)proc.textContent=processingLabel;
}
window.__v93295Ready=(data,dates)=>{
 const n=panel(),select=n.querySelector("select");
 select.replaceChildren(...dates.map(d=>{const o=document.createElement("option");o.value=d;o.textContent=br(d);return o;}));
 n.dataset.ready="true";
 const counts=data.resumo.datas_financeiras;
 const ordered=Object.entries(counts).filter(([d])=>d!=="sem_cota").sort(([a],[b])=>b.localeCompare(a)).map(([d,k])=>k+" fundos em "+br(d));
 if(counts.sem_cota)ordered.push(counts.sem_cota+" sem cota");
 n.querySelector("span").textContent="CVM · "+ordered.join(" · ")+" · Em conferência"+(window.__v934Reserva?" · Base de reserva":"");
 view();
 select.onchange=()=>{window.__v93295RankDate=select.value;try{renderRankings();window.__renderRankingsV562?.();}catch(e){console.error(e)}window.dispatchEvent(new Event("ranking-mobile-data-v932892"));};
 const coverage=document.getElementById("v932828Coverage");if(coverage)coverage.textContent="Referência exibida: "+br(dates[0])+" · "+(data.resumo.total-(counts.sem_cota||0))+" cotas diárias de "+data.resumo.total+" produtos. "+ordered.join(" · ")+". Dados financeiros em conferência; não utilizar para contratação."+(window.__v934Reserva?" Base de reserva.":"");
};
function init(){
 const n=panel(),status=document.getElementById("v921Status");
 if(status)new MutationObserver(labels).observe(status,{subtree:true,childList:true,characterData:true});
 window.addEventListener("load",()=>{labels();view();},{once:true});
 new MutationObserver(view).observe(document.documentElement,{attributes:true,attributeFilter:["data-v875-view"]});
 window.addEventListener("hashchange",view);view();
 window.__v93295Input.then(data=>{if(!data){n.querySelector("span").textContent="Base seletiva indisponível. Consulte a base anterior, de 08/12, se necessário.";n.querySelector("a").hidden=false;n.dataset.failed="true";view();}});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
