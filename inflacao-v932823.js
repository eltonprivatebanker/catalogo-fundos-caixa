/* V932.8.23 — inflação: layout, eixo civil compartilhado e rótulos sem colisão; fontes preservadas. */
(function(){
'use strict';
function monthIndex(key){const m=String(key||'').match(/^(\d{4})-(0[1-9]|1[0-2])(?:-|$)/);return m?Number(m[1])*12+Number(m[2])-1:null;}
function monthKey(i){return Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0');}
function valueOf(v){if(v===null||v===undefined||String(v).trim()==='')return null;let n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null;}
function monthlyMap(rows){let map=new Map();for(const x of rows||[]){let i=monthIndex(x.key||x.DataReferencia||'');if(i===null){let d=x._dt;if(d instanceof Date&&!isNaN(d.getTime()))i=d.getFullYear()*12+d.getMonth();else{let f=String(x.data||'').match(/^\d{2}\/(\d{2})\/(\d{4})$/);if(f)i=Number(f[2])*12+Number(f[1])-1;}}let v=valueOf(x.valor);if(i!==null&&v!==null)map.set(i,v);}return map;}
function seriesMeta(rows,monthly,range,sharedEnd){const official=new Map();for(const x of rows||[]){let i=monthIndex(x.DataReferencia),v=valueOf(x.Inflacao12Meses);if(i!==null&&v!==null)official.set(i,v);}
const mon=monthlyMap(monthly);const keys=[...official.keys(),...mon.keys()];if(!keys.length)return [];const end=Number.isFinite(sharedEnd)?Math.max(sharedEnd,...keys):Math.max(...keys),n=[12,24,36].includes(Number(range))?Number(range):12;return Array.from({length:n},(_,j)=>{const i=end-n+1+j;if(official.has(i))return {i,v:official.get(i),source:'publicado'};let prod=1;for(let k=i-11;k<=i;k++){if(!mon.has(k))return {i,v:null,source:'indisponível'};prod*=1+mon.get(k)/100;}return {i,v:(prod-1)*100,source:'calculado'};});}
const months=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const label=i=>months[i%12]+'/'+String(Math.floor(i/12)).slice(-2);
const pct=(v,plus=false)=>v===null?'—':(plus&&v>0?'+':'')+v.toFixed(2).replace('.',',')+'%';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const by=id=>document.getElementById(id);
const state=()=>window.__ECON_DASH_STATE_V378__;
function sharedEnd(monthly,meta){const keys=[...monthlyMap(monthly).keys()];for(const r of meta||[]){const i=monthIndex(r.DataReferencia);if(i!==null&&valueOf(r.Inflacao12Meses)!==null)keys.push(i);}return keys.length?Math.max(...keys):null;}
const H=240,R=25,T=24,B=28,PH=H-T-B;
let L=50,W=640,PW=W-L-R;
const mobileInflationV9328136=()=>window.matchMedia('(max-width:820px)').matches&&document.documentElement.matches('[data-v875-view="mercado"][data-v875-market="juros"]');
const chartInputs=new Map(),chartWidths=new Map();
function chartWidth(el){
  if(!window.matchMedia('(min-width:1250px)').matches||!document.documentElement.matches('[data-v875-view="mercado"][data-v875-market="juros"]'))return 640;
  const width=el.clientWidth;
  if(!width)return 640;
  const height=Math.max(190,Math.min(window.innerWidth*.13,230));
  return Math.max(420,Math.min(1200,Math.round(width*H/height)));
}
function chartGeometry(el,id,rows,range,render){
  W=chartWidth(el);L=mobileInflationV9328136()?76:50;PW=W-L-R;
  chartInputs.set(id,{rows,range,render});
  chartWidths.set(id,W+'|'+L);
}
function niceStep(span){let raw=span/5,mag=Math.pow(10,Math.floor(Math.log10(raw||1)));return [1,2,2.5,5,10].map(x=>x*mag).find(x=>x>=raw)||10*mag;}
function chartBounds(values,meta){let lo=Math.min(...values,meta?1.5:0),hi=Math.max(...values,meta?4.5:0);if(lo===hi){lo-=.2;hi+=.2;}const step=niceStep(hi-lo);lo=Math.floor(lo/step)*step;hi=Math.ceil(hi/step)*step;if(meta){lo=Math.min(lo,1.5);hi=Math.max(hi,4.5);if(hi===4.5)hi+=step;}return {lo,hi,step};}
function grid(bounds,y){let out='';for(let v=Math.ceil((bounds.lo-1e-8)/bounds.step)*bounds.step;v<=bounds.hi+1e-8;v+=bounds.step){let z=Math.abs(v)<1e-8;out+='<line class="'+(z?'iv-zero':'iv-grid')+'" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'"/><text class="iv-axis" x="'+(L-8)+'" y="'+(y(v)+4)+'" text-anchor="end">'+pct(z?0:v)+'</text>';}return out;}
function labelIndexes(n){const step=Math.max(1,Math.ceil(n/6));const result=[];for(let i=n-1;i>=0;i-=step)result.unshift(i);return result;}
function labels(data,x){const indexes=new Set(labelIndexes(data.length));return data.map((d,i)=>indexes.has(i)?'<text class="iv-axis" x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(label(d.i))+'</text>':'').join('');}
function directLabel(v,upper,data,x,y){
  const name=(upper==='lower'?'Piso ':upper?'Teto ':'Meta ')+pct(v), width=mobileInflationV9328136()?104:86, lineY=y(v);
  const candidates=[.78,.62,.90,.46,.30].map(f=>Math.max(L+width/2,Math.min(W-R-width/2,L+PW*f)));
  let best=null;
  for(const cx of candidates){
    for(const offset of [-8,15,-20,27,-32,39]){
      const yy=lineY+offset;if(yy<T+9||yy>H-B-3)continue;
      const top=yy-12,bottom=yy+4,left=cx-width/2-5,right=cx+width/2+5;
      let clear=true;
      for(let k=0;k<data.length;k++){
        const a=data[k];if(a.v===null)continue;
        const xx=x(k),ay=y(a.v);
        if(xx>=left&&xx<=right&&ay>=top-4&&ay<=bottom+4){clear=false;break;}
        const b=data[k+1];if(!b||b.v===null)continue;
        const nx=x(k+1);if(nx<left||xx>right)continue;
        const y1=ay+(y(b.v)-ay)*(Math.max(xx,left)-xx)/(nx-xx),y2=ay+(y(b.v)-ay)*(Math.min(nx,right)-xx)/(nx-xx);
        if(Math.max(y1,y2)>=top&&Math.min(y1,y2)<=bottom){clear=false;break;}
      }
      if(clear){const score=Math.abs(offset)+Math.abs(cx-(L+PW*.78))*.06;if(!best||score<best.score)best={cx,yy,score};}
    }
  }
  if(upper==='lower'&&!best)return '';
  const pos=best||{cx:candidates[0],yy:Math.max(T+9,lineY-8)};
  return '<text class="iv-direct-label '+(upper==='lower'?'iv-lower-label':upper?'iv-upper-label':'iv-target-label')+'" x="'+pos.cx+'" y="'+pos.yy+'" text-anchor="middle">'+esc(name)+'</text>';
}
function svg(content,title){return '<svg class="iv-chart" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+esc(title)+'">'+content+'</svg>';}
function chartNote(data,extra,kind){
  const n=data.filter(d=>d.v!==null).length;
  const detail=by(kind==='monthly'?'ivMonthlyAuditV932819':'ivMetaAuditV932819');
  if(detail)detail.textContent=label(data[0].i)+' – '+label(data.at(-1).i)+' · '+n+'/'+data.length+' meses'+(extra?' · '+extra:'');
  return n<data.length?'<div class="iv-caption iv-data-warning">Histórico parcial: '+n+' de '+data.length+' meses disponíveis.</div>':'';
}
function renderMonthly(id,rows,range){const el=by(id);if(!el)return;chartGeometry(el,id,rows,range,renderMonthly);const map=monthlyMap([...(rows||[]),...(state()?.mercado?.cards?.ipca?.historico||[])]);if(!map.size)return window.__ivOldBars(id,rows,range);const end=sharedEnd([...(rows||[]),...(state()?.mercado?.cards?.ipca?.historico||[])],state()?.metaNorm)||Math.max(...map.keys()),n=[12,24,36].includes(Number(range))?Number(range):12;const data=Array.from({length:n},(_,j)=>{let i=end-n+1+j;return {i,v:map.has(i)?map.get(i):null};});const bounds=chartBounds(data.filter(d=>d.v!==null).map(d=>d.v),false),y=v=>T+(bounds.hi-v)/(bounds.hi-bounds.lo)*PH,x=i=>L+(i+.5)*PW/n,zero=y(0),bw=PW/n*.7;let bars=data.map((d,i)=>{if(d.v===null)return '';const yy=y(d.v),height=Math.abs(yy-zero),last=d.i===Math.max(...map.keys());return '<rect class="iv-bar'+(last?' iv-latest':'')+'" x="'+(x(i)-bw/2)+'" y="'+(height<1?zero-.5:Math.min(zero,yy))+'" width="'+bw+'" height="'+Math.max(1,height)+'" rx="2"><title>'+esc(label(d.i)+' · '+pct(d.v,true))+'</title></rect>';}).join('');el.innerHTML=svg(grid(bounds,y)+bars+labels(data,x,true),'Inflação mensal, '+label(data[0].i)+' a '+label(data.at(-1).i))+chartNote(data,'IBGE · série mensal','monthly');if(typeof window.econSetTextV378==='function')window.econSetTextV378('ipcaDashRangeLabelV378',n+' meses');}
function parameters(){const b=by('mobileIpcaMetaV400')?.querySelectorAll('.econ-meta-band-v378 .econ-meta-item-v680 b');const p=Array.from(b||[]).map(x=>valueOf(x.textContent.replace('%','')));return p.length===3&&p.every(x=>x!==null)?p:[1.5,3,4.5];}
// R321 — mobile: two halves of one tolerance interval, using the existing meta parameters.
const toleranceDelta=(value)=>value.toFixed(2).replace('.',',')+' p.p.';
function toleranceLegend(p,withValues){
  const [lower,target,upper]=p;
  return '<div class="iv321-legend'+(withValues?' iv321-values':'')+'" aria-label="Faixa de tolerância, '+esc(pct(lower)+' a '+pct(upper))+'">'+
    '<span><i class="iv321-swatch iv321-lower"></i><span>'+ (withValues?'Piso <b>'+pct(lower)+'</b>':'Faixa inferior')+'<small>−'+toleranceDelta(target-lower)+'</small></span></span>'+
    (withValues?'<span class="iv321-center"><span>Meta <b>'+pct(target)+'</b></span></span>':'')+
    '<span><i class="iv321-swatch iv321-upper"></i><span>'+(withValues?'Teto <b>'+pct(upper)+'</b>':'Faixa superior')+'<small>+'+toleranceDelta(upper-target)+'</small></span></span></div>';
}
function toleranceGauge(p,v,pos){
  const [lower,target,upper]=p;
  const band=(a,b,kind)=>'<span class="iv321-gauge-band iv321-'+kind+'" style="left:'+pos(a)+'%;width:'+(pos(b)-pos(a))+'%"></span>';
  const tick=(n,kind)=>'<i class="iv321-tick iv321-'+kind+'" style="left:'+pos(n)+'%"></i>';
  return '<div class="iv321-gauge-track" role="img" aria-label="'+esc('IPCA em 12 meses '+pct(v)+'; piso '+pct(lower)+'; meta '+pct(target)+'; teto '+pct(upper))+'">'+
    band(lower,target,'lower')+band(target,upper,'upper')+tick(lower,'limit')+tick(target,'target')+tick(upper,'limit')+
    '<i class="iv321-marker" style="left:'+pos(v)+'%" title="'+pct(v)+'"></i></div>'+toleranceLegend(p,true);
}
function gauge(latest,p){const el=by('ivMetaGaugeV932811');if(!el)return;if(!latest||latest.v===null){el.innerHTML='<span class="iv-caption">Situação: aguardando série acumulada.</span>';return;}const [lower,target,upper]=p,v=latest.v,lo=Math.min(0,Math.floor(v-0.5)),hi=Math.max(6,Math.ceil(v+.5),upper+1),pos=x=>Math.max(0,Math.min(100,(x-lo)/(hi-lo)*100));const status=v>upper+.0001?'above':v<lower-.0001?'below':'within';const diff=status==='above'?v-upper:status==='below'?lower-v:Math.abs(v-target);const delta=diff.toFixed(2).replace('.',',')+' p.p.';const message=status==='above'?'Acima do teto da meta (+'+delta+')':status==='below'?'Abaixo do piso da meta (−'+delta+')':diff<.005?'Na meta central':'Dentro da faixa de tolerância';const card=by('mobileIpcaMetaV400');card.dataset.ivStatus=status;const current=card.querySelector('[data-v860-meta-current]'),goal=card.querySelector('[data-v860-meta-target]');if(current)current.textContent=pct(v,true);if(goal)goal.textContent=pct(target);el.innerHTML=mobileInflationV9328136()?toleranceGauge(p,v,pos)+'<div class="iv-gauge-message">'+esc(message)+'</div>':'<div class="iv-gauge-track"><span class="iv-gauge-band" style="left:'+pos(lower)+'%;width:'+(pos(upper)-pos(lower))+'%"></span><i class="iv-gauge-target" style="left:'+pos(target)+'%"></i><i class="iv-gauge-marker" style="left:'+pos(v)+'%" title="'+pct(v)+'"></i></div><div class="iv-gauge-labels"><span style="left:'+pos(lower)+'%">'+pct(lower)+'</span><span style="left:'+pos(target)+'%">Meta '+pct(target)+'</span><span style="left:'+pos(upper)+'%">'+pct(upper)+'</span></div><div class="iv-gauge-message">'+esc(message)+'</div>';const upperEl=by('ivMetaUpperV932811');if(upperEl)upperEl.textContent=pct(upper);}
function renderMeta(id,rows,range){const el=by(id);if(!el)return;chartGeometry(el,id,rows,range,renderMeta);const st=state();const monthly=[...(st?.ipcaNorm||[]),...(st?.mercado?.cards?.ipca?.historico||[])];const data=seriesMeta(rows,monthly,range,sharedEnd(monthly,rows));const valid=data.filter(d=>d.v!==null);if(valid.length<2){gauge(valid.at(-1),parameters());return window.__ivOldMeta(id,rows,range);}
const p=parameters(),[lower,target,upper]=p,bounds=chartBounds(valid.map(d=>d.v).concat(p),true),y=v=>T+(bounds.hi-v)/(bounds.hi-bounds.lo)*PH,x=i=>L+(i+.5)*PW/data.length;const mobile=mobileInflationV9328136();const band=(a,b,kind)=>'<rect class="iv321-chart-band iv321-'+kind+'" x="'+L+'" y="'+y(b)+'" width="'+PW+'" height="'+(y(a)-y(b))+'"/>';let marks=(mobile?band(lower,target,'lower')+band(target,upper,'upper'):'<rect class="iv-band" x="'+L+'" y="'+y(upper)+'" width="'+PW+'" height="'+(y(lower)-y(upper))+'"/>')+grid(bounds,y);for(const v of p){const kind=v===target?(mobile?'iv321-target-line':'iv-target'):v===upper?'iv-limit iv-upper-line':'iv-limit iv-lower-line';marks+='<line class="'+kind+'" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v)+'" y2="'+y(v)+'"/>';}let run=[];const flush=()=>{if(run.length>1)marks+='<polyline class="iv-series" points="'+run.join(' ')+'"/>';run=[];};data.forEach((d,i)=>{if(d.v===null)flush();else run.push(x(i)+','+y(d.v));});flush();data.forEach((d,i)=>{if(d.v===null)return;let last=d===valid.at(-1),cls=last?'iv-dot iv-end '+(d.v>upper?'iv-above':d.v<lower?'iv-below':'iv-within'):'iv-dot'+(d.source==='calculado'?' iv-derived':'');marks+='<circle '+(mobile&&last&&(d.v>upper||d.v<lower)?'style="fill:var(--radar-negative)!important;stroke:var(--radar-surface)!important" ':'')+'class="'+cls+'" cx="'+x(i)+'" cy="'+y(d.v)+'" r="'+(last?4.5:2.8)+'"><title>'+esc(label(d.i)+' · '+pct(d.v)+(d.source==='calculado'?' · calculado com 12 IPCA mensais':' · série publicada'))+'</title></circle>';});marks+=directLabel(upper,true,data,x,y)+directLabel(target,false,data,x,y);if(mobileInflationV9328136())marks+=directLabel(lower,'lower',data,x,y);const last=valid.at(-1),count=data.filter(d=>d.source==='calculado').length;el.innerHTML=svg(marks+labels(data,x),'IPCA acumulado em 12 meses e faixa de tolerância')+(mobile?toleranceLegend(p,false):'')+'<strong class="econ-meta-legend-current-v680" hidden>Atual · '+pct(last.v,true)+'</strong>'+chartNote(data,count?count+' meses calculados por composição do IPCA mensal':'Série publicada','meta');gauge(last,p);if(data[0].i<2025*12)el.insertAdjacentHTML('beforeend','<div class="iv-caption">Meta e faixa vigentes como referência visual; antes de jan/2025 o regime era anual.</div>');}
if(typeof window.econRenderIpcaBarsV378!=='function'||typeof window.econRenderMetaVersusMetaV379!=='function')return;
window.__ivOldBars=window.econRenderIpcaBarsV378;window.__ivOldMeta=window.econRenderMetaVersusMetaV379;
window.econRenderIpcaBarsV378=renderMonthly;window.econRenderMetaVersusMetaV379=renderMeta;
document.documentElement.classList.add('v932811-inflation');
const st=state();if(st?.ipcaNorm?.length)renderMonthly('econSparkIpcaV367',st.ipcaNorm,st.range.ipca);if(st?.metaNorm?.length)renderMeta('econSparkMetaV367',st.metaNorm,st.range.meta);
// V932.8.59: apenas geometria do SVG, sem alterar dados, recortes ou cálculos.
let resizeQueued=false;
function refreshGeometry(){
  resizeQueued=false;
  if(!document.documentElement.matches('[data-v875-view="mercado"][data-v875-market="juros"]'))return;
  for(const [id,input] of chartInputs){
    const el=by(id);if(!el||!el.clientWidth||!el.querySelector('.iv-chart'))continue;
    if((chartWidth(el)+'|'+(mobileInflationV9328136()?76:50))!==chartWidths.get(id))input.render(id,input.rows,input.range);
  }
}
function scheduleGeometry(){if(!resizeQueued){resizeQueued=true;requestAnimationFrame(refreshGeometry);}}
if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(scheduleGeometry);
  ['econSparkIpcaV367','econSparkMetaV367'].forEach(id=>{const el=by(id);if(el)observer.observe(el);});
}
window.addEventListener('resize',scheduleGeometry,{passive:true});
if(typeof MutationObserver==='function')new MutationObserver(scheduleGeometry).observe(document.documentElement,{attributes:true,attributeFilter:['data-v875-view','data-v875-market']});
})();