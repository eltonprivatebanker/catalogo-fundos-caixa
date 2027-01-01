const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('mobile-foundation-v932860.css','utf8');
const script=html.match(/<script id="mobile-ranking-ui-v932887">([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
class E{
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.dataset={};this._text='';}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent||'').join('');}
 append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this._text='';this.children=nodes;}
 setAttribute(k,v){this.attributes[k]=String(v);}addEventListener(k,f){this[k==='close'?'closeEvent':k]=f;}
 showModal(){this.open=true;}close(){this.open=false;this['closeEvent']?.();}
 get childElementCount(){return this.children.length;}
}
const results=new E('section'),high=new E('div');
const ui=vm.createContext({document:{createElement:t=>new E(t)},window:{__radarMobileFundNameR300:s=>s},matchMedia:()=>({matches:true}),results,high,state:null,visibleCount:10});
const extract=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
vm.runInContext(extract(script,'const defaults=','const cats=')+'\n'+extract(script,'const categoryNames=','function change()')+'\n'+extract(script,'function render(snapshot)','function release()'),ui);
ui.state=vm.runInContext('state',ui);
assert.equal(ui.state.period,'12m');assert.equal(ui.state.view,'geral');
const rows=[['A','ACOES',12],['B','RENDA FIXA',8],['C','ACOES',-6],['D','MULTIMERCADO',-9]].map(([Fundo,Categoria,value])=>({row:{Fundo,Categoria},value}));
const snap=(r)=>({loaded:true,invalid:false,total:r.length,rows:r,period:ui.state.period,eligibleTotal:4,excluded:0,referenceDate:'2026-12-24',best:rows[0],worst:rows[3]});
const find=(n,test)=>[...(test(n)?[n]:[]),...n.children.flatMap(x=>typeof x==='object'?find(x,test):[])];
for(const period of ['mes','ano','12m'])for(const [view,title,data,count] of [['geral','Ranking geral',rows,'4 fundos elegíveis'],['lideres','Líderes por categoria',[rows[0],rows[1],rows[3]],'3 categorias'],['negativos','Maiores quedas',[rows[3],rows[2]],'2 fundos com retorno negativo']]){
 Object.assign(ui.state,{period,view});ui.render(snap(data));assert.equal(results.children[0].children[0].textContent,title);assert.match(results.children[0].textContent,new RegExp(count));
 assert.deepEqual(results.children[1].children.map(c=>c.textContent),['Fundo','Retorno','% CDI']);
 assert.equal(find(results,n=>n.className==='mr-row').length,data.length);
 const positions=find(results,n=>n.className==='mr-pos');
 assert.equal(positions.length,data.length);
 for(let i=0;i<positions.length;i++){const n=positions[i];assert.equal(n.attributes['aria-label'],(i+1)+'º '+(view==='lideres'?'entre os líderes':'lugar'));if(view!=='geral'||i>=3)assert.equal(n.textContent,(i+1)+'º');}
 assert.equal(find(results,n=>n.className==='mr-pos'&&!!n.innerHTML).length,view==='geral'?3:0);
 const method=find(results,n=>n.className==='r194-eligibility')[0],info=find(results,n=>n.className==='r195-eligibility-btn')[0],footer=find(results,n=>n.className==='mr-footer').at(-1);
 const sheet=find(results,n=>n.className==='r409-method-sheet')[0];
 assert.ok(!sheet.open);assert.equal(info.attributes['aria-expanded'],'false');assert.match(results.children[0].textContent,/Data-base: 24\/12\/2026/);assert.match(method.textContent,/não é perda adicional/);assert.match(method.textContent,/Fonte: CVM/);
 assert.doesNotMatch(footer.textContent,/% CDI =/);assert.match(footer.textContent,/Rentabilidade passada/);
 info.click();assert.equal(sheet.open,true);assert.equal(info.attributes['aria-expanded'],'true');sheet.close();assert.equal(sheet.open,false);assert.equal(info.attributes['aria-expanded'],'false');
}
ui.state.view='geral';ui.visibleCount=120;ui.render(snap(Array.from({length:105},(_,i)=>({row:{Fundo:'Fundo '+(i+1),Categoria:'ACOES'},value:105-i}))));
 assert.equal(find(results,n=>n.className==='mr-pos').at(-1).textContent,'105º');
 ui.visibleCount=10;
 ui.state.view='negativos';ui.render(snap([]));assert.match(results.textContent,/Nenhum fundo com retorno negativo/);
