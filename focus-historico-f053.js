/* F05.3 — refinamentos compactos do painel histórico desktop; dados e cálculos preservados. */
(function(){
'use strict';
const ID='focusHistoryButtonF04', PID='focusHistoryPanelF04', root=document.documentElement;
const desktop=matchMedia('(min-width:821px)'),coarse=matchMedia('(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)');
const $=id=>document.getElementById(id), q=(k)=>document.querySelector('#'+PID+' [data-fh4="'+k+'"]');
const fmt=(v,n=2)=>v.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}),signed=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v)),pct=(n,d)=>fmt(n/d*100,1)+'%';
const S='http://www.w3.org/2000/svg', GOLD='#e8bb6a', BLUE='#82b8dc', RED='#d99096', GRID='#293342', MUTED='#a6b0c9';
let active=false,base=null,complete=null,indicator='IPCA',range='all',savedGrid=null,pending=false,resizeObserver=null,lastWidth=0;
const cache=new Map(),inflight=new Map();
const indicatorName=()=>indicator==='SELIC'?'Selic':'IPCA';
function desktopActive(){return desktop.matches&&!coarse.matches&&!root.hasAttribute('data-mobile-foundation-v932860')&&(typeof window.__desktopD06Active!=='function'||window.__desktopD06Active()===true);}
function installStyles(){if($('focusHistoryStyleF04'))return;const s=document.createElement('style');s.id='focusHistoryStyleF04';s.textContent="\n#sec-focus #focusHistoryButtonF04{white-space:nowrap;cursor:pointer}\n#sec-focus #focusHistoryButtonF04[aria-pressed=\"true\"]{background:#30271c!important;border-color:#a28249!important;color:#efc575!important}\n#focusHistoryPanelF04{box-sizing:border-box;min-width:0;width:100%;padding:4px 0 0;color:var(--text,#edf1fb);font-family:Inter,system-ui,sans-serif;display:grid;gap:8px}\n#focusHistoryPanelF04[hidden],#focusHistoryPanelF04 [hidden]{display:none!important}\n#focusHistoryPanelF04 *{box-sizing:border-box;min-width:0}\n#focusHistoryPanelF04 .fh4-toolbar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:9px 12px;border:1px solid var(--border2,rgba(255,255,255,.085));border-radius:12px;background:linear-gradient(100deg,#15151b,#111827)}\n#focusHistoryPanelF04 .fh4-heading{display:flex;align-items:center;flex-wrap:wrap;gap:6px 11px}\n#focusHistoryPanelF04 .fh4-heading strong{font:700 12px/1.3 Inter,system-ui,sans-serif;letter-spacing:.035em;text-transform:uppercase;color:var(--text,#edf1fb)}\n#focusHistoryPanelF04 .fh4-status{font-size:11px;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-actions{display:flex;align-items:center;flex-wrap:wrap;gap:5px}\n#focusHistoryPanelF04 button{appearance:none;font:550 12px/1.2 Inter,system-ui,sans-serif;padding:7px 10px;background:#151d2c;color:#b9cbe6;border:1px solid #30405b;border-radius:7px;cursor:pointer;white-space:nowrap}\n#focusHistoryPanelF04 button[aria-pressed=\"true\"]{background:#30271c;border-color:#a28249;color:#efc575}\n#focusHistoryPanelF04 button:focus-visible,#focusHistoryPanelF04 summary:focus-visible,#focusHistoryPanelF04 a:focus-visible{outline:2px solid #82b8dc;outline-offset:2px}\n#focusHistoryPanelF04 .fh4-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}\n#focusHistoryPanelF04 .fh4-card,#focusHistoryPanelF04 .fh4-chart,#focusHistoryPanelF04 .fh4-foot,#focusHistoryPanelF04 details{border:1px solid var(--border2,rgba(255,255,255,.085));border-radius:12px;background:#0c111d}\n#focusHistoryPanelF04 .fh4-card{padding:10px 12px;display:grid;gap:3px}\n#focusHistoryPanelF04 .fh4-label{text-transform:uppercase;font-size:11px;font-weight:650;letter-spacing:.035em;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-value{font-size:clamp(20px,2vw,27px);line-height:1.16;font-weight:750;font-variant-numeric:tabular-nums;color:var(--text,#edf1fb)}\n#focusHistoryPanelF04 .fh4-gold{color:var(--gold2,#e8bb6a)}\n#focusHistoryPanelF04 .fh4-negative{color:#d99096}\n#focusHistoryPanelF04 .fh4-positive{color:#82b8dc}\n#focusHistoryPanelF04 .fh4-caption{font-size:11px;line-height:1.35;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-charts{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:8px}\n#focusHistoryPanelF04 .fh4-chart{padding:10px 12px 8px;display:flex;flex-direction:column;gap:5px}\n#focusHistoryPanelF04 .fh4-charthead{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:6px}\n#focusHistoryPanelF04 .fh4-charthead strong{font-size:13px;font-weight:700;color:var(--text,#edf1fb)}\n#focusHistoryPanelF04 .fh4-legend{font-size:11px;color:var(--muted,#a6b0c9);display:flex;align-items:center;gap:10px;white-space:nowrap}\n#focusHistoryPanelF04 .fh4-swatch{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:4px;vertical-align:middle}\n#focusHistoryPanelF04 .fh4-svg{width:100%;height:clamp(180px,26vh,252px);display:block;overflow:hidden}\n#focusHistoryPanelF04 .fh4-svg [tabindex]:focus-visible{outline:none;stroke:#82b8dc;stroke-width:1.5}\n#focusHistoryPanelF04 .fh4-readout{min-height:23px;border-top:1px solid var(--border2,rgba(255,255,255,.085));padding-top:5px;font-size:11px;color:var(--muted,#a6b0c9);line-height:1.35}\n#focusHistoryPanelF04 .fh4-foot{padding:8px 12px;font-size:11px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px 12px;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-foot strong{color:var(--text,#edf1fb)}\n#focusHistoryPanelF04 .fh4-detail-grid{display:grid;grid-template-columns:1fr;gap:6px}\n#focusHistoryPanelF04 details{padding:0 12px}\n#focusHistoryPanelF04 summary{cursor:pointer;padding:9px 0;font-size:12px;font-weight:600;color:var(--text,#edf1fb)}\n#focusHistoryPanelF04 details p{font-size:12px;line-height:1.5;margin:5px 0 10px;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-tablewrap{overflow:auto;max-height:330px;margin:0 0 10px}\n#focusHistoryPanelF04 table{width:100%;border-collapse:collapse;font-size:12px;font-variant-numeric:tabular-nums}\n#focusHistoryPanelF04 th,#focusHistoryPanelF04 td{padding:7px 9px;border-bottom:1px solid var(--border2,rgba(255,255,255,.085));text-align:right;white-space:nowrap}\n#focusHistoryPanelF04 th{position:sticky;top:0;background:#101725;font-weight:600;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 th:first-child,#focusHistoryPanelF04 td:first-child{text-align:left}\n#focusHistoryPanelF04 a{color:#a5c8eb}\n#focusHistoryPanelF04 .fh4-loading{padding:12px;font-size:12px;color:var(--muted,#a6b0c9)}\n#focusHistoryPanelF04 .fh4-loading button{margin-left:8px}\n@media (max-width:1040px){#focusHistoryPanelF04 .fh4-card{padding:8px}#focusHistoryPanelF04 .fh4-label{font-size:10px}#focusHistoryPanelF04 .fh4-legend{gap:4px}}\n@media (max-width:820px),(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px){#focusHistoryButtonF04,#focusHistoryPanelF04{display:none!important}}\nhtml[data-mobile-foundation-v932860] #focusHistoryButtonF04,html[data-mobile-foundation-v932860] #focusHistoryPanelF04{display:none!important}\n\n#focusHistoryPanelF04 .fh53-toolbar{gap:8px 12px;padding:7px 12px;flex-wrap:wrap}\n#focusHistoryPanelF04 .fh53-toolbar>.fh4-heading{flex:0 0 auto;gap:6px 9px}\n#focusHistoryPanelF04 .fh53-period{display:flex;align-items:center;justify-content:flex-end;gap:7px 12px;flex:1 1 auto;flex-wrap:wrap}\n#focusHistoryPanelF04 .fh53-period>.fh4-status{white-space:nowrap}\n#focusHistoryPanelF04 .fh53-period>.fh4-actions{flex-wrap:nowrap}\n#focusHistoryPanelF04 .fh53-toolbar button{padding:6px 9px}\n#focusHistoryPanelF04 .fh53-toolbar button:disabled{opacity:.5;cursor:default}\n#focusHistoryPanelF04 .fh53-synthesis{align-items:baseline;gap:5px 14px;line-height:1.45}\n#focusHistoryPanelF04 .fh53-reading{flex:1 1 520px}\n#focusHistoryPanelF04 .fh53-pending{flex:0 1 auto}\n#focusHistoryPanelF04 .fh53-auditDate{font-weight:400}\n#focusHistoryPanelF04 details p strong{color:var(--text,#edf1fb)}\n@media(min-width:821px) and (max-width:1100px){#focusHistoryPanelF04 .fh53-toolbar{justify-content:space-between}#focusHistoryPanelF04 .fh53-period{justify-content:flex-start;flex:1 1 100%;order:3}}\n";document.head.appendChild(s);}
function hideScenario(){
 const g=$('focusGrid');if(!g)return;
 if(savedGrid&&savedGrid.el!==g)restoreScenario();
 if(!savedGrid)savedGrid={el:g,value:g.style.getPropertyValue('display'),priority:g.style.getPropertyPriority('display')};
 if(g.style.getPropertyValue('display')!=='none'||g.style.getPropertyPriority('display')!=='important')g.style.setProperty('display','none','important');
}
function restoreScenario(){if(!savedGrid)return;const {el,value,priority}=savedGrid;savedGrid=null;if(el.style.getPropertyValue('display')==='none'&&el.style.getPropertyPriority('display')==='important'){if(value)el.style.setProperty('display',value,priority);else el.style.removeProperty('display');}}
function node(svg,tag,attrs,text){const e=document.createElementNS(S,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));if(text!==undefined)e.textContent=text;svg.appendChild(e);return e;}
function line(svg,x1,y1,x2,y2,stroke=GRID,dash=''){return node(svg,'line',{x1,y1,x2,y2,stroke,'stroke-dasharray':dash});}
function label(svg,x,y,text,anchor='middle'){return node(svg,'text',{x,y,fill:MUTED,'font-size':10.5,'text-anchor':anchor},text);}
function detail(r){return r.year+' · Focus '+fmt(r.focus)+'% · '+indicatorName()+' '+fmt(r.actual)+'% · erro '+signed(r.error)+' p.p.';}
function interact(el,r){
 el.setAttribute('tabindex','0');el.setAttribute('role','button');el.setAttribute('aria-label',detail(r));el.style.cursor='pointer';node(el,'title',{},detail(r));
 const show=()=>{if(!active)return;q('lineRead').textContent=detail(r);q('barRead').textContent=r.year+' · '+signed(r.error)+' p.p. · '+(r.error<0?'Subestimou':r.error>0?'Superestimou':'Acerto exato');};
 for(const type of ['pointerenter','focus','click'])el.addEventListener(type,show);
 el.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();show();}});
}
function chartSize(svg){const rect=svg.getBoundingClientRect(),W=Math.max(240,Math.round(rect.width||480)),H=Math.max(170,Math.round(rect.height||224));svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();return {W,H};}
function drawLines(rows){
 const svg=q('lines'),{W,H}=chartSize(svg),L=37,R=W-12,T=12,B=H-24,hi=Math.max(6,Math.ceil(Math.max(...rows.flatMap(r=>[r.focus,r.actual]))/2)*2);
 const x=i=>L+(i+.5)*(R-L)/rows.length,y=v=>B-v/hi*(B-T);
 for(let v=0;v<=hi;v+=2){line(svg,L,y(v),R,y(v),GRID,'3 4');label(svg,L-7,y(v)+3.5,v+'%','end');}
 for(const [key,color,dash] of [['focus',GOLD,'5 4'],['actual',BLUE,'']]){
  node(svg,'polyline',{points:rows.map((r,i)=>x(i)+','+y(r[key])).join(' '),stroke:color,fill:'none','stroke-width':2,'stroke-linejoin':'round','stroke-dasharray':dash});
  rows.forEach((r,i)=>node(svg,'circle',{cx:x(i),cy:y(r[key]),r:2.7,fill:color}));
 }
 rows.forEach((r,i)=>{if(rows.length<=10||i%2===0||i===rows.length-1)label(svg,x(i),B+17,r.year);const hit=node(svg,'rect',{x:x(i)-(R-L)/rows.length/2,y:T,width:(R-L)/rows.length,height:B-T,fill:'transparent',stroke:'transparent'});interact(hit,r);});
}
function drawBars(rows){
 const svg=q('bars'),{W,H}=chartSize(svg),L=30,R=W-10,T=12,B=H-24,lo=Math.min(-2,Math.floor(Math.min(...rows.map(r=>r.error)))),hi=Math.max(2,Math.ceil(Math.max(...rows.map(r=>r.error))));
 const x=i=>L+(i+.5)*(R-L)/rows.length,y=v=>T+(hi-v)/(hi-lo)*(B-T),w=Math.min(25,(R-L)/rows.length*.65);
 for(let v=lo;v<=hi;v++){if(v!==0&&v%2!==0)continue;line(svg,L,y(v),R,y(v),v===0?'#657487':GRID,v===0?'':'3 4');label(svg,L-6,y(v)+3.5,v>0?'+'+v:String(v),'end');}
 rows.forEach((r,i)=>{const b=node(svg,'rect',{x:x(i)-w/2,y:Math.min(y(0),y(r.error)),width:w,height:Math.max(r.error===0?3:1,Math.abs(y(r.error)-y(0))),rx:2,fill:r.error===0?GOLD:r.error<0?RED:BLUE});interact(b,r);if(rows.length<=10||i%2===0||i===rows.length-1)label(svg,x(i),B+17,String(r.year).slice(2));});
}
function selectedRows(){return range==='all'?complete:complete.slice(-Number(range));}
function chartRender(){if(!active||!complete||!q('lines')||q('content').hidden)return;const rows=selectedRows();drawLines(rows);drawBars(rows);}
function historyReading(rows){
 const n=rows.length,errors=rows.map(r=>r.error),avg=errors.reduce((s,e)=>s+e,0)/n,under=errors.filter(e=>e<0).length,over=errors.filter(e=>e>0).length,within=errors.filter(e=>Math.abs(e)<=1).length;
 const direction=Math.abs(avg)<0.1&&under>0&&over>0?'O viés próximo de zero pode esconder erros em sentidos opostos.':Math.abs(avg)<0.005?'O viés médio foi zero.':avg<0?'Em média, o Focus subestimou o resultado.':'Em média, o Focus superestimou o resultado.';
 return direction+' Em '+within+' de '+n+' anos ('+pct(within,n)+'), o erro foi de até 1 p.p.';
}
function render(){
 if(!active||!complete||!q('content'))return;
 const rows=selectedRows(),n=rows.length,avg=rows.reduce((s,r)=>s+r.error,0)/n,under=rows.filter(r=>r.error<0).length,over=rows.filter(r=>r.error>0).length,within=rows.filter(r=>Math.abs(r.error)<=1).length;
 const name=indicatorName(),selic=indicator==='SELIC',exact=n-under-over;
 q('period').textContent=rows[0].year+'–'+rows[n-1].year+' · '+n+' anos encerrados';
 q('lineTitle').textContent=selic?'Projeção × meta Selic realizada':'Projeção × IPCA realizado';
 q('lineCaption').textContent=selic?'Mediana de dezembro do ano anterior · meta de fim de ano · % a.a.':'Mediana de dezembro do ano anterior · %';
 q('lines').setAttribute('aria-label',selic?'Projeção e meta Selic realizada por ano':'Projeção e IPCA realizado por ano');
 q('actualTh').textContent=selic?'Selic (% a.a.)':'IPCA (%)';
 q('exactWrap').hidden=!selic;q('exact').textContent=exact+' '+(exact===1?'acerto exato':'acertos exatos')+' ('+pct(exact,n)+')';
 q('exactLegend').hidden=!selic;
 q('pendingNote').textContent='projeção inicial '+fmt(base.at(-1).focus)+'% · resultado anual pendente, fora das métricas.';
 q('ipcaMethod').hidden=selic;q('selicMethod').hidden=!selic;
 q('mae').textContent=fmt(rows.reduce((s,r)=>s+Math.abs(r.error),0)/n)+' p.p.';
 q('bias').textContent=signed(avg)+' p.p.';q('bias').className='fh4-value';
 q('under').textContent=pct(under,n);q('over').textContent=pct(over,n);q('underN').textContent=under+' de '+n+' anos';q('overN').textContent=over+' de '+n+' anos';
 q('reading').textContent=historyReading(rows);q('tableCount').textContent=' · '+n+' anos + 2026 em curso';
 const tbody=q('history');tbody.replaceChildren();
 for(const r of [base.at(-1),...rows.slice().reverse()]){
  const tr=document.createElement('tr');
  for(const [i,value] of [r.year,r.date.split('-').reverse().join('/'),fmt(r.focus),r.actual===null?'Em curso':fmt(r.actual),r.error===null?'—':signed(r.error)].entries()){
   const td=document.createElement('td');td.textContent=String(value);if(i===4&&r.error!==null)td.className=r.error<0?'fh4-negative':r.error>0?'fh4-positive':'';tr.appendChild(td);
  }
  const td=document.createElement('td'),a=document.createElement('a');a.href='https://www.bcb.gov.br/content/focus/focus/R'+r.date.replaceAll('-','')+'.pdf#page='+r.page;a.target='_blank';a.rel='noopener';a.textContent='Boletim BCB';td.appendChild(a);tr.appendChild(td);tbody.appendChild(tr);
 }
 q('lineRead').textContent='Passe o mouse sobre um ano para conferir os valores.';
 q('barRead').textContent=selic?'Negativo: mercado subestimou a meta Selic.':'Negativo: mercado subestimou a inflação.';
 const p=$(PID);p.querySelectorAll('[data-fh4-range]').forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed',String(b.dataset.fh4Range===range));});
 q('loading').hidden=true;q('content').hidden=false;chartRender();
}
function validateCandidate(candidate){
 candidate.sort((a,b)=>a.year-b.year);
 if(candidate.length!==18||candidate.some((r,i)=>r.year!==2009+i||!Number.isFinite(r.focus)||!(r.actual===null||Number.isFinite(r.actual))||(r.year===2026)!==(r.actual===null))||candidate.filter(r=>r.actual!==null).length!==17)throw Error('Cobertura incompleta');
 return candidate;
}
async function loadData(key){
 if(cache.has(key))return cache.get(key);
 if(inflight.has(key))return inflight.get(key);
 const task=(async()=>{
 let data;
 if(key==='IPCA'){
  const urls=['focus_historico_preliminar.json','conciliacao_2026-12-17.json'].map(p=>new URL('laboratorio-focus/'+p,document.baseURI));
  const responses=await Promise.all(urls.map(p=>fetch(p)));
  if(responses.some(r=>!r.ok))throw Error('Base indisponível');
  const [doc,check]=await Promise.all(responses.map(r=>r.json()));
  const verified=new Map(check.registros.map(r=>[r.ano,r]));
  const candidate=doc.registros.map(r=>{
   const v=verified.get(r.ano);
   if(!v||v.status_focus!=='coincide'||v.data_boletim!==r.data_referencia_focus||v.mediana_documental!==r.mediana_focus||v.mediana_api_mesma_data_arredondada!==r.mediana_focus||v.ipca_documental!==r.ipca_realizado||(r.ipca_realizado===null?v.status_ipca!=='realizado_pendente':v.status_ipca!=='coincide'||v.ipca_sgs_dezembro!==r.ipca_realizado))throw Error('Conferência divergente');
   if(!Number.isInteger(r.ano)||!/^\d{4}-\d{2}-\d{2}$/.test(r.data_referencia_focus)||!Number.isFinite(r.mediana_focus)||(r.ipca_realizado!==null&&!Number.isFinite(r.ipca_realizado))||![1,2].includes(r.pagina_focus))throw Error('Formato inválido');
   return {year:r.ano,date:r.data_referencia_focus,focus:r.mediana_focus,actual:r.ipca_realizado,page:r.pagina_focus,error:r.ipca_realizado===null?null:Math.round((r.mediana_focus-r.ipca_realizado)*100)/100};
  }).sort((a,b)=>a.year-b.year);
  if(candidate.length!==18||verified.size!==18||new Set(candidate.map(r=>r.year)).size!==18||candidate.at(-1).actual!==null||candidate.filter(r=>r.actual!==null).length!==17)throw Error('Cobertura incompleta');

 data=validateCandidate(candidate);
 }else if(key==='SELIC'){
 const response=await fetch(new URL('laboratorio-focus/selic_historico_f05_1.json',document.baseURI));
 if(!response.ok)throw Error('Base Selic indisponível');
 const doc=await response.json(),m=doc.meta;
 if(!m||m.indicador!=='SELIC'||m.status!=='conferencia_documental_concluida'||m.total_projecoes_conferidas!==18||m.total_realizados_conferidos!==17||m.divergencias!==0||!Array.isArray(doc.registros))throw Error('Metadados de conferência inválidos');
 data=validateCandidate(doc.registros.map(r=>{
  if(!Number.isInteger(r.ano)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.data_referencia_focus)||Number(r.data_referencia_focus.slice(0,4))!==r.ano-1||!r.data_referencia_focus.startsWith(String(r.ano-1)+'-12-')||![1,2].includes(r.pagina_focus)||r.fonte_focus!=='https://www.bcb.gov.br/content/focus/focus/R'+r.data_referencia_focus.replaceAll('-','')+'.pdf'||r.status_focus!=='coincide'||r.mediana_focus!==r.mediana_guardiao)throw Error('Projeção Selic divergente');
  if(r.ano===2026){if(r.meta_selic_realizada!==null||r.meta_selic_guardiao!==null||r.status_realizado!=='realizado_pendente'||r.erro_pp!==null)throw Error('Ano corrente inválido');}
  else if(r.status_realizado!=='coincide'||r.meta_selic_realizada!==r.meta_selic_guardiao||r.data_realizado!==r.ano+'-12-31'||r.vigencia_inicio>r.data_realizado||r.vigencia_fim<r.data_realizado||Math.round((r.mediana_focus-r.meta_selic_realizada)*100)/100!==r.erro_pp)throw Error('Realizado Selic divergente');
  return {year:r.ano,date:r.data_referencia_focus,focus:r.mediana_focus,actual:r.meta_selic_realizada,page:r.pagina_focus,error:r.erro_pp};
 }));
 }else throw Error('Indicador inválido');
 cache.set(key,data);return data;
 })();
 inflight.set(key,task);
 try{return await task;}finally{inflight.delete(key);}
}
function buildPanel(){
 const body=$('sec-focus-body');if(!body)return null;let p=$(PID);if(p)return p;
 p=document.createElement('section');p.id=PID;p.hidden=true;p.setAttribute('aria-label','Precisão histórica do Boletim Focus');
 p.innerHTML="<div class=\"fh4-toolbar fh53-toolbar\"><div class=\"fh4-heading\"><strong>Precisão histórica</strong><div class=\"fh4-actions\" role=\"group\" aria-label=\"Indicador da análise histórica\"><button type=\"button\" data-fh4-indicator=\"IPCA\" aria-pressed=\"true\">IPCA</button><button type=\"button\" data-fh4-indicator=\"SELIC\" aria-pressed=\"false\">Selic</button></div></div><div class=\"fh53-period\"><span class=\"fh4-status\" data-fh4=\"period\">Carregando histórico…</span><div class=\"fh4-actions\" role=\"group\" aria-label=\"Período da análise histórica\"><button type=\"button\" data-fh4-range=\"all\" aria-pressed=\"true\" disabled>Histórico completo</button><button type=\"button\" data-fh4-range=\"10\" aria-pressed=\"false\" disabled>10 anos</button><button type=\"button\" data-fh4-range=\"5\" aria-pressed=\"false\" disabled>5 anos</button></div></div><button type=\"button\" data-fh4-back>‹ Cenário atual</button></div>\n<div class=\"fh4-loading\" data-fh4=\"loading\" role=\"status\"><span data-fh4=\"loadingText\">Carregando base histórica conferida…</span><button type=\"button\" data-fh4=\"retry\" data-fh4-retry hidden>Tentar novamente</button></div>\n<div data-fh4=\"content\" hidden style=\"display:grid;gap:8px\">\n<div class=\"fh4-kpis\" aria-label=\"Indicadores de precisão\"><div class=\"fh4-card\"><span class=\"fh4-label\">Erro médio absoluto</span><strong class=\"fh4-value fh4-gold\" data-fh4=\"mae\"></strong><span class=\"fh4-caption\">Distância média até o realizado</span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Viés médio</span><strong class=\"fh4-value\" data-fh4=\"bias\"></strong><span class=\"fh4-caption\">Projeção menos realizado</span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Subestimou</span><strong class=\"fh4-value\" data-fh4=\"under\"></strong><span class=\"fh4-caption\" data-fh4=\"underN\"></span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Superestimou</span><strong class=\"fh4-value\" data-fh4=\"over\"></strong><span class=\"fh4-caption\" data-fh4=\"overN\"></span></div></div>\n<div class=\"fh4-charts\"><article class=\"fh4-chart\"><div class=\"fh4-charthead\"><div><strong data-fh4=\"lineTitle\">Projeção × IPCA realizado</strong><div class=\"fh4-caption\" data-fh4=\"lineCaption\">Mediana de dezembro do ano anterior · %</div></div><div class=\"fh4-legend\"><span><i class=\"fh4-swatch\" style=\"background:#e8bb6a\"></i>Focus</span><span><i class=\"fh4-swatch\" style=\"background:#82b8dc\"></i>Realizado</span></div></div><svg class=\"fh4-svg\" data-fh4=\"lines\" role=\"img\" aria-label=\"Projeção e IPCA realizado por ano\"></svg><div class=\"fh4-readout\" data-fh4=\"lineRead\" aria-live=\"polite\"></div></article><article class=\"fh4-chart\"><div class=\"fh4-charthead\"><div><strong>Desvio das projeções</strong><div class=\"fh4-caption\">Focus − realizado · p.p.</div></div><div class=\"fh4-legend\"><span><i class=\"fh4-swatch\" style=\"background:#d99096\"></i>Abaixo</span><span><i class=\"fh4-swatch\" style=\"background:#82b8dc\"></i>Acima</span><span data-fh4=\"exactLegend\" hidden><i class=\"fh4-swatch\" style=\"background:#e8bb6a\"></i>Exato</span></div></div><svg class=\"fh4-svg\" data-fh4=\"bars\" role=\"img\" aria-label=\"Desvios das projeções em pontos percentuais\"></svg><div class=\"fh4-readout\" data-fh4=\"barRead\" aria-live=\"polite\"></div></article></div>\n<div class=\"fh4-foot fh53-synthesis\"><div class=\"fh53-reading\" aria-live=\"polite\"><strong>Síntese:</strong> <span data-fh4=\"reading\"></span> <span data-fh4=\"exactWrap\" hidden><strong data-fh4=\"exact\"></strong>.</span></div><span class=\"fh53-pending\"><strong>2026 em curso:</strong> <span data-fh4=\"pendingNote\"></span></span></div>\n<div class=\"fh4-detail-grid\"><details><summary>Tabela histórica e boletins originais<span class=\"fh4-status\" data-fh4=\"tableCount\"></span></summary><div class=\"fh4-tablewrap\"><table><thead><tr><th>Ano</th><th>Data-base Focus</th><th>Focus (%)</th><th data-fh4=\"actualTh\">IPCA (%)</th><th>Erro (p.p.)</th><th>Fonte</th></tr></thead><tbody data-fh4=\"history\"></tbody></table></div></details><details><summary>Fontes e metodologia<span class=\"fh4-status fh53-auditDate\"> · Base conferida em 17/12/2026</span></summary><div data-fh4=\"ipcaMethod\"><p><strong>Como calculamos:</strong> comparamos a expectativa do Focus no boletim de fim de dezembro do ano anterior com o IPCA anual oficial. O erro é a diferença entre projeção e realizado; o erro médio absoluto ignora o sinal, enquanto o viés médio o preserva. Anos em curso não entram nas métricas.</p><p><strong>Conferência:</strong> 18 projeções coincidem com a API Olinda na data do boletim (duas casas decimais); 17 resultados coincidem com o SGS 13522 de dezembro. A última observação diária pode ter data diferente do boletim. Base em homologação, sem atualização automática.</p><p><a href=\"https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9256-indice-nacional-de-precos-ao-consumidor-amplo.html?t=series-historicas\" target=\"_blank\" rel=\"noopener\">IPCA oficial · IBGE</a> · <a href=\"https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais\" target=\"_blank\" rel=\"noopener\">Expectativas · BCB</a></p></div><div data-fh4=\"selicMethod\" hidden><p><strong>Como calculamos:</strong> comparamos a mediana agregada da meta Selic prevista (coluna Hoje do boletim de fim de dezembro do ano anterior) com a meta vigente em 31 de dezembro, em % a.a. O erro é projeção menos realizado; o erro médio absoluto ignora o sinal e o viés médio o preserva. Anos em curso não entram nas métricas.</p><p><strong>Conferência:</strong> 18 projeções do Guardião Macro coincidem com os boletins oficiais e 17 metas anuais do SGS 432 do Guardião coincidem com o histórico do Copom. Nenhuma divergência; sem nova consulta independente às APIs nesta etapa. Base em homologação, sem atualização automática.</p><p><a href=\"https://www.bcb.gov.br/controleinflacao/historicotaxasjuros\" target=\"_blank\" rel=\"noopener\">Histórico oficial · Copom</a> · <a href=\"https://dadosabertos.bcb.gov.br/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom\" target=\"_blank\" rel=\"noopener\">SGS 432 · BCB</a></p></div></details></div></div>";
 p.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');if(!btn)return;ev.stopPropagation();
  if(btn.hasAttribute('data-fh4-back'))closeHistory(true);
  else if(btn.hasAttribute('data-fh4-retry'))openHistory();
  else if(btn.hasAttribute('data-fh4-indicator')&&indicator!==btn.dataset.fh4Indicator){indicator=btn.dataset.fh4Indicator;openHistory();}
  else if(btn.hasAttribute('data-fh4-range')&&complete){range=btn.dataset.fh4Range;render();}
 });
 body.appendChild(p);
 if(window.ResizeObserver){resizeObserver=new ResizeObserver(()=>{if(!active||!base)return;const w=Math.round(p.getBoundingClientRect().width);if(w>0&&w!==lastWidth){lastWidth=w;requestAnimationFrame(chartRender);}});resizeObserver.observe(p);}
 return p;
}
async function openHistory(){
 if(!desktopActive())return;const p=buildPanel();if(!p)return;
 const key=indicator;active=true;hideScenario();p.hidden=false;
 const b=$(ID);if(b){b.setAttribute('aria-pressed','true');b.setAttribute('aria-expanded','true');}
 p.querySelectorAll('[data-fh4-indicator]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.fh4Indicator===key)));
 if(cache.has(key)){base=cache.get(key);complete=base.filter(r=>r.actual!==null);render();return;}
 base=null;complete=null;q('content').hidden=true;q('period').textContent='Carregando histórico…';p.querySelectorAll('[data-fh4-range]').forEach(b=>{b.disabled=true;b.setAttribute('aria-pressed',String(b.dataset.fh4Range===range));});
 q('loading').hidden=false;q('loadingText').textContent='Carregando base histórica de '+indicatorName()+'…';q('retry').hidden=true;
 try{const result=await loadData(key);if(active&&indicator===key&&desktopActive()&&$(PID)){base=result;complete=base.filter(r=>r.actual!==null);render();}}
 catch(e){if(active&&indicator===key&&$(PID)){q('period').textContent='Base indisponível';q('loadingText').textContent='Não foi possível carregar a base conferida de '+indicatorName()+'.';q('retry').hidden=false;}console.error('[Focus F05.3]',e);}
}
function closeHistory(focus=false){
 active=false;restoreScenario();
 const p=$(PID);if(p)p.hidden=true;const b=$(ID);if(b){b.setAttribute('aria-pressed','false');b.setAttribute('aria-expanded','false');if(focus)b.focus();}
}
function sync(){
 pending=false;const b=$(ID);
 if(!desktopActive()){
  closeHistory();b?.remove();const p=$(PID);if(p){resizeObserver?.disconnect();resizeObserver=null;p.remove();}return;
 }
 const header=document.querySelector('#sec-focus .focus-header-actions-v932813');if(!header)return;
 installStyles();
 if(!b||b.parentElement!==header){b?.remove();const el=document.createElement('button');el.type='button';el.className='focus-help-v932813';el.id=ID;el.textContent='Precisão histórica';el.title='Alternar entre o cenário atual e a precisão histórica';el.setAttribute('aria-pressed',String(active));el.setAttribute('aria-expanded',String(active));el.setAttribute('aria-controls',PID);el.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();if(active)closeHistory();else openHistory();});header.appendChild(el);}
 if(active)hideScenario();
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(sync);}}
function init(){
 sync();
 const sec=$('sec-focus');if(sec&&window.MutationObserver)new MutationObserver(schedule).observe(sec,{subtree:true,childList:true});
 if(window.MutationObserver)new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-d06-desktop','data-mobile-foundation-v932860']});
 for(const mq of [desktop,coarse]){if(mq.addEventListener)mq.addEventListener('change',schedule);else mq.addListener(schedule);}
 window.addEventListener('hashchange',()=>{if(location.hash!=='#focus')closeHistory();schedule();});
 window.addEventListener('pageshow',schedule);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
