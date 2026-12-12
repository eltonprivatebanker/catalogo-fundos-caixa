// V934: publicação financeira seletiva pontual, autorizada para consulta desktop.
// Não usa o ponteiro mutável do laboratório e não altera flags de homologação.
(()=>{"use strict";
const base={referenceDate:"2026-12-08",publicHash:"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267",assetHash:"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9",total:210};
const release={"versao":"932.9.5","referencia_publica":"2026-12-08","sha256_referencia_publica":"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267","sha256_asset":"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9","resumo":{"total":210,"estados":{"referencia_publica_preservada":74,"avanco_simulado":136},"motivos":{"fora_do_lote_financeiro_p3":74},"datas_financeiras":{"2026-12-08":68,"2026-12-10":136,"sem_cota":6},"cotas_publicas_reproduzidas":136,"grupos_comparaveis":8},"homologado":false,"publicar":false,"aplicar":false,"modo":"previa_experimental","run_id":48952947120,"tentativa":1,"pasta":"run-48952947120-1","validado_em":"2026-12-12T14:27:56Z","sha256_manifesto":"29d09e82e1476ffb6f38f2e905ebec9aedf8e4c7a8cc2f1142c2f220872f4dff","sha256_payload":"e312c1cd95d1609bc343a1153beb67fdcabf012f86563c4915b7503a080b597c"};
const root=new URL("./laboratorio-integracao/previa-seletiva-v933-4/",location.href);
const fetcher=(url,options={})=>fetch(url,{...options,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
window.__v933Enabled=true;window.__v934PublicacaoSeletiva=true;
function panel(){
 let n=document.getElementById("v934Notice");if(n)return n;
 n=document.createElement("aside");n.id="v934Notice";n.setAttribute("role","status");
 n.style.cssText="box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#292519;color:#f4e0ae;font:13px system-ui;border-bottom:1px solid #655637;";
 const s=document.createElement("span");s.style.flex="1 1 280px";s.textContent="CVM · Conferindo atualização seletiva…";
 const label=document.createElement("label");label.hidden=true;label.textContent="Referência dos rankings: ";
 const select=document.createElement("select");select.setAttribute("aria-label","Referência dos rankings");label.append(select);
 const a=document.createElement("a");a.href="?financeiro=anterior"+(location.hash||"#catalogo");a.textContent="Base anterior (08/12)";a.style.color="inherit";a.hidden=true;
 n.append(s,label,a);(document.getElementById("v877-stage")||document.body).prepend(n);return n;
}
async function load(){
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
window.__v93295Input=load().catch(e=>{window.__v934Erro=String(e.message);return null;});
const br=d=>d.split("-").reverse().join("/");
function labels(){
 const audit=window.__V932_AUDIT__;if(!audit||!window.__v934PublicacaoSeletiva)return;
 const version=document.getElementById("platformVersionV917");if(version&&version.textContent!=="v934 · seletiva")version.textContent="v934 · seletiva";
 const label=document.querySelector("#desktopNavUpdateBoxV730 .desktop-nav-update-label-v730");if(label&&label.textContent!=="COTAS · ÚLTIMA REFERÊNCIA")label.textContent="COTAS · ÚLTIMA REFERÊNCIA";
 const note=document.querySelector("#desktopNavUpdateBoxV730 .v9328a-base-notice");if(note&&note.textContent!=="Em conferência")note.textContent="Em conferência";
 const proc=document.querySelector(".v93283-processing > span");if(proc&&proc.textContent!=="Validado em")proc.textContent="Validado em";
}
window.__v93295Ready=(data,dates)=>{
 const n=panel(),select=n.querySelector("select");
 select.replaceChildren(...dates.map(d=>{const o=document.createElement("option");o.value=d;o.textContent=br(d);return o;}));
 n.querySelector("label").hidden=false;
 n.querySelector("span").textContent="Atualização seletiva · CVM/BCB em conferência · "+Object.entries(data.resumo.datas_financeiras).sort(([a],[b])=>b.localeCompare(a)).map(([d,k])=>k+" "+(d==="sem_cota"?"sem cota":"em "+br(d))).join(" · ");
 select.onchange=()=>{window.__v93295RankDate=select.value;try{renderRankings();window.__renderRankingsV562?.();}catch(e){console.error(e)}window.dispatchEvent(new Event("ranking-mobile-data-v932892"));};
 const coverage=document.getElementById("v932828Coverage");if(coverage)coverage.textContent=n.querySelector("span").textContent+". Dados financeiros em conferência; não utilizar para contratação. Auditoria 48985455284.";
};
function init(){
 const n=panel(),status=document.getElementById("v921Status");
 if(status)new MutationObserver(labels).observe(status,{subtree:true,childList:true,characterData:true});
 window.addEventListener("load",labels,{once:true});
 window.__v93295Input.then(data=>{if(!data){n.querySelector("span").textContent="Base seletiva indisponível. Consulte a base anterior, de 08/12, se necessário.";n.querySelector("a").hidden=false;}});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
