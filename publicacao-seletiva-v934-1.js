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


// V935.2: camada exclusivamente visual de cotas pontuais CVM reproduzidas.
// Nao altera allRows, Data Rentabilidade Ref, Cota (R$), CDI, ranking, comparador ou exportacao financeira.
(()=>{
"use strict";
const mode="cotas_pontuais_experimentais",dir=new URL("./conferencia-cvm-dados/",location.href);
const locked=x=>x&&["homologado","publicar","aplicar"].every(k=>x[k]===false);
const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const iso=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const br=x=>x.split("-").reverse().join("/");
const short=x=>br(x).slice(0,5);
const key=x=>String(x??"").replace(/^0+(?=\d)/,"");
const digits=x=>String(x??"").replace(/\D/g,"");
const decimal=x=>typeof x==="string"&&/^\d+(?:\.\d+)?$/.test(x)&&Number.isFinite(Number(x))&&Number(x)>0;
const normalized=x=>x.replace(/^0+(?=\d)/,"").replace(/(\.\d*?)0+$/,"$1").replace(/\.$/,"");
const same=(a,b)=>decimal(a)&&decimal(b)&&normalized(a)===normalized(b);
const money=x=>"R$ "+Number(x).toLocaleString("pt-BR",{minimumFractionDigits:6,maximumFractionDigits:8,useGrouping:true});
const require=(ok,m)=>{if(!ok)throw Error(m)};
async function read(name,digest){
 const res=await fetch(new URL(name,dir),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
 require(res.ok,"Arquivo pontual indisponível");const bytes=await res.arrayBuffer();require(bytes.byteLength<=2_500_000,"Arquivo pontual excessivo");
 if(digest){require(hash(digest),"Hash inválido");const h=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");require(h===digest,"Hash pontual divergente")}
 return JSON.parse(new TextDecoder().decode(bytes));
}
function validate(t,r,s,p){
 require(locked(t)&&locked(r)&&locked(s)&&locked(p)&&t.versao===1&&r.versao===1&&t.modo===mode&&r.modo===mode&&s.modo==="conferencia_experimental","Modo pontual inválido");
 require(Number.isSafeInteger(t.run_id)&&t.run_id>0&&Number.isSafeInteger(t.tentativa)&&t.tentativa>0&&t.arquivo==="cotas-pontuais-run-"+t.run_id+"-"+t.tentativa+".json"&&iso(t.referencia),"Ponteiro pontual inválido");
 for(const k of ["run_id","tentativa","referencia"])require(t[k]===r[k]&&r[k]===s[k],"Fonte pontual divergente");
 require(r.sha256_asset===p.sha256_asset&&hash(r.sha256_asset)&&hash(r.sha256_artefato)&&r.sha256_artefato===s.sha256_artefato,"Cadastro ou artefato divergente");
 require(Array.isArray(r.fontes)&&r.fontes.length>0&&r.fontes.every(f=>hash(f.sha256)&&/^https:\/\/dados\.cvm\.gov\.br\/dados\/FI\/DOC\/INF_DIARIO\/DADOS\/inf_diario_fi_\d{6}\.zip$/.test(f.url)),"Fonte CVM inválida");
 require(Array.isArray(s.rows)&&s.rows.length===210&&Array.isArray(p.registros)&&p.registros.length===210&&Array.isArray(r.registros)&&r.registros.length>0&&r.registros.length<=210,"Universo pontual inválido");
 const central=new Map(s.rows.map(x=>[key(x.siico),x])),base=new Map(p.registros.map(x=>[key(x.siico),x])),seen=new Set(),identities=new Set(),overlay=new Map();
 require(central.size===210&&base.size===210,"Universo duplicado");
 for(const q of r.registros){
  const id=key(q.siico),x=central.get(id),b=base.get(id),f=b?.registro_fonte,c=f?.candidato;
  require(/^\d+$/.test(id)&&!seen.has(id)&&/^\d{14}$/.test(q.cnpj)&&typeof q.subclasse==="string"&&/^[A-Za-z0-9_-]{0,80}$/.test(q.subclasse)&&iso(q.data)&&q.data<=t.referencia&&decimal(q.cota),"Registro pontual inválido");
  const identity=q.cnpj+"|"+q.subclasse+"|"+q.data;require(!identities.has(identity),"Chave pontual duplicada");seen.add(id);identities.add(identity);
  require(x&&b&&f&&x.cnpj===q.cnpj&&x.cnpj_cvm===q.cnpj&&f.cnpj_caixa===q.cnpj&&x.data===q.data&&same(x.cota,q.cota),"Cota não coincide com coleta ou cadastro");
  require(r.fontes.some(z=>z.url.endsWith("inf_diario_fi_"+q.data.slice(0,7).replace("-","")+".zip")),"Fonte do mês ausente");
  // Nao atribuir cota de uma nova identidade comercial/financeira, nem liberar fundos sem serie historica.
  if(!c||c.cnpj_financeiro!==q.cnpj||(c.id_subclasse||"")!==q.subclasse||c.tipo_fundo!=="FI"||!iso(b.data_referencia_financeira)||q.data<=b.data_referencia_financeira)continue;
  overlay.set(id,Object.freeze({...q,serie:b.data_referencia_financeira}));
 }
 return overlay;
}
let map=new Map(),pending=false,active=false;
function item(row){const q=map.get(key(row?.codfundo));return q&&digits(row.CNPJ)===q.cnpj&&row["Data Rentabilidade Ref"]===br(q.serie)?q:null}
function note(parent,q,cls=""){
 let el=parent.querySelector(":scope > .v9352-quote");
 if(!q){el?.remove();return}
 if(!el){el=document.createElement("div");el.className="v9352-quote "+cls;parent.append(el)}
 const mobile=document.documentElement.hasAttribute("data-mobile-foundation-v932860")||matchMedia("(max-width:820px)").matches;
 const cardSummary=mobile&&parent.classList.contains("fund-card-list-left");
 const signature=q.siico+"|"+q.data+"|"+q.cota+"|"+q.serie+"|"+mobile+"|"+cardSummary;if(el.dataset.signature===signature)return;
 el.dataset.signature=signature;el.dataset.siico=q.siico;el.dataset.dataCota=q.data;el.dataset.dataSerie=q.serie;
 if(mobile&&!cls){
  const native=window.__radarNativeBridgeV9369,financial=native?.financial(q.siico);
  const published=financial?.cotaPublicada?.valor;
  const details=document.createElement("details"),label=document.createElement("summary"),info=document.createElement("div");
  label.textContent="ⓘ Em conferência";
  info.textContent="Cota CVM "+short(q.data)+" · "+money(q.cota)+" — observação pontual. A rentabilidade permanece na série de "+short(q.serie)+".";
  label.style.cssText="cursor:pointer;color:var(--radar-text,#d7e7ee);font-weight:550";
  info.style.cssText="margin-top:4px;color:var(--radar-muted,#aebbd0)";
  details.append(label,info);
  const quote=document.createElement("span");quote.textContent="Cota em "+short(q.serie)+(published!=null&&Number.isFinite(Number(published))?" · "+money(String(published)):"");
  quote.style.color="var(--radar-text,#d7e7ee)";
  el.replaceChildren(...(cardSummary?[]:[quote]),details);el.removeAttribute("title");return;
 }
 const strong=document.createElement("strong");strong.textContent="Cota CVM "+short(q.data)+": "+money(q.cota);
 const small=document.createElement("span");small.textContent="Rentab. "+short(q.serie)+" · em conferência";
 const native=window.__radarNativeBridgeV9369;
 if(native){
  const f=native.financial(q.siico);
  small.textContent="Cota publicada "+short(q.serie)+" · "+money(String(f.cotaPublicada.valor));
  el.replaceChildren(strong,small);
  el.title="Cota observada em "+br(q.data)+" · Cota publicada em "+br(q.serie)+". Consulte a data de cada retorno.";
  return;
 }
 el.replaceChildren(strong,small);
 el.title="Cota pontual CVM de "+br(q.data)+" · "+q.cota.replace(".",",")+" · "+(q.subclasse?"subclasse "+q.subclasse+" · ":"")+"Rentabilidades e CDI da série de "+br(q.serie)+" · prévia não homologada; não usar para contratação.";
}
function refresh(){
 pending=false;if(!active||typeof filtered==="undefined"||!Array.isArray(filtered))return;
 const section=document.getElementById("sec-fundos");if(!section)return;
 for(const tr of section.querySelectorAll("#tableBody tr[data-idx]")){
  const row=filtered[Number(tr.dataset.idx)],q=item(row),cell=tr.querySelector(".col-fundo");if(!cell)continue;
  note(cell,q);
  const legacy=cell.querySelector(".v923-fund-source");if(legacy&&q&&!legacy.hasAttribute("data-v9352-series")){legacy.dataset.v9352Series="true";legacy.style.setProperty("display","none","important")}
  else if(legacy&&!q&&legacy.hasAttribute("data-v9352-series")){legacy.removeAttribute("data-v9352-series");legacy.style.removeProperty("display")}
  // Na vista completa, o campo numerico continua sendo a cota da serie / mesma ordenacao.
  const head=section.querySelector("#tableHead tr");const col=head?[...head.cells].findIndex(x=>x.dataset.column==="Cota (R$)"):-1;
  if(col>=0&&tr.cells[col]&&q){const td=tr.cells[col];let l=td.querySelector(".v9352-series-label");if(!l){l=document.createElement("small");l.className="v9352-series-label";td.append(l)}const label="Série "+short(q.serie);if(l.textContent!==label)l.textContent=label}
  else tr.querySelector(".v9352-series-label")?.remove();
  const detail=tr.nextElementSibling?.matches(".detail-row")?tr.nextElementSibling.querySelector(".detail-main"):null;if(detail)note(detail,q,"v9352-detail");
 }
 for(const card of section.querySelectorAll("#mobileFundCards .fund-card-mobile[data-idx],#mobileFundCards .fund-list-row-v45[data-idx]")){
  const q=item(filtered[Number(card.dataset.idx)]),parent=card.querySelector(".fund-card-list-left,.fund-list-main-v45")||card;note(parent,q);
  const metric=[...card.querySelectorAll(".fund-metric-label")].find(x=>x.textContent==="Cota"||x.hasAttribute("data-v9352-series"));
  if(metric&&q){const label="Cota da série "+short(q.serie);if(metric.textContent!==label)metric.textContent=label;metric.dataset.v9352Series="true"}
  else if(metric?.hasAttribute("data-v9352-series")){metric.textContent="Cota";metric.removeAttribute("data-v9352-series")}
 }
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh)}}
function mount(p){
 const section=document.getElementById("sec-fundos");if(!section||!map.size)return;
 const css=document.createElement("style");css.textContent=".v9352-quote{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;font-size:10px;line-height:1.4;margin:3px 0;color:#d7e7ee;white-space:normal;max-width:100%;overflow-wrap:anywhere}.v9352-quote strong{font-size:inherit;font-weight:650;color:#80d8ef}.v9352-quote span{color:#e5b96a}.v9352-detail{padding:8px 10px;margin:7px 0;border:1px solid #40556b;border-radius:6px;font-size:12px}.v9352-series-label{display:block;font-size:10px;color:#e5b96a}.v9352-coverage{font-size:11px;color:var(--muted,#94a3b8);margin:6px 0;line-height:1.5}.v9352-coverage a{color:inherit;text-decoration:underline}#mobileFundCards .v9352-quote{font-size:11px;margin:5px 0}";
 document.head.append(css);
 const coverage=document.createElement("div");coverage.className="v9352-coverage";coverage.id="v9352Coverage";coverage.setAttribute("role","status");
 const dates=new Map();for(const x of p.registros){const q=map.get(key(x.siico)),d=q?.data||x.data_referencia_financeira;if(d)dates.set(d,(dates.get(d)||0)+1)}
 const mostRecent=[...dates.keys()].sort().at(-1),total=[...dates.values()].reduce((a,b)=>a+b,0);
 coverage.textContent=total+" cotas CVM localizadas · "+dates.get(mostRecent)+" em "+br(mostRecent)+" · "+map.size+" com rentabilidades em referência anterior. ";
 const a=document.createElement("a");a.href="./conferencia-cvm.html";a.textContent="Conferir cotas";coverage.append(a);
 const wrap=section.querySelector(".table-wrap");if(wrap)wrap.before(coverage);else section.prepend(coverage);
 active=true;new MutationObserver(schedule).observe(section,{childList:true,subtree:true});window.addEventListener("hashchange",schedule);matchMedia("(max-width:820px)").addEventListener("change",schedule);schedule();
 window.__V9352_QUOTE_AUDIT__=Object.freeze({estado:"ativo",pontuais:map.size,total,referencias:Object.fromEntries(dates),homologado:false});
}
window.__V9352_QUOTE_AUDIT__=Object.freeze({estado:"carregando",pontuais:0});
(async()=>{
 try{
  const p=await window.__v93295Input;if(!p||window.__v934Reserva)throw Error("Base de reserva ou indisponível");
  const t=await read("cotas-pontuais-atual.json");require(locked(t)&&t.versao===1&&t.modo===mode&&Number.isSafeInteger(t.run_id)&&Number.isSafeInteger(t.tentativa)&&t.arquivo==="cotas-pontuais-run-"+t.run_id+"-"+t.tentativa+".json"&&hash(t.sha256),"Ponteiro pontual inválido");
  const r=await read(t.arquivo,t.sha256);const idx=await read("indice.json"),name="run-"+t.run_id+"-"+t.tentativa+".json";
  require(idx.versao===1&&Array.isArray(idx.snapshots),"Índice central inválido");const entries=idx.snapshots.filter(e=>e.arquivo===name);require(entries.length===1&&entries[0].sha256===r.sha256_snapshot&&hash(r.sha256_snapshot),"Snapshot central divergente");
  const s=await read(name,r.sha256_snapshot);map=validate(t,r,s,p);
  if(!map.size){window.__V9352_QUOTE_AUDIT__=Object.freeze({estado:"sem_avancos",pontuais:0});return}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>mount(p),{once:true});else mount(p);
 }catch(e){window.__V9352_QUOTE_AUDIT__=Object.freeze({estado:"preservado",pontuais:0,motivo:String(e.message)});console.warn("[V935.2]",e.message)}
})();
})();