assert.match(script,/\['lideres','Por categoria'\]/);assert.match(script,/state\.view=view;state\.period=period/);
assert.equal((html.match(/mobile-foundation-v932860\.css\?v=R409/g)||[]).length,2);
const layer=extract(css,'@layer radarMobileRankingR337','/* R338');
assert.match(layer,/@media\(max-width:820px\)/);assert.match(layer,/font-variant-numeric:tabular-nums/);assert.match(layer,/grid-template-columns:26px minmax\(0,1fr\) var\(--mds-rank-return\) var\(--mds-rank-cdi\)/);assert.doesNotMatch(layer,/data-mr894-view="lideres"/);
assert.match(layer,/min-height:44px/);assert(!/#(?:[0-9a-f]{6})\b/i.test(layer));
const theme=fs.readFileSync('mobile-foundation-r306.js','utf8');for(const preset of ['original','modern','private','caixa','classic'])assert.match(theme,new RegExp(preset+':\\{base:'));
console.log('PASS: 3 visões × 3 períodos, títulos, contagem, medalhas, colunas, estado vazio, reset, 5 presets, escopo CSS mobile.');
// Execute the real snapshot adapter and the real sorting/category/eligibility code with representative rows.
const core=fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8');
const finance=vm.createContext({window:{matchMedia:()=>({matches:true}),__mobileExclusionsV9328117:{allow:(r,s)=>!(s.mono&&r.mono)}},allRows:rows.map(({row,value})=>({...row,ret:value,mono:row.Fundo==='C'})).concat([{Fundo:'Sem histórico',Categoria:'ACOES',ret:null}]),v93295Preview:null,campoPorPeriodo:()=> 'ret',rankAmountV932815:()=>null,rankFeeV932815:()=>null,temDados:()=>true,universeOkV685:()=>true,categoryOkV685:(r,c)=>!c.length||c.includes(r.Categoria),rankExtraMatchesV932815:()=>true,rankStrategyV932815:()=>'',finite:v=>v===null||v===undefined?null:Number(v),parseRankingDateV685:()=>null,rankingBaseDateV685:()=>new Date(2026,11,24),matchMedia:q=>({matches:false})});
vm.runInContext(extract(core,'function r405MobileRankReference','function v93295RankRows')+extract(core,'  function rankingPeriodEligibleV685','  let rankAudience')+extract(core,'  function sortedRows(rows, campo, asc)','  function syncControls(periodo)')+extract(core,'  window.__rankingMobileSnapshotV932887 = function','  window.__renderRankingsV562'),finance);
const get=(view,more={})=>finance.window.__rankingMobileSnapshotV932887({period:'12m',view,mobilePresentationV894:true,...more});
assert.deepEqual(Array.from(get('geral').rows,x=>x.value),[12,8,-6,-9]);assert.equal(get('geral').excluded,1);
assert.deepEqual(Array.from(get('lideres').rows,x=>x.value),[12,8,-9]);assert.deepEqual(Array.from(get('negativos').rows,x=>x.value),[-9,-6]);assert.equal(get('negativos').eligibleTotal,4);
assert.equal(get('negativos',{mono:true}).total,1);assert.equal(get('geral',{categories:['ACOES']}).total,2);
assert.equal(get('geral').period,'12m');
console.log('PASS: adapter real, ordenação, um líder por categoria, perdas estritamente negativas, exclusão, denominador e filtro.');
