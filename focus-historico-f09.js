/* F09 — filtros compactos, comparação de horizontes e exportação histórica desktop. */
(function(){
'use strict';
const ID='focusHistoryButtonF04', PID='focusHistoryPanelF04', root=document.documentElement;
const desktop=matchMedia('(min-width:821px)'),coarse=matchMedia('(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)');
const $=id=>document.getElementById(id), q=(k)=>document.querySelector('#'+PID+' [data-fh4="'+k+'"]');
const fmt=(v,n=2)=>v.toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}),signed=v=>(v>0?'+':v<0?'−':'')+fmt(Math.abs(v)),pct=(n,d)=>fmt(n/d*100,1)+'%';
const S='http://www.w3.org/2000/svg', GOLD='#e8bb6a', BLUE='#82b8dc', RED='#d99096', GRID='#293342', MUTED='#a6b0c9';
let active=false,base=null,complete=null,indicator='IPCA',range='all',savedGrid=null,pending=false,resizeObserver=null,lastWidth=0;
const cache=new Map(),inflight=new Map();
let historyHorizon='audit',historyRequest=0;
const COPOM_F08={"2009":{"data":"2009-12-09","vigencia":"2009-12-10","meta":8.75,"reuniao":"147ª"},"2010":{"data":"2010-12-08","vigencia":"2010-12-09","meta":10.75,"reuniao":"155ª"},"2011":{"data":"2011-11-30","vigencia":"2011-12-01","meta":11,"reuniao":"163ª"},"2012":{"data":"2012-11-28","vigencia":"2012-11-29","meta":7.25,"reuniao":"171ª"},"2013":{"data":"2013-11-27","vigencia":"2013-11-28","meta":10,"reuniao":"179ª"},"2014":{"data":"2014-12-03","vigencia":"2014-12-04","meta":11.75,"reuniao":"187ª"},"2015":{"data":"2015-11-25","vigencia":"2015-11-26","meta":14.25,"reuniao":"195ª"},"2016":{"data":"2016-11-30","vigencia":"2016-12-01","meta":13.75,"reuniao":"203ª"},"2017":{"data":"2017-12-06","vigencia":"2017-12-07","meta":7,"reuniao":"211ª"},"2018":{"data":"2018-12-12","vigencia":"2018-12-13","meta":6.5,"reuniao":"219ª"},"2019":{"data":"2019-12-11","vigencia":"2019-12-12","meta":4.5,"reuniao":"227ª"},"2020":{"data":"2020-12-09","vigencia":"2020-12-10","meta":2,"reuniao":"235ª"},"2021":{"data":"2021-12-08","vigencia":"2021-12-09","meta":9.25,"reuniao":"243ª"},"2022":{"data":"2022-12-07","vigencia":"2022-12-08","meta":13.75,"reuniao":"251ª"},"2023":{"data":"2023-12-13","vigencia":"2023-12-14","meta":11.75,"reuniao":"259ª"},"2024":{"data":"2024-12-11","vigencia":"2024-12-12","meta":12.25,"reuniao":"267ª"},"2025":{"data":"2025-12-10","vigencia":"2025-12-11","meta":15,"reuniao":"275ª"},"2026":{"data":"2026-12-09","vigencia":"2026-12-10","meta":13.75,"reuniao":"283ª"}};
const BCB_EXPECT='https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais';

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
 q('period').textContent=rows[0].year+'–'+rows[n-1].year+' · '+n+' anos encerrados'+(historyHorizon==='audit'?'':' · Prévia em homologação');
 q('lineTitle').textContent=selic?'Projeção × meta Selic realizada':'Projeção × IPCA realizado';
 q('lineCaption').textContent=(historyHorizon==='audit'?'Mediana de dezembro do ano anterior':'Antecedência aproximada de '+historyHorizon+' '+(historyHorizon==='1'?'mês':'meses')+' · registros mensais')+(selic?' · meta de fim de ano · % a.a.':' · %');
 q('lines').setAttribute('aria-label',selic?'Projeção e meta Selic realizada por ano':'Projeção e IPCA realizado por ano');
 q('actualTh').textContent=selic?'Selic (% a.a.)':'IPCA (%)';
 q('exactWrap').hidden=!selic;q('exact').textContent=exact+' '+(exact===1?'acerto exato':'acertos exatos')+' ('+pct(exact,n)+')';
 q('exactLegend').hidden=!selic;
 q('pendingNote').textContent='projeção do recorte '+fmt(base.at(-1).focus)+'% · resultado anual pendente, fora das métricas.';
 q('ipcaMethod').hidden=selic||historyHorizon!=='audit';q('selicMethod').hidden=!selic||historyHorizon!=='audit';q('horizonMethod').hidden=historyHorizon==='audit';q('auditStatus').textContent=historyHorizon==='audit'?' · Base conferida em 17/12/2026':' · Prévia em homologação';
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
  const td=document.createElement('td'),a=document.createElement('a');a.href=r.page?'https://www.bcb.gov.br/content/focus/focus/R'+r.date.replaceAll('-','')+'.pdf#page='+r.page:BCB_EXPECT;a.target='_blank';a.rel='noopener';a.textContent=r.page?'Boletim BCB':'Série BCB · prévia';td.appendChild(a);tr.appendChild(td);tbody.appendChild(tr);
 }
 q('lineRead').textContent='Passe o mouse sobre um ano para conferir os valores.';
 q('barRead').textContent=selic?'Negativo: mercado subestimou a meta Selic.':'Negativo: mercado subestimou a inflação.';
 const p=$(PID);p.querySelectorAll('[data-fh4-range]').forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed',String(b.dataset.fh4Range===range));});
 q('loading').hidden=true;q('content').hidden=false;chartRender();updateModeNav();if(q('compare').open)renderComparison();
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

