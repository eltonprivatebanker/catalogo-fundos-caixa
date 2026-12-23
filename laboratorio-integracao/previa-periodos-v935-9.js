"use strict";
(()=>{
const $=id=>document.getElementById(id), P=["dia","mes","ano","12m"], N={dia:"No dia",mes:"No mês",ano:"No ano","12m":"12 meses"};
const REF="2026-12-18",EXPECTED="4d77d4b241ecad46d3b636f9e608ec2a9abddf1ec0de8e9186e2510566941d57";
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtDate=x=>x?x.split("-").reverse().join("/"):"—";
const nf=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const cf=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:6,maximumFractionDigits:8});
const pct=x=>x==null?"—":nf.format(Number(x))+"%";
const quote=x=>x==null?"—":cf.format(Number(x));
const tone=x=>x==null?"value-empty":Number(x)<0?"value-down":Number(x)>0?"value-up":"value-zero";
const displayName=f=>esc(f.nome);
const shortName=f=>esc(f.nome.replace(/^CAIXA\s+/i,"").replace(/\s+(?:-\s*)?RESP(?:ONSABILIDADE)?\s+LTDA\.?$/i,""));
let view,all,selected=["5397","5395"],page=0,active="catalogo",rankLimit=30;
let pageSize=12;
function options(element,list,selectedValue){
 const previous=selectedValue??element.value;element.replaceChildren();
 list.forEach(([value,label])=>{const op=document.createElement("option");op.value=value;op.textContent=label;element.append(op);});
 if(list.some(([v])=>v===previous))element.value=previous;
}
function dateClass(t){return t.estado==="simulado"?"sim":t.referencia&&t.referencia<REF?"stale":"";}
function metric(t){
 if(t.estado==="indisponivel")return '<span class="metric-value value-empty">—</span><span class="period-date">Indisponível</span>';
 return '<span class="metric-value '+tone(t.valor.retorno_pct)+'">'+pct(t.valor.retorno_pct)+'</span><span class="period-date '+dateClass(t)+'">'+fmtDate(t.referencia)+(t.estado==="simulado"?' · sim.':'')+'</span>';
}
function quoteCell(c){return c&&c.data?'<span class="quote-val">'+quote(c.valor)+'</span><span class="quote-date">'+fmtDate(c.data)+'</span>':'<span class="value-empty">—</span><span class="quote-date">Sem cota</span>';}
function fundButton(f,short=false){return '<button class="fund-name" data-detail="'+esc(f.siico)+'" title="'+displayName(f)+'">'+(short?shortName(f):displayName(f))+'</button>';}
function meta(f){return '<div class="meta">'+esc(f.categoria)+' · SIART '+esc(f.siico)+(f.estado==="simulacao_parcial"?' <span class="sim-marker">· Simulação parcial</span>':'')+'</div>';}
function addButton(f,mobile=false){
 const on=selected.includes(f.siico);
 return '<button class="row-add '+(on?'selected':'')+'" data-toggle="'+esc(f.siico)+'" aria-label="'+(on?'Remover ':'Adicionar ')+esc(f.nome)+' '+(on?'da':'ao')+' comparação" '+(!on&&selected.length===6?'disabled':'')+'>'+(on?(mobile?'✓':'✓ Selecionado'):(mobile?'+':'+ Comparar'))+'</button>';
}
function renderDates(){
 const p=$("catalog-period").value;
 const groups=view.groups(p);
 const refs=[...new Set(groups.map(g=>g.fim))].sort().reverse();
 options($("catalog-date"),[["","Todas as datas"],...refs.map(x=>[x,fmtDate(x)]),["indisponivel","Indisponíveis"]]);
}
function renderCatalog(){
 const list=view.catalog({search:$("catalog-search").value,category:$("catalog-category").value,periodo:$("catalog-period").value,reference:$("catalog-date").value||null}).filter(r=>!$("catalog-state").value||r.estado===$("catalog-state").value);
 list.sort((a,b)=>(b.estado==="simulacao_parcial")-(a.estado==="simulacao_parcial")||a.nome.localeCompare(b.nome,"pt-BR")||a.siico.localeCompare(b.siico));
 const pages=Math.max(1,Math.ceil(list.length/pageSize));page=Math.min(page,pages-1);
 const items=list.slice(page*pageSize,(page+1)*pageSize);
 $("catalog-results").textContent=list.length+" "+(list.length===1?"fundo encontrado":"fundos encontrados");
 $("page-info").textContent="Página "+(page+1)+" de "+pages;
 $("previous").disabled=page===0;$("next").disabled=page>=pages-1;
 if(!items.length){$("catalog-list").innerHTML='<div class="empty">Nenhum fundo corresponde aos filtros.</div>';return;}
 const body=items.map(f=>'<tr data-row="'+esc(f.siico)+'"><td class="fund-col">'+fundButton(f)+meta(f)+'</td><td>'+quoteCell(f.cota_publicada)+'</td><td>'+quoteCell(f.cota_cvm_observada)+'</td>'+P.map(p=>'<td data-period="'+p+'">'+metric(f.periodos[p])+'</td>').join("")+'<td>'+addButton(f)+'</td></tr>').join("");
 const cards=items.map(f=>'<article class="fund-card" data-card="'+esc(f.siico)+'"><div class="fund-card-header"><div>'+fundButton(f)+meta(f)+'</div>'+addButton(f,true)+'</div><div class="mobile-quotes"><div class="mobile-quote"><label>Cota publicada</label>'+quoteCell(f.cota_publicada)+'</div><div class="mobile-quote"><label>Cota CVM observada</label>'+quoteCell(f.cota_cvm_observada)+'</div></div><div class="mobile-metrics">'+P.map(p=>'<div class="mobile-metric" data-period="'+p+'"><label>'+N[p]+'</label>'+metric(f.periodos[p])+'</div>').join("")+'</div></article>').join("");
 $("catalog-list").innerHTML='<div class="table-shell catalog-desktop"><table class="catalog-table"><thead><tr><th>Fundo</th><th>Cota publicada</th><th>Cota CVM observada</th>'+P.map(p=>'<th>'+N[p]+'</th>').join("")+'<th>Comparar</th></tr></thead><tbody>'+body+'</tbody></table></div><div class="mobile-cards">'+cards+'</div>';
}
function renderPicker(){
 const q=$("compare-search").value.trim().toLocaleLowerCase("pt-BR");
 const available=all.filter(f=>!selected.includes(f.siico)&&(!q||[f.nome,f.siico,f.cnpj].join(" ").toLocaleLowerCase("pt-BR").includes(q))).sort((a,b)=>a.nome.localeCompare(b.nome,"pt-BR"));
 options($("compare-pick"),[["","Selecione um fundo"],...available.map(f=>[f.siico,f.nome+" · "+f.siico])]);
 $("compare-add").disabled=selected.length>=6||!$("compare-pick").value;
}
function renderCompare(){
 $("nav-count").textContent=selected.length;$("compare-count").innerHTML="<strong>"+selected.length+"</strong> de 6 fundos";
 renderPicker();$("compare-clear").disabled=!selected.length;
 if(selected.length<2){$("compare-notice").textContent="Selecione de 2 a 6 fundos."; $("compare-content").innerHTML='<div class="empty">Adicione '+(selected.length?"mais um fundo":"fundos")+' para comparar.</div>';return;}
 const funds=selected.map(x=>view.getFund(x));
 const comparisons=Object.fromEntries(P.map(p=>[p,view.compare(selected,p)]));
 const ok=P.filter(p=>comparisons[p].comparavel).length;
 $("compare-notice").textContent=ok+" de 4 períodos comparáveis. Intervalos incompatíveis não exibem valores lado a lado.";
 const header=funds.map(f=>'<th scope="col"><div class="compare-fund-head"><div>'+fundButton(f,true)+'<div class="meta">'+esc(f.categoria)+' · SIART '+esc(f.siico)+'</div></div><button class="remove-btn" data-remove="'+f.siico+'" aria-label="Remover '+displayName(f)+'">×</button></div></th>').join("");
 const quotesRows=[["Cota publicada","cota_publicada"],["Cota CVM","cota_cvm_observada"]].map(([label,key])=>'<tr><td class="period-label">'+label+'</td>'+funds.map(f=>'<td>'+quoteCell(f[key])+'</td>').join("")+'</tr>').join("");
 const rows=P.map(p=>{
  const c=comparisons[p];
  return '<tr data-comparison="'+p+'" data-compatible="'+c.comparavel+'"><td class="period-label">'+N[p]+'<span class="comparison-state '+(c.comparavel?'yes':'no')+'">'+(c.comparavel?'Comparável':'Não comparável')+'</span></td>'+funds.map(f=>{const t=f.periodos[p];return '<td>'+ (c.comparavel?metric(t):'<span class="incompatible">'+(t.referencia?fmtDate(t.referencia):"Indisponível")+'</span><span class="period-date">'+(t.referencia?'Intervalo não comparado':'Sem dados')+'</span>')+'</td>';}).join("")+'</tr>';
 }).join("");
 $("compare-content").innerHTML='<div class="table-shell compare-scroll"><table class="compare-table" style="--n:'+funds.length+'"><thead><tr><th>Indicador</th>'+header+'</tr></thead><tbody>'+quotesRows+rows+'</tbody></table></div>';
}
function renderRankGroups(){
 const p=$("rank-period").value;
 options($("rank-group"),view.groups(p).map(g=>[g.key,fmtDate(g.base)+" a "+fmtDate(g.fim)+" · "+g.total+" fundos"]),"");
 rankLimit=30;renderRank();
}
function renderRank(){
 const p=$("rank-period").value,k=$("rank-group").value;
 if(!k){$("rank-summary").textContent="Nenhum período comparável."; $("rank-content").innerHTML='<div class="empty">Sem dados.</div>';return;}
 const result=view.ranking(p,k,{category:$("rank-category").value}),g=result.grupo,rs=result.fundos;
 $("rank-count").innerHTML="<strong>"+rs.length+"</strong> fundos";
 $("rank-summary").innerHTML="<span>CDI do intervalo: <strong>"+pct(g.cdi_pct)+"</strong> · "+g.dias_cdi+" dias úteis</span><span>"+fmtDate(g.fim)+"</span>";
 if(!rs.length){$("rank-content").innerHTML='<div class="empty">Nenhum fundo nesta categoria e intervalo.</div>';return;}
 const items=rs.slice(0,rankLimit);
 const tr=items.map(r=>{const f=view.getFund(r.siico);return '<tr data-rank="'+esc(r.siico)+'"><td>'+r.posicao+'</td><td>'+fundButton(f)+meta(f)+'</td><td class="rank-metric"><span class="metric-value '+tone(r.retorno)+'">'+pct(r.retorno)+'</span></td><td class="rank-metric">'+pct(r.percentual_cdi)+'</td><td>'+fmtDate(r.referencia)+'</td><td>'+addButton(f)+'</td></tr>';}).join("");
 const cards=items.map(r=>{const f=view.getFund(r.siico);return '<article class="rank-card" data-rank-card="'+esc(r.siico)+'"><span class="rank-pos">'+r.posicao+'</span><div>'+fundButton(f)+meta(f)+'<div class="meta">'+fmtDate(r.referencia)+' · '+pct(r.percentual_cdi)+' CDI</div></div><div class="rank-right"><span class="metric-value '+tone(r.retorno)+'">'+pct(r.retorno)+'</span><div>'+addButton(f,true)+'</div></div></article>';}).join("");
 $("rank-content").innerHTML='<div class="table-shell rank-desktop"><table class="rank-table"><thead><tr><th>Posição</th><th>Fundo</th><th>Rentabilidade</th><th>% do CDI</th><th>Referência</th><th>Comparar</th></tr></thead><tbody>'+tr+'</tbody></table></div><div class="rank-cards">'+cards+'</div>'+(rs.length>rankLimit?'<div class="paging"><button id="rank-more">Ver mais fundos ('+(rs.length-rankLimit)+')</button></div>':'');
}
const reasons={ancora_pendente_no_intervalo:"Âncora histórica pendente no intervalo.",salto_historico_no_intervalo_sem_autorizacao:"Variação histórica em revisão.",documento_prioritario_pendente:"Documento prioritário pendente.",menos_de_duas_ancoras_exatas:"Âncoras de conferência insuficientes.",retorno_publicado_nao_reproduzido:"Rentabilidade anterior não reproduzida."};
function detail(id){
 const f=view.getFund(id);if(!f)return;
 $("detail-title").textContent=f.nome;
 $("detail-content").innerHTML=meta(f)+'<div class="detail-quotes"><div class="detail-quote"><label>Cota publicada</label>'+quoteCell(f.cota_publicada)+'</div><div class="detail-quote"><label>Cota observada CVM</label>'+quoteCell(f.cota_cvm_observada)+'</div></div>'+P.map(p=>{const t=f.periodos[p];return '<div class="detail-period"><div><strong>'+N[p]+'</strong><small>'+(t.referencia?fmtDate(t.valor.base)+" a "+fmtDate(t.referencia):"Sem rentabilidade disponível")+' · '+(t.estado==="simulado"?"Simulado":t.estado==="preservado"?"Preservado":"Indisponível")+'</small>'+t.motivos.map(x=>'<div class="detail-reason">'+esc(reasons[x]||x.replaceAll("_"," "))+'</div>').join("")+'</div><div class="detail-value">'+metric(t)+'</div></div>';}).join("");
 $("details").showModal();
}
function changeSelected(id){
 if(selected.includes(id))selected=selected.filter(x=>x!==id);
 else if(selected.length<6&&view.getFund(id))selected.push(id);
 else return;
 $("nav-count").textContent=selected.length;
 if(active==="comparador")renderCompare();else if(active==="rankings")renderRank();else renderCatalog();
}
function selectTab(id,scroll=true){
 active=id;
 document.querySelectorAll(".screen").forEach(x=>x.hidden=x.id!==id);
 document.querySelectorAll("[data-tab]").forEach(x=>x.setAttribute("aria-selected",String(x.dataset.tab===id)));
 if(id==="catalogo")renderCatalog();else if(id==="comparador")renderCompare();else renderRank();
 if(scroll)window.scrollTo({top:0,left:0,behavior:"instant"});
}
function wire(){
 document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.dataset.tab)selectTab(b.dataset.tab);
  if(b.dataset.detail)detail(b.dataset.detail);
  if(b.dataset.toggle)changeSelected(b.dataset.toggle);
  if(b.dataset.remove)changeSelected(b.dataset.remove);
  if(b.id==="rank-more"){rankLimit+=30;renderRank();}
 });
 $("theme").onclick=()=>{const dark=document.documentElement.dataset.theme==="dark";document.documentElement.dataset.theme=dark?"light":"dark";$("theme").textContent=dark?"☾":"☀";};
 $("detail-close").onclick=()=>$("details").close();
 $("catalog-search").oninput=()=>{page=0;renderCatalog();};
 ["catalog-category","catalog-state","catalog-date"].forEach(id=>$(id).onchange=()=>{page=0;renderCatalog();});
 $("catalog-period").onchange=()=>{page=0;renderDates();renderCatalog();};
 $("catalog-reset").onclick=()=>{$("catalog-search").value="";$("catalog-category").value="";$("catalog-state").value="";$("catalog-period").value="dia";$("catalog-date").value="";page=0;renderDates();renderCatalog();};
 $("previous").onclick=()=>{page--;renderCatalog();window.scrollTo({top:0,behavior:"instant"});};
 $("next").onclick=()=>{page++;renderCatalog();window.scrollTo({top:0,behavior:"instant"});};
 $("compare-search").oninput=renderPicker;
 $("compare-pick").onchange=()=>{$("compare-add").disabled=!$("compare-pick").value||selected.length>=6;};
 $("compare-add").onclick=()=>{if($("compare-pick").value)changeSelected($("compare-pick").value);};
 $("compare-clear").onclick=()=>{selected=[];renderCompare();};
 $("rank-period").onchange=renderRankGroups;
 $("rank-group").onchange=()=>{rankLimit=30;renderRank();};
 $("rank-category").onchange=()=>{rankLimit=30;renderRank();};
}
async function start(){
 try{
  if(!globalThis.crypto?.subtle||!globalThis.DecompressionStream)throw Error("Navegador não oferece verificação local de integridade.");
  const bytes=Uint8Array.from(atob($("data-compressed").textContent.trim()),x=>x.charCodeAt(0));
  const decoded=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",decoded)),x=>x.toString(16).padStart(2,"0")).join("");
  if(digest!==EXPECTED)throw Error("Assinatura de integridade divergente.");
  const payload=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(decoded));
  view=buildPeriodView(payload);all=view.catalog();
  if(all.length!==210||view.control().resumo.periodos_simulados!==49||view.control().resumo.fundos_simulados!==26)throw Error("Cobertura incompatível.");
  const cats=[...new Set(all.map(x=>x.categoria))].filter(Boolean).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  ["catalog-category","rank-category"].forEach(id=>options($(id),[["","Todas"],...cats.map(c=>[c,c])]));
  renderDates();renderRankGroups();wire();selectTab("catalogo",false);
  $("load-status").hidden=true;$("workspace").hidden=false;document.body.dataset.ready="true";
 }catch(e){$("load-status").textContent="Prévia indisponível. "+(e?.message||"Falha de integridade.");$("load-status").classList.add("error");$("load-status").setAttribute("role","alert");$("workspace").hidden=true;document.body.dataset.ready="false";}
}
start();
})();
