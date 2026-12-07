/* V903: aplicação mínima e estratégia no universo nativo, sem alterar o robô. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
let limit=null, order='', selected=new Set(), running=false, scheduled=false;
function amount(v){
 if(v==null||String(v).trim()==='')return null;
 let s=String(v).trim().replace(/^R\$\s*/,'').replace(/\s/g,'');
 if(/^\d{1,3}(?:\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 if(s.includes(',')){if(!/^\d+(?:\.\d{3})*,\d{1,2}$/.test(s))return null;s=s.replace(/\./g,'').replace(',','.');}
 if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)&&n>=0?n:null;
}
const min=r=>amount(r?.['Aplicacao Minima (R$)'] ?? r?.__fundosMeta?.vr_aplicacao_inicial);
const strategy=r=>String(r?.['Estratégia']||r?.['Estrategia']||'').trim();
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function rows(){return typeof allRows!=='undefined'&&Array.isArray(allRows)?allRows:[]}
function options(){
 const root=$('strategyOptionsV901');if(!root)return;
 const q=norm($('strategySearchV901').value);
 const values=[...new Set(rows().map(strategy).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')).filter(x=>norm(x).includes(q));
 root.replaceChildren();
 if(!values.length)root.textContent='Nenhuma estratégia encontrada';
 values.forEach(v=>{const l=document.createElement('label'), c=document.createElement('input'), s=document.createElement('span');c.type='checkbox';c.checked=selected.has(v);s.textContent=v;c.addEventListener('change',()=>{c.checked?selected.add(v):selected.delete(v);refresh()});l.append(c,s);root.append(l)});
}
function close(){ $('strategyMenuV901').hidden=true;$('strategyToggleV901').setAttribute('aria-expanded','false') }
function build(){
 const host=$('fundFilterShell');if(!host||$('applicationFilterV902'))return;
 const target=host.querySelector('.fund-secondary-controls-v217');if(!target)return;
 const st=document.createElement('div');st.id='strategyFilterV901';
 st.innerHTML='<span class="strategy-label">Estratégia</span><div class="strategy-picker"><button type="button" id="strategyToggleV901" aria-expanded="false" aria-controls="strategyMenuV901"><span id="strategyLabelV901">Todas as estratégias</span><span aria-hidden="true">⌄</span></button><div id="strategyMenuV901" hidden><input id="strategySearchV901" type="search" placeholder="Buscar estratégia..." aria-label="Buscar estratégias"><div id="strategyOptionsV901"></div></div></div><div class="strategy-tools"><button type="button" id="strategyClearV901">Limpar</button><span id="strategyCountV901" role="status"></span></div>';
 target.after(st);
 const block=document.createElement('div');block.id='applicationFilterV902';
 block.innerHTML='<label for="applicationLimitV902">Valor disponível para investir</label><div class="application-controls-v902"><div class="application-input-v902"><span>R$</span><input id="applicationLimitV902" inputmode="decimal" type="text" placeholder="Sem limite" autocomplete="off" aria-describedby="applicationHelpV902"></div><button type="button" id="applicationClearV902">Limpar</button><label for="applicationOrderV902">Ordenação</label><select id="applicationOrderV902"><option value="">Padrão do catálogo</option><option value="asc">Menor aplicação inicial</option><option value="desc">Maior aplicação inicial</option></select></div><small id="applicationHelpV902">Exibe fundos com aplicação inicial até o valor informado. Valores não informados ficam de fora quando há limite.</small><span id="applicationStatusV902" role="status" aria-live="polite"></span>';
 st.after(block);
 const clear=document.createElement('button');clear.type='button';clear.id='clearAllV903';clear.textContent='Limpar filtros';block.append(clear);clear.addEventListener('click',()=>{const native=$('clearFiltersTop');if(native)native.click();else $('mobileCategoryClearV74')?.click()});
 $('strategyToggleV901').addEventListener('click',()=>{const m=$('strategyMenuV901');m.hidden=!m.hidden;$('strategyToggleV901').setAttribute('aria-expanded',String(!m.hidden));if(!m.hidden){options();$('strategySearchV901').focus()}});
 $('strategySearchV901').addEventListener('input',options);
 $('strategyClearV901').addEventListener('click',()=>{selected.clear();options();refresh()});
 document.addEventListener('pointerdown',e=>{if(!st.contains(e.target))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 const input=$('applicationLimitV902');
 input.addEventListener('input',()=>{const val=input.value.trim();const n=amount(val);input.setAttribute('aria-invalid',String(!!val&&n===null));if(val&&n===null){$('applicationStatusV902').textContent='Informe um valor válido, por exemplo 10.000,00.';return}limit=n;refresh()});
 input.addEventListener('blur',()=>{if(input.getAttribute('aria-invalid')!=='true'&&limit!==null)input.value=money.format(limit).replace(/^R\$\s*/,'')});
 $('applicationClearV902').addEventListener('click',()=>{limit=null;input.value='';input.setAttribute('aria-invalid','false');refresh()});
 $('applicationOrderV902').addEventListener('change',e=>{order=e.target.value;refresh()});
 document.addEventListener('click',e=>{if(e.target.closest('#clearFiltersTop,#mobileCategoryClearV74')){limit=null;order='';selected.clear();input.value='';input.setAttribute('aria-invalid','false');$('applicationOrderV902').value='';options();setTimeout(refresh,0)}else if(e.target.closest('#tableHead th:not(.application-column-v903),[data-cdi-sort],#mobileSortToolbar button,#mobileSortToolbar select')){if(order){order='';$('applicationOrderV902').value='';setTimeout(refresh,0)}}},true);
}
function summary(){
 if(!$('strategyLabelV901'))return;
 $('strategyLabelV901').textContent=selected.size===0?'Todas as estratégias':selected.size===1?[...selected][0]:selected.size+' estratégias selecionadas';
 $('strategyCountV901').textContent=rows().length+' fundos no cadastro';
 if($('applicationLimitV902').getAttribute('aria-invalid')==='true')return;
 $('applicationStatusV902').textContent=limit===null?'':(typeof filtered!=='undefined'?filtered.length:0)+' fundo(s) compatíveis com os filtros';
}
function decorate(){
 if(typeof filtered==='undefined')return;
 const head=$('tableHead')?.querySelector('tr');
 const fundHead=head&&[...head.cells].find(c=>/^Fundo\b/i.test(c.textContent.trim()));
 const desktop=matchMedia('(min-width: 821px)').matches;
 const body=$('tableBody');
 if(head&&fundHead&&desktop){
 let th=head.querySelector('.application-column-v903');
 if(!th){th=document.createElement('th');th.className='application-column-v903';th.scope='col';const b=document.createElement('button');b.type='button';b.textContent='Aplicação inicial ↕';b.title='Ordenar por aplicação inicial';b.addEventListener('click',()=>{order=order==='asc'?'desc':'asc';$('applicationOrderV902').value=order;refresh()});th.append(b);fundHead.after(th)}
 th.setAttribute('aria-sort',order==='asc'?'ascending':order==='desc'?'descending':'none');
 }else head?.querySelector('.application-column-v903')?.remove();
 body?.querySelectorAll('tr').forEach(tr=>{
 const r=tr.hasAttribute('data-idx')?filtered[Number(tr.dataset.idx)]:null;
 const fund=tr.querySelector('td.col-fundo');
 if(r&&fund){
 let cell=tr.querySelector('td.application-column-v903');
 const n=min(r),label=n===null?'Não informada':money.format(n);
 if(desktop&&fundHead){if(!cell){cell=document.createElement('td');cell.className='application-column-v903';fund.after(cell)}if(cell.textContent!==label)cell.textContent=label;fund.querySelector('.application-min-v902')?.remove()}
 else{cell?.remove();const meta=fund.querySelector('.fundo-cell-meta');if(meta&&!meta.querySelector('.application-min-v902')){const el=document.createElement('span');el.className='application-min-v902';el.textContent='Aplicação inicial: '+label;meta.append(el)}}
 }else if(tr.cells.length===1&&head){const c=tr.cells[0];if(c.colSpan!==head.cells.length)c.colSpan=head.cells.length}
 });
 document.querySelectorAll('#mobileFundCards article[data-idx],#mobileFundCards article[data-card-idx]').forEach(node=>{
 const r=filtered[Number(node.dataset.idx??node.dataset.cardIdx)];if(!r)return;
 const host=node.querySelector('.fund-card-mobile-name,.fund-list-name-v45');if(!host)return;
 const parent=host.parentElement;if(parent.querySelector('.application-min-v902'))return;
 const el=document.createElement('span');el.className='application-min-v902';const n=min(r);el.textContent='Aplicação inicial: '+(n===null?'Não informada':money.format(n));parent.append(el);
 });
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;decorate();summary()})}
function refresh(){if(typeof applyFilter==='function')applyFilter();schedule()}
function start(){
 build();
 if(typeof applyFilter!=='function'||!$('applicationFilterV902'))return;
 const original=applyFilter;
 const wrapped=function(){
 if(running)return original.apply(this,arguments);
 running=true;
 try{
 const result=original.apply(this,arguments);
 if(Array.isArray(filtered)&&(limit!==null||selected.size||order)){
 filtered=filtered.filter(r=>(limit===null||(min(r)!==null&&min(r)<=limit))&&(!selected.size||selected.has(strategy(r))));
 if(order)filtered.sort((a,b)=>{const x=min(a),y=min(b);return x===null?(y===null?0:1):y===null?-1:order==='asc'?x-y:y-x});
 currentPage=1;expandedRows.clear();if(typeof fundDetailFocusIdxV700!=='undefined')fundDetailFocusIdxV700=null;
 render();if(typeof renderMobileFundCards==='function')renderMobileFundCards();
 }
 schedule();return result;
 }finally{running=false}
 };
 applyFilter=wrapped;window.applyFilter=wrapped;
 window.addEventListener('resize',schedule,{passive:true});
 ['tableHead','tableBody','mobileFundCards'].forEach(id=>{const el=$(id);if(el)new MutationObserver(schedule).observe(el,{childList:true,subtree:true})});
 refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