function horizonMonth(y,h){h=Number(h);return h>=12?(y-h/12)+'-12':y+'-'+String(12-h).padStart(2,'0');}
function horizonRows(key,h,doc,audited){
 const o=doc.indicators[key],out=[];
 for(const r of audited.filter(r=>r.year>=2010)){
  const month=horizonMonth(r.year,h),p=o.years[r.year]?.find(z=>z[0].startsWith(month));
  if(!p)throw Error('Mês ausente no horizonte '+month);
  if(r.actual!==null&&(o.actual[r.year]?.[1]!=='fechado'||Math.abs(o.actual[r.year][0]-r.actual)>.005))throw Error('Realizado divergente');
  const focus=Math.round(p[1]*100)/100;
  out.push({year:r.year,date:p[0],focus,actual:r.actual,error:r.actual===null?null:Math.round((focus-r.actual)*100)/100,page:null});
 }
 if(out.length!==17||out.filter(r=>r.actual!==null).length!==16)throw Error('Amostra comum incompleta');return out;
}
async function loadEvolutionData(){
 if(evoData)return evoData;
 if(!evoTask)evoTask=fetch(new URL('laboratorio-focus/evolucao_expectativas_f06.json',document.baseURI)).then(r=>{if(!r.ok)throw Error('Base indisponível');return r.json();}).then(validEvolution).then(d=>{evoData=d;return d;}).finally(()=>{evoTask=null;});
 return await evoTask;
}
const HORIZONS_F09=[36,24,12,6,3,1];
function compareHorizons(doc,audits,period){
 return HORIZONS_F09.map(h=>{const out={h};for(const key of ['IPCA','SELIC']){
 const all=horizonRows(key,h,doc,audits[key]).filter(r=>r.actual!==null),rows=period==='all'?all:all.slice(-Number(period));
 out[key]=rows.reduce((sum,r)=>sum+Math.abs(r.error),0)/rows.length;out.start=rows[0].year;out.end=rows.at(-1).year;out.n=rows.length;
 }return out;});
}
let compareRequest=0;
async function renderComparison(){
 const panel=q('compare');if(!active||!panel?.open)return;
 const stamp=++compareRequest,period=range,body=q('compareBody'),note=q('compareNote');
 note.textContent='Carregando amostra comum…';body.replaceChildren();
 try{
 const [doc,ipca,selic]=await Promise.all([loadEvolutionData(),loadData('IPCA'),loadData('SELIC')]);
 if(!active||stamp!==compareRequest||q('compare')!==panel||!panel.open)return;
 const values=compareHorizons(doc,{IPCA:ipca,SELIC:selic},period),max=Math.max(...values.flatMap(r=>[r.IPCA,r.SELIC]),0.01);
 note.textContent=values[0].start+'–'+values[0].end+' · '+values[0].n+' anos encerrados · erro médio absoluto (p.p.) · medianas conferidas; metodologia em homologação. Próximo ao encerramento, parte do resultado já pode ser conhecida.';
 const grid=document.createElement('div');grid.className='f09-compare';grid.setAttribute('role','table');grid.setAttribute('aria-label','Comparação dos erros da Selic e IPCA');
 function item(t){const e=document.createElement('span');e.textContent=t;return e;}
 function addRow(head,items){const row=document.createElement('div');row.setAttribute('role','row');row.style.display='contents';for(const e of items){e.setAttribute('role',head?'columnheader':'cell');row.appendChild(e);}grid.appendChild(row);}
 addRow(true,[item('Prazo'),item('Selic · p.p.'),item('IPCA · p.p.')]);
 for(const r of values){const cells=[item(r.h+'M')];for(const k of ['SELIC','IPCA']){const c=document.createElement('div');c.className='f09-cell';const track=document.createElement('div');track.className='f09-track';track.setAttribute('aria-hidden','true');const fill=document.createElement('div');fill.className='f09-fill';fill.style.width=(100*r[k]/max)+'%';fill.style.background=k==='SELIC'?GOLD:BLUE;track.appendChild(fill);c.append(track,item(fmt(r[k])));cells.push(c);}addRow(false,cells);}
 body.appendChild(grid);
 }catch(e){if(stamp===compareRequest&&q('compare')===panel)note.textContent='Comparação indisponível. Reabra a seção para tentar novamente.';console.error('[Focus F09]',e);}
}
function monthlyAmplitude(all){const vals=all.map(r=>r[1]),min=Math.min(...vals),max=Math.max(...vals);return {min,max,span:max-min};}
function decisionInfo(y,all){const c=COPOM_F08[y];if(!c)return null;const last=all.at(-1),pre=all.filter(r=>r[0]<c.data).at(-1);return {c,last,pre,relation:last[0]===c.data?'mesma data da decisão; horário da observação não confirmado':last[0]<c.data?'anterior à decisão':'posterior à decisão'};}
function buildPanel(){
 const body=$('sec-focus-body');if(!body)return null;let p=$(PID);if(p)return p;
 p=document.createElement('section');p.id=PID;p.hidden=true;p.setAttribute('aria-label','Precisão histórica do Boletim Focus');
 p.innerHTML="<div class=\"fh4-toolbar fh53-toolbar\"><div class=\"fh4-heading\"><div class=\"fh4-actions\" role=\"group\" aria-label=\"Indicador da análise histórica\"><button type=\"button\" data-fh4-indicator=\"IPCA\" aria-pressed=\"true\">IPCA</button><button type=\"button\" data-fh4-indicator=\"SELIC\" aria-pressed=\"false\">Selic</button></div></div><div class=\"f09-horizons\"><span class=\"fh4-caption\">Antecedência</span><div class=\"fh4-actions\" role=\"group\" aria-label=\"Antecedência da projeção\"><button type=\"button\" data-f09-horizon=\"36\" aria-pressed=\"false\" title=\"36 meses\">36M</button><button type=\"button\" data-f09-horizon=\"24\" aria-pressed=\"false\" title=\"24 meses\">24M</button><button type=\"button\" data-f09-horizon=\"12\" aria-pressed=\"false\" title=\"12 meses\">12M</button><button type=\"button\" data-f09-horizon=\"6\" aria-pressed=\"false\" title=\"6 meses\">6M</button><button type=\"button\" data-f09-horizon=\"3\" aria-pressed=\"false\" title=\"3 meses\">3M</button><button type=\"button\" data-f09-horizon=\"1\" aria-pressed=\"false\" title=\"1 mês\">1M</button></div><button type=\"button\" class=\"f09-audit\" data-f09-horizon=\"audit\" aria-pressed=\"true\" title=\"Dezembro anterior · 2009–2025 · conferência documental\">Base conferida</button></div><div class=\"fh53-period\"><span class=\"fh4-status\" data-fh4=\"period\">Carregando histórico…</span><div class=\"fh4-actions\" role=\"group\" aria-label=\"Período da análise histórica\"><button type=\"button\" data-fh4-range=\"all\" aria-pressed=\"true\" disabled>Histórico completo</button><button type=\"button\" data-fh4-range=\"10\" aria-pressed=\"false\" disabled>10 anos</button><button type=\"button\" data-fh4-range=\"5\" aria-pressed=\"false\" disabled>5 anos</button></div></div></div>\n<div class=\"fh4-loading\" data-fh4=\"loading\" role=\"status\"><span data-fh4=\"loadingText\">Carregando base histórica conferida…</span><button type=\"button\" data-fh4=\"retry\" data-fh4-retry hidden>Tentar novamente</button></div>\n<div data-fh4=\"content\" hidden style=\"display:grid;gap:8px\">\n<div class=\"fh4-kpis\" aria-label=\"Indicadores de precisão\"><div class=\"fh4-card\"><span class=\"fh4-label\">Erro médio absoluto</span><strong class=\"fh4-value fh4-gold\" data-fh4=\"mae\"></strong><span class=\"fh4-caption\">Distância média até o realizado</span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Viés médio</span><strong class=\"fh4-value\" data-fh4=\"bias\"></strong><span class=\"fh4-caption\">Projeção menos realizado</span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Subestimou</span><strong class=\"fh4-value\" data-fh4=\"under\"></strong><span class=\"fh4-caption\" data-fh4=\"underN\"></span></div><div class=\"fh4-card\"><span class=\"fh4-label\">Superestimou</span><strong class=\"fh4-value\" data-fh4=\"over\"></strong><span class=\"fh4-caption\" data-fh4=\"overN\"></span></div></div>\n<div class=\"fh4-charts\"><article class=\"fh4-chart\"><div class=\"fh4-charthead\"><div><strong data-fh4=\"lineTitle\">Projeção × IPCA realizado</strong><div class=\"fh4-caption\" data-fh4=\"lineCaption\">Mediana de dezembro do ano anterior · %</div></div><div class=\"fh4-legend\"><span><i class=\"fh4-swatch\" style=\"background:#e8bb6a\"></i>Focus</span><span><i class=\"fh4-swatch\" style=\"background:#82b8dc\"></i>Realizado</span></div></div><svg class=\"fh4-svg\" data-fh4=\"lines\" role=\"img\" aria-label=\"Projeção e IPCA realizado por ano\"></svg><div class=\"fh4-readout\" data-fh4=\"lineRead\" aria-live=\"polite\"></div></article><article class=\"fh4-chart\"><div class=\"fh4-charthead\"><div><strong>Desvio das projeções</strong><div class=\"fh4-caption\">Focus − realizado · p.p.</div></div><div class=\"fh4-legend\"><span><i class=\"fh4-swatch\" style=\"background:#d99096\"></i>Abaixo</span><span><i class=\"fh4-swatch\" style=\"background:#82b8dc\"></i>Acima</span><span data-fh4=\"exactLegend\" hidden><i class=\"fh4-swatch\" style=\"background:#e8bb6a\"></i>Exato</span></div></div><svg class=\"fh4-svg\" data-fh4=\"bars\" role=\"img\" aria-label=\"Desvios das projeções em pontos percentuais\"></svg><div class=\"fh4-readout\" data-fh4=\"barRead\" aria-live=\"polite\"></div></article></div>\n<div class=\"fh4-foot fh53-synthesis\"><div class=\"fh53-reading\" aria-live=\"polite\"><strong>Síntese:</strong> <span data-fh4=\"reading\"></span> <span data-fh4=\"exactWrap\" hidden><strong data-fh4=\"exact\"></strong>.</span></div><span class=\"fh53-pending\"><strong>2026 em curso:</strong> <span data-fh4=\"pendingNote\"></span></span></div>\n<div class=\"fh4-detail-grid\"><details data-fh4=\"compare\"><summary>Comparar a precisão por antecedência <span class=\"fh4-status\">· Selic × IPCA</span></summary><p class=\"fh4-caption\" data-fh4=\"compareNote\"></p><div data-fh4=\"compareBody\"></div></details><details><summary>Tabela histórica e fontes<span class=\"fh4-status\" data-fh4=\"tableCount\"></span></summary><div class=\"fh4-tablewrap\"><table><thead><tr><th>Ano</th><th>Data-base Focus</th><th>Focus (%)</th><th data-fh4=\"actualTh\">IPCA (%)</th><th>Erro (p.p.)</th><th>Fonte</th></tr></thead><tbody data-fh4=\"history\"></tbody></table></div></details><details><summary>Fontes e metodologia<span class=\"fh4-status fh53-auditDate\" data-fh4=\"auditStatus\"> · Base conferida em 17/12/2026</span></summary><div data-fh4=\"ipcaMethod\"><p><strong>Como calculamos:</strong> comparamos a expectativa do Focus no boletim de fim de dezembro do ano anterior com o IPCA anual oficial. O erro é a diferença entre projeção e realizado; o erro médio absoluto ignora o sinal, enquanto o viés médio o preserva. Anos em curso não entram nas métricas.</p><p><strong>Conferência:</strong> 18 projeções coincidem com a API Olinda na data do boletim (duas casas decimais); 17 resultados coincidem com o SGS 13522 de dezembro. A última observação diária pode ter data diferente do boletim. Base em homologação, sem atualização automática.</p><p><a href=\"https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9256-indice-nacional-de-precos-ao-consumidor-amplo.html?t=series-historicas\" target=\"_blank\" rel=\"noopener\">IPCA oficial · IBGE</a> · <a href=\"https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais\" target=\"_blank\" rel=\"noopener\">Expectativas · BCB</a></p></div><div data-fh4=\"selicMethod\" hidden><p><strong>Como calculamos:</strong> comparamos a mediana agregada da meta Selic prevista (coluna Hoje do boletim de fim de dezembro do ano anterior) com a meta vigente em 31 de dezembro, em % a.a. O erro é projeção menos realizado; o erro médio absoluto ignora o sinal e o viés médio o preserva. Anos em curso não entram nas métricas.</p><p><strong>Conferência:</strong> 18 projeções do Guardião Macro coincidem com os boletins oficiais e 17 metas anuais do SGS 432 do Guardião coincidem com o histórico do Copom. Nenhuma divergência; sem nova consulta independente às APIs nesta etapa. Base em homologação, sem atualização automática.</p><p><a href=\"https://www.bcb.gov.br/controleinflacao/historicotaxasjuros\" target=\"_blank\" rel=\"noopener\">Histórico oficial · Copom</a> · <a href=\"https://dadosabertos.bcb.gov.br/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom\" target=\"_blank\" rel=\"noopener\">SGS 432 · BCB</a></p></div><div data-fh4=\"horizonMethod\" hidden><p><strong>Prévia em homologação:</strong> amostra comum de 2010 a 2025; 2026 fica fora dos erros. Usa o último registro semanal disponível no mês-alvo da antecedência (dezembro de anos anteriores ou junho, setembro e novembro do próprio ano), sem interpolação. Não é necessariamente a data de publicação de um boletim. Medianas arredondadas a duas casas decimais e resultados anuais da base conferida. Conferência F09 (17/12/2026): as 204 medianas dos horizontes de Selic e IPCA (2010–2026) coincidiram integralmente com a API Olinda nas mesmas datas (baseCalculo 0), sem divergência numérica. A regra de seleção semanal ainda requer homologação; datas próximas ao encerramento podem coincidir com decisões já conhecidas, em especial a Selic. Sem atualização automática.</p><p><a href=\"https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais\" target=\"_blank\" rel=\"noopener\">Expectativas de mercado · BCB</a> · <a href=\"laboratorio-focus/conciliacao_horizontes_f09.json\" target=\"_blank\" rel=\"noopener\">Conciliação F09 · 204 registros</a></p></div></details></div></div>";
 p.querySelector('[data-fh4="compare"]').addEventListener('toggle',ev=>{if(ev.target.open)renderComparison();});
 p.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');if(!btn)return;ev.stopPropagation();
  if(btn.hasAttribute('data-fh4-back'))closeHistory(true);
  else if(btn.hasAttribute('data-fh4-retry'))openHistory();
  else if(btn.hasAttribute('data-f09-horizon')&&historyHorizon!==btn.dataset.f09Horizon){historyHorizon=btn.dataset.f09Horizon;openHistory();}
  else if(btn.hasAttribute('data-fh4-indicator')&&indicator!==btn.dataset.fh4Indicator){indicator=btn.dataset.fh4Indicator;openHistory();}
  else if(btn.hasAttribute('data-fh4-range')&&complete){range=btn.dataset.fh4Range;render();}
 });
 body.appendChild(p);
 if(window.ResizeObserver){resizeObserver=new ResizeObserver(()=>{if(!active||!base)return;const w=Math.round(p.getBoundingClientRect().width);if(w>0&&w!==lastWidth){lastWidth=w;requestAnimationFrame(chartRender);}});resizeObserver.observe(p);}
 return p;
}
async function openHistory(){
 if(!desktopActive())return;if(evoActive)closeEvolution();const p=buildPanel();if(!p)return;
 const key=indicator,h=historyHorizon,request=++historyRequest;active=true;hideScenario();p.hidden=false;
 const b=$(ID);if(b){b.setAttribute('aria-pressed','true');b.setAttribute('aria-expanded','true');}
 p.querySelectorAll('[data-fh4-indicator]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.fh4Indicator===key)));p.querySelectorAll('[data-f09-horizon]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.f09Horizon===h)));
 base=null;complete=null;updateModeNav();q('content').hidden=true;q('period').textContent='Carregando histórico…';p.querySelectorAll('[data-fh4-range]').forEach(b=>{b.disabled=true;b.setAttribute('aria-pressed',String(b.dataset.fh4Range===range));});
 q('loading').hidden=false;q('loadingText').textContent='Carregando histórico de '+indicatorName()+'…';q('retry').hidden=true;
 try{const audited=await loadData(key),result=h==='audit'?audited:horizonRows(key,h,await loadEvolutionData(),audited);if(active&&request===historyRequest&&indicator===key&&historyHorizon===h&&desktopActive()&&$(PID)){base=result;complete=base.filter(r=>r.actual!==null);render();}}
 catch(e){if(active&&request===historyRequest&&$(PID)){q('period').textContent='Base indisponível';q('loadingText').textContent='Não foi possível carregar este recorte de '+indicatorName()+'.';q('retry').hidden=false;}console.error('[Focus F08]',e);}
}
function closeHistory(focus=false){
 historyRequest++;active=false;restoreScenario();
 const p=$(PID);if(p)p.hidden=true;const b=$(ID);if(b){b.setAttribute('aria-pressed','false');b.setAttribute('aria-expanded','false');if(focus)b.focus();}
}
// F06 — evolução de um ano-alvo, independente dos cálculos da precisão histórica.
const EID='focusEvolutionButtonF06', EPID='focusEvolutionPanelF06';
let evoActive=false,evoData=null,evoTask=null,evoIndicator='SELIC',evoYear=2026,evoMode='annual',evoResize=null;
const eq=k=>document.querySelector('#'+EPID+' [data-fe6="'+k+'"]');
const dateBR=d=>d.split('-').reverse().join('/');
const eFmt=v=>fmt(v)+'%';
function evoStyles(){
 if($('focusEvolutionStyleF06'))return;
 const s=document.createElement('style');s.id='focusEvolutionStyleF06';
 s.textContent=$('focusHistoryStyleF04').textContent.replaceAll(PID,EPID).replaceAll(ID,EID)+`
 #${EPID} .fh4-kpis{grid-template-columns:repeat(4,minmax(0,1fr))}
 #${EPID} .fh4-charts{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)}
 #${EPID} .fh4-svg{height:clamp(220px,31vh,300px)}
 #${EPID} select{font:550 12px/1.2 Inter,system-ui,sans-serif;padding:7px 9px;background:#151d2c;color:#e4e9f5;border:1px solid #30405b;border-radius:7px}
 #${EPID} select:focus-visible{outline:2px solid #82b8dc}
 #${EPID} .fe6-table{overflow:auto;max-height:clamp(220px,31vh,300px)}
 #${EPID} .fe6-table td:nth-child(2),#${EPID} .fe6-table th:nth-child(2){text-align:left}
 #${EPID} .fe6-table td{padding:7px 6px}
 #${EPID} .fe6-table tr:last-child td{color:#efc575;font-weight:650}
 #${EPID} .fe6-summary{display:flex;gap:6px 18px;flex-wrap:wrap;align-items:baseline;justify-content:space-between}
 #${EPID} .fe6-summary span{flex:1 1 360px}
 #${EPID} .fe6-monthtable{max-height:280px;overflow:auto}
 #${EPID} .fe6-lead{color:var(--muted,#a6b0c9);font-size:12px;line-height:1.4}
 @media (max-width:1100px){#${EPID} .fh4-charts{grid-template-columns:1fr}}
 `;
 document.head.appendChild(s);
}
function buildEvolution(){
 const body=$('sec-focus-body');if(!body)return null;
 let p=$(EPID);if(p)return p;p=document.createElement('section');p.id=EPID;p.hidden=true;p.setAttribute('aria-label','Evolução das expectativas do Boletim Focus');
 p.innerHTML=`<div class="fh4-toolbar fh53-toolbar"><div class="fh4-heading"><div class="fh4-actions" role="group" aria-label="Indicador"><button type="button" data-fe6-ind="SELIC" aria-pressed="true">Selic</button><button type="button" data-fe6-ind="IPCA" aria-pressed="false">IPCA</button></div><label class="fh4-caption">Ano projetado <select data-fe6="year" aria-label="Ano projetado" disabled></select></label></div><div class="fh53-period"><div class="fh4-actions" role="group" aria-label="Frequência"><button type="button" data-fe6-mode="annual" aria-pressed="true">Anual</button><button type="button" data-fe6-mode="monthly" aria-pressed="false">Mensal</button></div></div></div>
 <div class="fh4-loading" data-fe6="loading" role="status"><span data-fe6="message">Carregando expectativas…</span><button type="button" data-fe6-retry hidden>Tentar novamente</button></div>
 <div data-fe6="content" hidden style="display:grid;gap:8px">
 <div class="fe6-lead" data-fe6="lead"></div>
 <div class="fh4-kpis"><article class="fh4-card"><span class="fh4-label">Projeção inicial do recorte</span><strong class="fh4-value fh4-gold" data-fe6="first"></strong><span class="fh4-caption" data-fe6="firstDate"></span></article><article class="fh4-card"><span class="fh4-label">Projeção mais recente do recorte</span><strong class="fh4-value" data-fe6="last"></strong><span class="fh4-caption" data-fe6="lastDate"></span></article><article class="fh4-card"><span class="fh4-label">Revisão acumulada</span><strong class="fh4-value" data-fe6="delta"></strong><span class="fh4-caption">Última menos primeira · p.p.</span></article><article class="fh4-card"><span class="fh4-label">Amplitude mensal</span><strong class="fh4-value" data-fe6="amplitude"></strong><span class="fh4-caption" data-fe6="amplitudeRange"></span></article></div>
 <div class="fh4-charts"><article class="fh4-chart"><div class="fh4-charthead"><div><strong data-fe6="charttitle"></strong><div class="fh4-caption" data-fe6="chartcaption"></div></div><div class="fh4-legend"><span><i class="fh4-swatch" style="background:#e8bb6a"></i>Focus</span><span data-fe6="actualLegend" hidden><i class="fh4-swatch" style="background:#82b8dc"></i>Realizado</span></div></div><svg class="fh4-svg" data-fe6="chart" role="img" aria-label="Evolução das previsões para o ano escolhido"></svg><div class="fh4-readout" data-fe6="read" aria-live="polite">Passe o mouse sobre os pontos para conferir as datas.</div></article>
 <article class="fh4-chart"><div class="fh4-charthead"><div><strong>Projeções históricas</strong><div class="fh4-caption">Registro de dezembro ou última observação disponível</div></div></div><div class="fe6-table"><table><thead><tr><th>Ano</th><th>Data-base</th><th>Focus (%)</th><th>Respondentes</th></tr></thead><tbody data-fe6="annualRows"></tbody></table></div><div class="fh4-caption" data-fe6="yearStatus"></div><div class="fh4-caption" data-fe6="copomTiming" hidden></div></article></div>
 <div class="fh4-foot fe6-summary"><span data-fe6="summary"></span><span data-fe6="actual"></span></div>
 <details><summary>Observações mensais</summary><div class="fe6-monthtable"><table><thead><tr><th>Data da observação</th><th>Mediana (%)</th><th>Respondentes</th></tr></thead><tbody data-fe6="monthlyRows"></tbody></table></div></details>
 <details><summary>Fontes e metodologia · Prévia em homologação</summary><p>Fonte: base Guardião Macro v5.2, gerada em 17/12/2026, extraída do Sistema Expectativas de Mercado (BCB), mediana agregada (baseCalculo 0). O recorte mensal usa o último registro da série semanal disponível em cada mês; o anual usa os registros de dezembro e inclui a última observação se ainda não houver dezembro posterior. Datas efetivas da observação, não necessariamente datas de boletins publicados. Sem interpolação ou preenchimento de lacunas; horizontes disponíveis na base podem ultrapassar os do boletim semanal. Pode haver diferenças de arredondamento em relação ao PDF.</p><p>Meta Selic de dezembro e IPCA acumulado no ano. Resultados encerrados de 2009 a 2025 vêm das bases de precisão histórica já conferidas. Em 2026, taxa vigente ou inflação parcial são apenas referências, não fechamento anual. A amplitude é a diferença entre a maior e a menor mediana mensal observada para o mesmo ano-alvo; não mede a dispersão entre respondentes. As datas das decisões finais do Copom foram conferidas na tabela oficial fornecida em 17/12/2026: as 18 metas coincidiram com os registros da base. Coincidência da data não comprova o horário da previsão em relação à decisão. Conferimos 36 projeções nas datas das bases de precisão histórica, sem divergência às duas casas decimais. Os demais dados históricos desta nova visualização ainda em homologação, sem nova validação independente de todos os registros nem atualização automática.</p><p><a href="https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais" target="_blank" rel="noopener">Expectativas de mercado · BCB</a> · <a href="https://www.bcb.gov.br/controleinflacao/historicotaxasjuros" target="_blank" rel="noopener">Histórico da Selic · Copom</a></p></details>
 </div>`;
 p.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;ev.stopPropagation();if(b.hasAttribute('data-fe6-back'))closeEvolution(true);else if(b.hasAttribute('data-fe6-retry'))openEvolution();else if(b.dataset.fe6Ind){evoIndicator=b.dataset.fe6Ind;if(evoData)renderEvolution();}else if(b.dataset.fe6Mode){evoMode=b.dataset.fe6Mode;if(evoData)renderEvolution();}});
 p.querySelector('[data-fe6="year"]').addEventListener('change',ev=>{evoYear=Number(ev.target.value);renderEvolution();});
 body.appendChild(p);
 if(window.ResizeObserver){let prev=0;evoResize=new ResizeObserver(()=>{const w=Math.round(p.getBoundingClientRect().width);if(evoActive&&evoData&&w>0&&w!==prev){prev=w;requestAnimationFrame(drawEvolution);}});evoResize.observe(p);}
 return p;
}
function validEvolution(doc){
 if(doc?.meta?.status!=='prévia em homologação')throw Error('Metadados inválidos');
 for(const k of ['SELIC','IPCA']){
  const o=doc.indicators?.[k];if(!o?.years||!o.actual)throw Error('Indicador ausente');
  for(const [year,rows] of Object.entries(o.years)){
   if(!/^(20[0-9]{2})$/.test(year)||!rows.length)throw Error('Ano inválido');
   let prev='';for(const r of rows){if(!Array.isArray(r)||!/^\d{4}-\d{2}-\d{2}$/.test(r[0])||r[0].slice(0,7)<=prev||r[0]>year+'-12-31'||!Number.isFinite(r[1])||r[1]<-50||r[1]>100||(r[2]!==null&&(!Number.isInteger(r[2])||r[2]<0)))throw Error('Observação inválida');prev=r[0].slice(0,7);}
  }
  for(const [year,a] of Object.entries(o.actual)){if(!Number.isFinite(a[0])||!['fechado','parcial','vigente_parcial'].includes(a[1])||!/^\d{4}-\d{2}-\d{2}$/.test(a[2])||(Number(year)>=2026&&a[1]==='fechado'))throw Error('Realizado inválido');}
 }
 return doc;
}
function evoRows(){const all=evoData.indicators[evoIndicator].years[evoYear];const dec=all.filter(r=>r[0].slice(5,7)==='12');if(!dec.length||dec.at(-1)[0]!==all.at(-1)[0])dec.push(all.at(-1));return {all,dec,rows:evoMode==='annual'?dec:all};}
function drawEvolution(){
 if(!evoActive||!evoData||!$(EPID)||eq('content').hidden)return;
 const {rows}=evoRows(),a=evoData.indicators[evoIndicator].actual[evoYear],actual=a?.[1]==='fechado'?a[0]:null;
 const svg=eq('chart'),{W,H}=chartSize(svg),L=42,R=W-17,T=13,B=H-28,vals=rows.map(r=>r[1]);if(actual!==null)vals.push(actual);
 const min=Math.min(...vals),max=Math.max(...vals),step=Math.max(.25,[.25,.5,1,2,5,10,20].find(s=>(max-min)/s<=5)||20),lo=Math.floor((min-step*.2)/step)*step,hi=Math.max(lo+step*2,Math.ceil((max+step*.2)/step)*step),start=Date.parse(rows[0][0]),end=Date.parse(rows.at(-1)[0]);
 const x=r=>start===end?(L+R)/2:L+7+(Date.parse(r[0])-start)/(end-start)*(R-L-14),y=v=>B-(v-lo)/(hi-lo)*(B-T);
 for(let v=lo;v<=hi+1e-7;v+=step){line(svg,L,y(v),R,y(v),GRID,'3 4');label(svg,L-6,y(v)+3.5,fmt(v,step<1?1:0)+'%','end');}
 if(actual!==null)line(svg,L,y(actual),R,y(actual),BLUE,'5 4');
 // Separate missing observation gaps; December snapshots connect successive calendar years only.
 let group=[];const groups=[];for(const r of rows){const prev=group.at(-1);if(prev&&Date.parse(r[0])-Date.parse(prev[0])>(evoMode==='annual'?400:65)*86400000){groups.push(group);group=[];}group.push(r);}if(group.length)groups.push(group);
 for(const g of groups)node(svg,'polyline',{points:g.map(r=>x(r)+','+y(r[1])).join(' '),stroke:GOLD,fill:'none','stroke-width':2,'stroke-linejoin':'round'});
 let lastLabel=-Infinity;
 rows.forEach((r,i)=>{const cx=x(r),cy=y(r[1]),lbl=evoMode==='annual'?r[0].slice(0,4):r[0].slice(5,7)+'/'+r[0].slice(2,4);
 if((i===0||cx-lastLabel>58)&& (i===rows.length-1||R-cx>42)){label(svg,cx,B+17,lbl);lastLabel=cx;}else if(i===rows.length-1&&cx-lastLabel>42)label(svg,cx,B+17,lbl);
 const circle=node(svg,'circle',{cx,cy,r:evoMode==='annual'?3.5:2.2,fill:GOLD});
 const desc=dateBR(r[0])+' · '+eFmt(r[1])+(r[2]===null?'':' · '+r[2]+' respondentes');
 if(evoMode==='annual'){const txt=label(svg,cx,Math.max(T+8,cy-9),fmt(r[1])+'%');txt.setAttribute('fill',GOLD);}
 const hit=node(svg,'circle',{cx,cy,r:Math.max(5,Math.min(12,(R-L)/Math.max(1,rows.length)/2)),fill:'transparent',stroke:'transparent',tabindex:0,role:'button','aria-label':desc});node(hit,'title',{},desc);const show=()=>{eq('read').textContent=desc;circle.setAttribute('r',5);};const hide=()=>circle.setAttribute('r',evoMode==='annual'?3.5:2.2);for(const t of ['pointerenter','focus','click'])hit.addEventListener(t,show);for(const t of ['pointerleave','blur'])hit.addEventListener(t,hide);hit.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});
 });
}
function renderEvolution(){
 if(!evoData||!$(EPID)||!evoActive)return;
 const o=evoData.indicators[evoIndicator],years=Object.keys(o.years).map(Number).sort((a,b)=>b-a);if(!years.includes(evoYear))evoYear=years[0];
 const year=eq('year');year.replaceChildren(...years.map(y=>{const op=document.createElement('option');op.value=y;op.textContent=y;return op;}));year.value=evoYear;year.disabled=false;
 const {all,dec,rows}=evoRows(),f=rows[0],l=rows.at(-1),delta=l[1]-f[1],a=o.actual[evoYear],sel=evoIndicator==='SELIC';
 $(EPID).querySelectorAll('[data-fe6-ind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fe6Ind===evoIndicator)));
 $(EPID).querySelectorAll('[data-fe6-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fe6Mode===evoMode)));
 eq('lead').textContent='Projeções para '+evoYear+' · '+(sel?'Meta Selic em dezembro · % a.a.':'IPCA acumulado no ano · %');
 const amp=monthlyAmplitude(all);eq('amplitude').textContent=fmt(amp.span)+' p.p.';eq('amplitudeRange').textContent='Mín. '+eFmt(amp.min)+' · Máx. '+eFmt(amp.max);
 eq('yearStatus').textContent=a?.[1]==='fechado'?'Ano encerrado · realizado: '+eFmt(a[0]):a?'Ano em curso: última observação disponível, não fechamento.':'Ano futuro: sem realizado anual.';
 const timing=sel?decisionInfo(evoYear,all):null;eq('copomTiming').hidden=!timing;if(timing)eq('copomTiming').textContent=(a?.[1]==='fechado'?'Última decisão':'Decisão mais recente da base')+' do Copom: '+dateBR(timing.c.data)+' · '+eFmt(timing.c.meta)+'. Última observação: '+timing.relation+'.'+(timing.pre?' Registro mensal anterior: '+dateBR(timing.pre[0])+' · '+eFmt(timing.pre[1])+'.':'');
 eq('first').textContent=eFmt(f[1]);eq('firstDate').textContent=dateBR(f[0]);eq('last').textContent=eFmt(l[1]);eq('lastDate').textContent=dateBR(l[0]);eq('delta').textContent=signed(delta)+' p.p.';
 eq('charttitle').textContent=(sel?'Meta Selic':'IPCA')+' de '+evoYear+' · evolução das projeções';
 eq('chartcaption').textContent=(evoMode==='annual'?'Projeções anuais':'Última observação semanal de cada mês')+' · '+rows.length+' registros';
 eq('actualLegend').hidden=a?.[1]!=='fechado';
 eq('summary').textContent=rows.length===1?'Apenas uma observação disponível neste recorte.':'Entre '+dateBR(f[0])+' e '+dateBR(l[0])+', o mercado '+(Math.abs(delta)<.005?'manteve a projeção.':(delta>0?'elevou':'reduziu')+' a projeção em '+fmt(Math.abs(delta))+' p.p.');
 eq('actual').textContent=a?.[1]==='fechado'?'Realizado em '+evoYear+': '+eFmt(a[0]):a?.[1]==='vigente_parcial'?'Meta vigente em '+dateBR(a[2])+': '+eFmt(a[0])+' · ano em curso':a?.[1]==='parcial'?'IPCA acumulado até '+a[2].slice(5,7)+'/'+a[2].slice(0,4)+': '+eFmt(a[0])+' · ano em curso':'Ano ainda sem realizado anual.';
 const fill=(key,items,annual)=>{const tbody=eq(key);tbody.replaceChildren(...items.map(r=>{const tr=document.createElement('tr');for(const val of [...(annual?[r[0].slice(0,4)]:[]),dateBR(r[0]),fmt(r[1]),r[2]??'—']){const td=document.createElement('td');td.textContent=val;tr.appendChild(td);}return tr;}));};fill('annualRows',dec,true);fill('monthlyRows',all,false);
 eq('read').textContent='Passe o mouse sobre os pontos para conferir as datas.';
 eq('loading').hidden=true;eq('content').hidden=false;updateModeNav();requestAnimationFrame(drawEvolution);
}
async function openEvolution(){
 if(!desktopActive())return;if(active)closeHistory();const p=buildEvolution();if(!p)return;evoActive=true;hideScenario();p.hidden=false;
 const b=$(EID);b?.setAttribute('aria-pressed','true');b?.setAttribute('aria-expanded','true');
 if(evoData){renderEvolution();return;}
 eq('loading').hidden=false;eq('message').textContent='Carregando expectativas…';p.querySelector('[data-fe6-retry]').hidden=true;
 try{evoData=await loadEvolutionData();if(evoActive&&desktopActive()&&$(EPID))renderEvolution();}
 catch(e){if(evoActive&&$(EPID)){eq('message').textContent='Não foi possível carregar a base de expectativas.';p.querySelector('[data-fe6-retry]').hidden=false;}console.error('[Focus F06]',e);}
}
function closeEvolution(focus=false){
 if(evoActive){evoActive=false;restoreScenario();}
 const p=$(EPID);if(p)p.hidden=true;const b=$(EID);if(b){b.setAttribute('aria-pressed','false');b.setAttribute('aria-expanded','false');if(focus)b.focus();}
}
// F07: navegação única dos três modos e imagem independente para compartilhamento.
const NAV='focusModeNavF07', CID='focusCurrentButtonF07';let exportBusy=false;
function navStyle(){
 if($('focusModeStyleF07'))return;
 const s=document.createElement('style');s.id='focusModeStyleF07';s.textContent=`
 @media(min-width:821px){
 #sec-focus #${NAV}{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 10px;padding:6px 8px;margin:0 0 8px;border:1px solid var(--border2,#293342);border-radius:11px;background:#111827;box-sizing:border-box}
 #sec-focus #${NAV} .f07-modes,#sec-focus #${NAV} .f07-export{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
 #sec-focus #${NAV} button{appearance:none;cursor:pointer;border:1px solid #30405b;border-radius:7px;background:#151d2c;color:#b9cbe6;font:600 12px/1.25 Inter,system-ui,sans-serif;padding:7px 11px;white-space:nowrap}
 #sec-focus #${NAV} button[aria-pressed="true"]{background:#30271c!important;border-color:#a28249!important;color:#efc575!important}
 #sec-focus #${NAV} button:disabled{opacity:.55;cursor:default}
 #sec-focus #${NAV} button:focus-visible{outline:2px solid #82b8dc;outline-offset:2px}
 #sec-focus #${NAV} [hidden]{display:none!important}
 #sec-focus #${NAV} .f07-preview{color:#b6a07e;font-size:11px}
 #sec-focus #${NAV} .f07-feedback{color:#a6b0c9;font-size:11px}
 #${PID},#${EPID}{padding-top:0;gap:6px}
 #${PID} .fh4-toolbar,#${EPID} .fh4-toolbar{padding:5px 10px}
 #${PID} select{font:550 12px/1.2 Inter,system-ui,sans-serif;padding:6px 8px;background:#151d2c;color:#e4e9f5;border:1px solid #30405b;border-radius:7px;max-width:220px}
 #${PID} select:focus-visible{outline:2px solid #82b8dc}
 #${PID} .f09-horizons{display:flex;align-items:center;flex-wrap:wrap;gap:5px 7px}
 #${PID} .f09-horizons button{font:600 12px/1.2 Inter,system-ui,sans-serif;padding:7px 9px;white-space:nowrap;border:1px solid #30405b;background:#151d2c;color:#b9cbe6;border-radius:7px;cursor:pointer}
 #${PID} .f09-horizons button[aria-pressed="true"]{background:#30271c!important;border-color:#a28249!important;color:#efc575!important}
 #${PID} .f09-audit{margin-left:5px}
 #${PID} .f09-horizons button:focus-visible{outline:2px solid #82b8dc;outline-offset:2px}
 #${PID} .f09-compare{display:grid;grid-template-columns:65px repeat(2,minmax(0,1fr));gap:8px 14px;align-items:center;font-size:12px;padding:6px 0}
 #${PID} .f09-cell{display:grid;grid-template-columns:minmax(0,1fr) 60px;gap:8px;align-items:center;font-variant-numeric:tabular-nums}
 #${PID} .f09-track{background:#1d2838;height:9px;border-radius:3px;overflow:hidden}
 #${PID} .f09-fill{height:100%;min-width:0;border-radius:3px}
 #${PID} .f09-cell span{text-align:right}
 @media(min-width:821px) and (max-width:1300px){#${PID} .fh53-period{flex:1 1 100%;justify-content:space-between}}
 
 @media(max-width:1080px){#${EPID} .fh4-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
 #${PID} .fh4-card,#${EPID} .fh4-card{padding:8px 12px}
 #${PID} .fh4-chart,#${EPID} .fh4-chart{padding:8px 11px 6px}
 #${PID} .fh4-svg{height:clamp(176px,24vh,240px)}
 #${EPID} .fh4-svg{height:clamp(190px,25vh,246px)}
 #${EPID} .fe6-table{max-height:clamp(190px,25vh,246px)}
 #${PID} .fh4-foot,#${EPID} .fh4-foot{padding:6px 10px}
 #${PID} summary,#${EPID} summary{padding:7px 0}
 }
 @media(max-width:820px),(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px){#sec-focus #${NAV}{display:none!important}}
 html[data-mobile-foundation-v932860] #sec-focus #${NAV}{display:none!important}
 `;document.head.appendChild(s);
}
function updateModeNav(){
 const nav=$(NAV);if(!nav)return;
 const mode=evoActive?'evolution':active?'history':'current';
 nav.querySelectorAll('[data-f07-mode]').forEach(b=>{const v=String(b.dataset.f07Mode===mode);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);if(b.dataset.f07Mode!=='current'&&b.getAttribute('aria-expanded')!==v)b.setAttribute('aria-expanded',v);});
 const ex=nav.querySelector('.f07-export');ex.hidden=!evoActive&&!active;
 const btn=nav.querySelector('[data-f07-export]');btn.disabled=exportBusy||!(evoActive&&evoData||active&&complete);
 const badge=nav.querySelector('.f07-preview');if(badge){const t=active&&historyHorizon==='audit'?'Base conferida':'Prévia em homologação';if(badge.textContent!==t)badge.textContent=t;}
}
function syncModeNav(){
 const body=$('sec-focus-body');if(!body)return;
 let nav=$(NAV);
 if(!nav||nav.parentElement!==body){nav?.remove();nav=document.createElement('div');nav.id=NAV;nav.innerHTML=`<div class="f07-modes" role="group" aria-label="Visualização do Boletim Focus"><button id="${CID}" type="button" data-f07-mode="current" aria-pressed="true" aria-controls="focusGrid">Cenário atual</button><button id="${ID}" type="button" data-f07-mode="history" aria-pressed="false" aria-expanded="false" aria-controls="${PID}">Precisão histórica</button><button id="${EID}" type="button" data-f07-mode="evolution" aria-pressed="false" aria-expanded="false" aria-controls="${EPID}">Evolução das expectativas</button></div><div class="f07-export" hidden><span class="f07-preview">Prévia em homologação</span><span class="f07-feedback" role="status"></span><button type="button" data-f07-export disabled title="Baixar gráfico e informações em PNG">↓ Exportar imagem</button></div>`;
 nav.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;ev.preventDefault();ev.stopPropagation();if(b.hasAttribute('data-f07-export')){if(active)exportHistory();else exportEvolution();return;}const mode=b.dataset.f07Mode;if(mode==='current'){closeEvolution();closeHistory();}else if(mode==='history'&&!active)openHistory();else if(mode==='evolution'&&!evoActive)openEvolution();updateModeNav();});
 body.prepend(nav);}
 updateModeNav();
}
function exportHistory(){
 if(!active||!complete||exportBusy)return;
 const nav=$(NAV),status=nav?.querySelector('.f07-feedback'),btn=nav?.querySelector('[data-f07-export]');if(!status||!btn)return;
 exportBusy=true;btn.disabled=true;status.textContent='Gerando imagem…';
 try{
 const rows=selectedRows(),n=rows.length,key=indicator,horizon=historyHorizon,audit=horizon==='audit',errors=rows.map(r=>r.error),avg=errors.reduce((s,e)=>s+e,0)/n,mae=errors.reduce((s,e)=>s+Math.abs(e),0)/n,under=errors.filter(e=>e<0).length,over=errors.filter(e=>e>0).length;
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=900;const c=canvas.getContext('2d');if(!c)throw Error('Canvas indisponível');
 const white='#edf1fb',muted='#a6b0c9',card='#111827';
 function txt(t,x,y,size=20,color=white,weight=500,align='left'){c.fillStyle=color;c.font=weight+' '+size+'px Inter, Arial, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(String(t),x,y);}
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
 function ln(x,y,X,Y,color,w=1,dash=[]){c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=w;c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.setLineDash([]);}
 rect(0,0,1440,900,'#0c111d');
 txt('Radar Fundos / Boletim Focus',40,37,23,GOLD,700);txt(audit?'BASE CONFERIDA · EM HOMOLOGAÇÃO':'PRÉVIA EM HOMOLOGAÇÃO',1400,37,16,muted,600,'right');
 txt('Precisão histórica · '+indicatorName(),40,92,37,white,700);
 txt(rows[0].year+'–'+rows.at(-1).year+' · '+n+' anos encerrados · '+(audit?'Dezembro do ano anterior · base documental':horizon+' '+(horizon==='1'?'mês':'meses')+' de antecedência aproximada'),40,135,20,muted);
 const cards=[['ERRO MÉDIO ABSOLUTO',fmt(mae)+' p.p.','Distância média'],['VIÉS MÉDIO',signed(avg)+' p.p.','Focus − realizado'],['SUBESTIMOU',pct(under,n),under+' de '+n+' anos'],['SUPERESTIMOU',pct(over,n),over+' de '+n+' anos']];
 cards.forEach((a,i)=>{const x=40+i*343;rect(x,170,331,112,card);txt(a[0],x+13,190,15,muted,700);txt(a[1],x+13,229,34,i===0?GOLD:white,700);txt(a[2],x+13,262,16,muted);});
 const L=105,R=1370,T=340,B=680,hi=Math.max(6,Math.ceil(Math.max(...rows.flatMap(r=>[r.focus,r.actual]))/2)*2),lo=Math.min(0,Math.floor(Math.min(...rows.flatMap(r=>[r.focus,r.actual]))/2)*2),x=i=>L+(i+.5)*(R-L)/n,y=v=>B-(v-lo)/(hi-lo)*(B-T);
 for(let v=lo;v<=hi;v+=2){ln(L,y(v),R,y(v),GRID,1,[4,5]);txt(fmt(v,0)+'%',L-13,y(v),17,muted,500,'right');}
 txt('Focus',1130,310,20,GOLD,650);ln(1080,310,1115,310,GOLD,3,[5,4]);txt('Realizado',1280,310,20,BLUE,650);ln(1230,310,1265,310,BLUE,3);
 for(const [k,color,dash] of [['focus',GOLD,[7,5]],['actual',BLUE,[]]])rows.forEach((r,i)=>{if(i)ln(x(i-1),y(rows[i-1][k]),x(i),y(r[k]),color,3,dash);c.beginPath();c.fillStyle=color;c.arc(x(i),y(r[k]),4,0,Math.PI*2);c.fill();});
 rows.forEach((r,i)=>{if(n<=10||i%2===0||i===n-1)txt(r.year,x(i),B+26,17,muted,500,'center');});
 txt('Acertos exatos: '+(n-under-over)+' de '+n+' · Erro de até 1 p.p.: '+errors.filter(e=>Math.abs(e)<=1).length+' de '+n+' · 2026 em curso fora das métricas.',40,751,19,white,600);
 ln(40,789,1400,789,GRID);txt('Fonte: Sistema Expectativas de Mercado (BCB) · '+(audit?'base documental conferida em 17/12/2026.':'Guardião Macro v5.2 · base de 17/12/2026.'),40,822,17,muted);
 txt('Projeções de mercado, não garantias. '+(audit?'':'Amostra comum; medianas conferidas, metodologia em homologação.'),40,852,17,muted);
 canvas.toBlob(blob=>{try{if(!blob)throw Error('PNG indisponível');const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='radar-fundos-focus-precisao-'+key.toLowerCase()+'-'+horizon+'-'+rows[0].year+'-'+rows.at(-1).year+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Imagem gerada.';}catch(e){status.textContent='Falha ao gerar imagem.';}finally{exportBusy=false;updateModeNav();}},'image/png');
 }catch(e){status.textContent='Não foi possível gerar a imagem.';exportBusy=false;updateModeNav();console.error('[Focus F09]',e);}
}
function exportEvolution(){
 if(!evoActive||!evoData||exportBusy)return;
 const status=$(NAV)?.querySelector('.f07-feedback'),btn=$(NAV)?.querySelector('[data-f07-export]');
 if(!status||!btn)return;
 exportBusy=true;btn.disabled=true;status.textContent='Gerando imagem…';
 try{
 const {rows,all}=evoRows(),first=rows[0],last=rows.at(-1),actual=evoData.indicators[evoIndicator].actual[evoYear],closed=actual?.[1]==='fechado',name=evoIndicator==='SELIC'?'Meta Selic':'IPCA',isAnnual=evoMode==='annual',title=name+' de '+evoYear+' · evolução das projeções';
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=900;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível');
 const bg='#0c111d',card='#111827',white='#edf1fb',gold='#e8bb6a',muted='#a6b0c9',blue='#82b8dc',grid='#293342';
 function txt(t,x,y,size=20,color=white,weight=500,align='left'){ctx.fillStyle=color;ctx.font=weight+' '+size+'px Inter, Arial, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(t),x,y);}
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
 function ln(x,y,X,Y,c,w=1,dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();ctx.setLineDash([]);}
 rect(0,0,1440,900,bg);
 txt('Radar Fundos  /  Boletim Focus',40,37,23,gold,700);txt('PRÉVIA EM HOMOLOGAÇÃO',1400,37,18,muted,600,'right');
 txt(title,40,93,37,white,700);
 txt((isAnnual?'Projeções anuais · dezembro ou último registro':'Projeções mensais · último registro semanal de cada mês')+'  |  '+(evoIndicator==='SELIC'?'Meta de dezembro · % a.a.':'Inflação acumulada no ano · %'),40,135,20,muted);
 const amp=monthlyAmplitude(all),cards=[['PROJEÇÃO INICIAL',eFmt(first[1]),dateBR(first[0])],['PROJEÇÃO MAIS RECENTE',eFmt(last[1]),dateBR(last[0])],['REVISÃO ACUMULADA',signed(last[1]-first[1])+' p.p.','Última menos primeira'],['AMPLITUDE MENSAL',fmt(amp.span)+' p.p.','Mín. '+eFmt(amp.min)+' · Máx. '+eFmt(amp.max)]];
 cards.forEach((item,i)=>{const x=40+i*343;rect(x,170,331,113,card);txt(item[0],x+13,190,15,muted,700);txt(item[1],x+13,229,34,i===0?gold:white,700);txt(item[2],x+13,264,16,muted);});
 const vals=rows.map(r=>r[1]);if(closed)vals.push(actual[0]);const min=Math.min(...vals),max=Math.max(...vals),step=Math.max(.25,[.25,.5,1,2,5,10,20].find(s=>(max-min)/s<=5)||20),lo=Math.floor((min-step*.2)/step)*step,hi=Math.max(lo+step*2,Math.ceil((max+step*.2)/step)*step);
 const L=110,R=1370,T=345,B=715,start=Date.parse(first[0]),end=Date.parse(last[0]),x=r=>start===end?(L+R)/2:L+12+(Date.parse(r[0])-start)/(end-start)*(R-L-24),y=v=>B-(v-lo)/(hi-lo)*(B-T);
 txt('Focus',1280,314,20,gold,650);ln(1230,314,1262,314,gold,4);if(closed){txt('Realizado',1040,314,20,blue,650);ln(990,314,1022,314,blue,3,[6,5]);}
 for(let v=lo;v<=hi+1e-7;v+=step){ln(L,y(v),R,y(v),grid,1,[4,5]);txt(fmt(v,step<1?2:0)+'%',L-13,y(v),17,muted,500,'right');}
 if(closed)ln(L,y(actual[0]),R,y(actual[0]),blue,2,[9,7]);
 rows.forEach((r,i)=>{const prev=rows[i-1];if(prev&&Date.parse(r[0])-Date.parse(prev[0])<=(isAnnual?400:65)*86400000)ln(x(prev),y(prev[1]),x(r),y(r[1]),gold,4);});
 let previous=-Infinity;
 rows.forEach((r,i)=>{const cx=x(r),cy=y(r[1]);ctx.beginPath();ctx.fillStyle=gold;ctx.arc(cx,cy,isAnnual?5:3,0,Math.PI*2);ctx.fill();if(isAnnual){txt(eFmt(r[1]),cx,Math.max(T+12,cy-18),19,gold,650,'center');txt(dateBR(r[0]),cx,B+28,17,muted,500,'center');}else if((i===0||cx-previous>130)&&R-cx>50||i===rows.length-1&&cx-previous>60){txt(r[0].slice(5,7)+'/'+r[0].slice(0,4),cx,B+28,17,muted,500,'center');previous=cx;}});
 const actualText=eq('actual').textContent;txt(actualText,40,765,20,closed?blue:white,600);const timing=evoIndicator==='SELIC'?decisionInfo(evoYear,all):null;if(timing)txt('Copom: '+dateBR(timing.c.data)+' · '+eFmt(timing.c.meta)+' · última observação: '+timing.relation,40,790,16,muted);
 ln(40,810,1400,810,grid,1);
 txt('Fonte: Sistema Expectativas de Mercado (BCB) · Guardião Macro v5.2 · base de 17/12/2026.',40,839,17,muted);
 txt('Medianas agregadas; projeções de mercado, não garantias. Amplitude das medianas mensais.',40,868,17,muted);
 canvas.toBlob(blob=>{if(!blob){status.textContent='Falha ao gerar imagem.';exportBusy=false;updateModeNav();return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='radar-fundos-focus-'+evoIndicator.toLowerCase()+'-'+evoYear+'-'+(isAnnual?'anual':'mensal')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Imagem gerada.';exportBusy=false;updateModeNav();},'image/png');
 }catch(e){status.textContent='Não foi possível gerar a imagem.';exportBusy=false;updateModeNav();console.error('[Focus export F07]',e);}
}

function sync(){
 pending=false;
 if(!desktopActive()){
  closeEvolution();closeHistory();$(NAV)?.remove();$(EID)?.remove();$(ID)?.remove();
  const ep=$(EPID);if(ep){evoResize?.disconnect();evoResize=null;ep.remove();}
  const p=$(PID);if(p){resizeObserver?.disconnect();resizeObserver=null;p.remove();}return;
 }
 const header=document.querySelector('#sec-focus .focus-header-actions-v932813');if(!header)return;
 installStyles();evoStyles();navStyle();syncModeNav();
 if(active||evoActive)hideScenario();
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(sync);}}
function init(){
 sync();
 const sec=$('sec-focus');if(sec&&window.MutationObserver)new MutationObserver(schedule).observe(sec,{subtree:true,childList:true});
 if(window.MutationObserver)new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-d06-desktop','data-mobile-foundation-v932860']});
 for(const mq of [desktop,coarse]){if(mq.addEventListener)mq.addEventListener('change',schedule);else mq.addListener(schedule);}
 window.addEventListener('hashchange',()=>{if(location.hash!=='#focus'){closeEvolution();closeHistory();}schedule();});
 window.addEventListener('pageshow',schedule);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

