const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('mobile-catalog-v932862.js','utf8');
const fn=(a,b)=>src.slice(src.indexOf('function '+a+'('),src.indexOf(b,src.indexOf('function '+a+'(')));
class E {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.attributes={};this.dataset={};this.listeners={};this.hidden=false;this.disabled=false;this.isConnected=true;this.textContent='';this.value='';this._writes=0;this.style={setProperty(){},removeProperty(){}};}
 setAttribute(k,v){this._writes++;this.attributes[k]=String(v);if(k==='placeholder')this.placeholder=String(v);}
 getAttribute(k){return this.attributes[k]??null;}
 removeAttribute(k){delete this.attributes[k];}
 toggleAttribute(k,v){if(v)this.setAttribute(k,'');else this.removeAttribute(k);}
 append(...nodes){this.children.push(...nodes);nodes.forEach(n=>n.parent=this);}
 before(n){this.parent.append(n);}
 after(n){this.parent.append(n);}
 closest(){return this.parent;}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 addEventListener(k,f){this.listeners[k]=f;}
 contains(n){return this===n||this.children.some(x=>x.contains?.(n));}
 focus(){}
 get options(){return this.children;}
 get selectedOptions(){return this.children.filter(x=>x.value===this.value);}
 querySelector(tag){return this.children.find(x=>x.tagName===tag)||null;}
 querySelectorAll(){return this.children.filter(x=>x.tagName==='button'&&!x.disabled);}
}
const footer=new E(),native=new E(),result=new E(),input=new E();footer.append(native,result);input.setAttribute('placeholder','Original desktop');input.setAttribute('aria-label','Busca original');const map={pageBtns:native,resultInfo:result,searchInput:input};
const ctx=vm.createContext({document:{createElement:t=>new E(t),activeElement:null},$:k=>map[k],Option:function(text,v){let n=new E('option');n.value=v;n.textContent=text;return n;},root:{dataset:{r332CatalogData:'ready'}},mc870Pager:null,mc121PageControl:null,mc121Sizes:{cards:[5,10,25],lista:[5,10,25,50,100,9999]},mc121Prefs:{cards:5,lista:5},mc120Mode:'cards',mc120Storage:'test',localStorage:{setItem(){}},filtered:Array(193).fill({}),currentPage:1,perPage:5,copyOriginals:new Map(),active:()=>true,window:{changeFundPageV168(){}},mc156ChangePage:n=>ctx.nav=n,mc868Open:(s,b,t)=>ctx.opened=t,mc121UseSize:()=>{ctx.applied=ctx.mc121Prefs[ctx.mc120Mode]},schedule:()=>{},mobileCopy:(el,v)=>el.textContent=v});
ctx.r373Active=()=>false;vm.runInContext(fn('r380AllHours','function mc121UseSize')+fn('mc120SetAttr','function mc120Mount')+fn('mc121PageSync','try{if(localStorage')+fn('mc870SyncPagination','// R322:'),ctx);
function sync(n,size=5,p=1,ready='ready'){ctx.filtered=Array(n).fill({});ctx.perPage=size;ctx.currentPage=p;ctx.root.dataset.r332CatalogData=ready;result.textContent='Resultado: '+n+' fundos encontrados · exibindo 1–'+Math.min(n,size);ctx.mc870SyncPagination();ctx.mc121PageSync();}
sync(193);assert.equal(footer.getAttribute('data-r345-pagination'),'multi');assert.equal(ctx.mc870Pager.children.length,5);assert.equal(ctx.mc870Pager.children[0].disabled,true);assert.equal(ctx.mc870Pager.children[2].textContent,'Página 1 de 39');ctx.mc870Pager.children[3].listeners.click({stopPropagation(){},detail:1});assert.equal(ctx.nav,2);
sync(193,5,39);assert.equal(ctx.mc870Pager.children[4].disabled,true);
sync(1);assert.equal(footer.getAttribute('data-r345-pagination'),'none');assert.equal(ctx.mc870Pager.hidden,true);assert.equal(ctx.mc870Pager.children.length,0);
sync(0);assert.equal(footer.getAttribute('data-r345-pagination'),'none');
sync(3);assert.equal(footer.getAttribute('data-r345-pagination'),'single');assert.equal(footer.getAttribute('data-r345-top'),'hide');assert.equal(ctx.mc870Pager.hidden,true);
sync(193,9999);assert.equal(footer.getAttribute('data-r345-pagination'),'single');assert.equal(footer.getAttribute('data-r345-top'),'show');
sync(193,5,1,'loading');assert.equal(footer.getAttribute('data-r345-pagination'),'none');
sync(193);assert.equal(ctx.mc121PageControl.querySelector('button').textContent,'5');const sel=ctx.mc121PageControl.querySelector('select');ctx.mc121PageControl.querySelector('button').listeners.click({stopPropagation(){}});assert.equal(ctx.opened,'Fundos por página');sel.value='10';sel.listeners.change();assert.equal(ctx.applied,10);ctx.mc121PageSync();assert.equal(ctx.mc121PageControl.querySelector('button').textContent,'10');
ctx.mc120Mode='lista';ctx.mc121PageSync();assert.deepEqual(sel.options.map(o=>o.value),['5','10','25','50','100','9999']);assert.equal(sel.value,'5');
ctx.mc137SearchCopy();assert.equal(input.placeholder,'Nome, SIART, CNPJ ou benchmark');const writes=input._writes;for(let i=0;i<50;i++)ctx.mc137SearchCopy();assert.equal(input._writes,writes);ctx.mc137SearchRestore();assert.equal(input.placeholder,'Original desktop');assert.equal(input.getAttribute('aria-label'),'Busca original');
assert.doesNotMatch(src,/mc119QuickExclusion/);assert.match(src,/Fundos monoação/);assert.match(src,/FMP \/ FGTS/);assert.match(src,/mc121Prefs=\{cards:5,lista:5\}/);
for(const path of ['app-v932-8-31-executive.js','app-previa-financeira-v932-9-5.js']){const s=fs.readFileSync(path,'utf8');assert.match(s,/perPage=5;/);assert.match(s,/dataset\.v875View!=='catalogo' && search\.placeholder!==/);assert.match(s.slice(s.indexOf('function desktopSearchStableV697'),s.indexOf('function desktopSearchStableV697')+500),/min-width: 821px/);}
const html=fs.readFileSync('index.html','utf8');assert.equal((html.match(/mobile-catalog-v932862\.js\?v=R383/g)||[]).length,2);assert.equal((html.match(/mobile-catalog-v932862\.css\?v=R351/g)||[]).length,2);assert(html.includes('D30.3c-DPERF1-D55-desktop-themes-e3-r5'));assert(html.includes('D28-desktop-themes-e3-r5'));assert.match(html,/app-previa-financeira-v932-9-5\.js\?v=R\d+/);
console.log('PASS: paginação (193/3/1/0, primeira/última, loading/Todos), seleção 5/10/lista, busca idempotente/restauração, escopo, cache e defaults.');
// R347: execute the exact FMP-specific branch and pre-paint controller (no browser needed).
const category=new E();category.textContent='FUNDOS MUTUOS DE PRIVATIZACAO';category.classList={contains:k=>k==='cat-FMP'};
const c347=vm.createContext({category,root:{dataset:{radarPreset:'classic'},hasAttribute:()=>true},copyOriginals:new Map(),console:{warn(){}},mc120Mode:'lista',rows:0,failed:false});
vm.runInContext(fn('mobileCopy','function mobileStyle')+fn('mc297Key','function mc297DisplayName')+src.slice(src.indexOf("if(category?.classList.contains('cat-FMP'))"),src.indexOf(" const page=card.querySelector",src.indexOf("if(category?.classList.contains('cat-FMP'))"))),c347);
assert.equal(category.textContent,'Fundos Mútuos de Privatização');
c347.root.dataset.radarPreset='original';vm.runInContext(src.slice(src.indexOf("if(category?.classList.contains('cat-FMP'))"),src.indexOf(" const page=card.querySelector",src.indexOf("if(category?.classList.contains('cat-FMP'))"))),c347);
assert.equal(category.textContent,'FUNDOS MUTUOS DE PRIVATIZACAO');
vm.runInContext('function present(){if(failed)throw Error("fixture decoration");}function mc120Row(){rows++;}'+fn('r322PrepareCard','function r322CardsMutated'),c347);
const article=new E();c347.r322PrepareCard(article);assert.equal(article.getAttribute('data-r322-presented'),'');assert.equal(c347.rows,1);
c347.failed=true;c347.r322PrepareCard(article);assert.equal(article.getAttribute('data-r322-presented'),'fallback');assert.equal(c347.rows,2);
c347.mc120Mode='cards';c347.failed=false;c347.r322PrepareCard(article);assert.equal(c347.rows,2);assert.equal(article.getAttribute('data-r322-presented'),'');
console.log('PASS: categoria FMP no Classic e restauração, lista independente da decoração, cards preservados.');

 // R351: all periods, zero and negatives are valid, desktop still uses quota.
 const r351Core=fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8');
 const pick={value:'m12_desc'},order={value:''};
 const c351=vm.createContext({$:(id)=>id==='mobileSortSelectV75'?pick:order});
 vm.runInContext(r351Core.slice(r351Core.indexOf('function toNum('),r351Core.indexOf('function pctCell('))+r351Core.slice(r351Core.indexOf('function r351CatalogPeriod('),r351Core.indexOf('function applyFilter(){')),c351);
 const row={'Variacao Dia (%)':'0,00','Acum. Mes (%)':'-1,20','Acum. Ano (%)':'','Acum. 12M (%)':'—'};
 assert.equal(c351.r351CatalogHasReturn(row,'dia'),true);assert.equal(c351.r351CatalogHasReturn(row,'mes'),true);assert.equal(c351.r351CatalogHasReturn(row,'ano'),false);assert.equal(c351.r351CatalogHasReturn(row,'12m'),false);
 for(const [mode,period] of [['dia_desc','dia'],['mes_asc','mes'],['ano_desc','ano'],['m12_desc','12m'],['cdi_desc','12m'],['base','12m']]){pick.value=mode;assert.equal(c351.r351CatalogPeriod(),period);}
 pick.value='dia_desc';order.value='asc';assert.equal(c351.r351CatalogPeriod(),'12m');order.value='';
 assert.match(r351Core,/hideSemDados&&[^\n]+isMobileSortViewport\(\)\?r351CatalogHasReturn\(r,r351CatalogPeriod\(\)\):temDados\(r\)/);
 vm.runInContext(src.slice(src.indexOf('const r351PeriodLabels='),src.indexOf('function r351MissingDetail(')),c351);
 const historical={registro_fonte:{rentabilidades:{ano:{status:'historico_insuficiente'},'12m':{status:'historico_insuficiente'}}}};
 const groups=c351.r351MissingGroups(row,historical,c351.r351CatalogHasReturn);assert.equal(groups.length,1);assert.equal(groups[0].periods.join('|'),'Ano|12M');assert.match(groups[0].reason,/Histórico insuficiente/);
 for(const [financeiro,status,pattern] of [['fonte_especifica_necessaria_FII','',/FII/],['identidade_pendente','classe_pre_operacional',/Pré-operacional/],['identidade_pendente','nome_cadastral_residual',/Em validação/]]){const g=c351.r351MissingGroups({}, {registro_fonte:{financeiro:{status:financeiro},status}},c351.r351CatalogHasReturn);assert.equal(g.length,1);assert.match(g[0].reason,pattern);}
 console.log('R351: period-specific exclusion, zero/negative returns, distinct unavailable reasons PASS');
