'use strict';
/* Regression suite: semantic theme contract, early restore parity, safe financial reference presentation. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const foundation=fs.readFileSync('mobile-foundation-r306.js','utf8'),catalog=fs.readFileSync('mobile-catalog-v932862.js','utf8'),index=fs.readFileSync('index.html','utf8'),cvm=fs.readFileSync('conferencia-cvm.html','utf8');
new vm.Script(foundation);new vm.Script(catalog);
const core=foundation.slice(foundation.indexOf('const appearanceKey='),foundation.indexOf('// R306 — theme'));
assert.ok(core.startsWith('const appearanceKey=')&&core.includes('function applyAppearance'));
assert.ok(index.includes(core),'Bootstrap principal divergente do núcleo de tema');
assert.ok(cvm.includes(core),'Bootstrap CVM divergente do núcleo de tema');
const style=new Map(),root={dataset:{},style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k),getPropertyValue:k=>style.get(k)||''}};
const ctx={document:{querySelector:()=>null},localStorage:{getItem:()=>null},root,mq:{matches:true},scheduleClassicColors(){},syncClassicDiFrames(){},syncClassicSigns(){},refreshSemanticChart(){}};
vm.createContext(ctx);vm.runInContext(core,ctx);
const result=vm.runInContext(`(()=>{
 const foreground=['--radar-text','--radar-muted','--radar-accent','--radar-info','--radar-positive','--radar-negative','--radar-warning'];
 let count=0,worst=Infinity,worstInk=Infinity;const problems=[];
 for(const base of Object.keys(backgrounds))for(const surface of Object.keys(surfaces))for(const accent of Object.keys(palettes)){
  if((base==='classic')!==(surface==='classic'))continue;
  appearance={base,surface,accent,density:'balanced'};applyAppearance(true);
  const backgrounds=['--radar-custom-bg','--radar-surface','--radar-control','--radar-accent-soft'].map(k=>root.style.getPropertyValue(k));
  for(const role of foreground)for(const bg of backgrounds){const c=contrast(root.style.getPropertyValue(role),bg);worst=Math.min(worst,c);if(c<4.5)problems.push({base,surface,accent,role,c});}
  for(const [a,b] of [['--radar-accent','--radar-accent-ink'],['--radar-primary','--radar-primary-ink']]){const c=contrast(root.style.getPropertyValue(a),root.style.getPropertyValue(b));worstInk=Math.min(worstInk,c);if(c<4.5)problems.push({base,surface,accent,role:b,c});}
  count++;
 }
 clearAppearanceVars();return {count,worst,worstInk,problems};
})()`,ctx);
assert.equal(result.problems.length,0,JSON.stringify(result.problems.slice(0,10)));assert.equal(style.size,0);
const boot=(html,id)=>{const re=new RegExp('<script id="'+id+'">([\\s\\S]*?)</script>');return html.match(re)[1];};
function dryBoot(source,preference,mobile){
 const props=new Map(),root={dataset:{},style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
 let meta;const mq={matches:mobile,addEventListener(){}};
 vm.runInNewContext(source,{matchMedia:()=>mq,document:{documentElement:root,querySelector:()=>({setAttribute:(k,v)=>{if(k==='content')meta=v}})},localStorage:{getItem:()=>preference},window:{addEventListener(){}}});
 return {props:[...props],dataset:root.dataset,meta};
}
const principal=boot(index,'radarEarlyThemeR311'),audit=boot(cvm,'radarCvmThemeR312');
for(const pref of [null,'invalid',JSON.stringify({base:'classic',surface:'classic',accent:'classicBlue'}),JSON.stringify({base:'private',surface:'private',accent:'privateGold'}),JSON.stringify({base:'caixa',surface:'caixa',accent:'caixaBlue'}),JSON.stringify({base:'petrol',surface:'slate',accent:'copper',density:'wide'})]){
 assert.deepEqual(dryBoot(principal,pref,true),dryBoot(audit,pref,true));
 assert.equal(dryBoot(principal,pref,false).props.length,0);assert.equal(dryBoot(audit,pref,false).props.length,0);
}
const getRef=vm.runInNewContext(catalog.slice(catalog.indexOf('function r313CommonReference('),catalog.indexOf('function r313PerformanceReference('))+';r313CommonReference');
const refs=['dia','mes','ano','12m'].map(period=>({period,date:'23/12/2026'}));
assert.equal(getRef(refs),'23/12/2026');
assert.equal(getRef(refs.slice(0,3)),'');
assert.equal(getRef(refs.map((x,i)=>i===3?{...x,date:'08/12/2026'}:x)),'');
assert.equal(getRef(refs.map((x,i)=>i===3?{...x,date:''}:x)),'');
assert.equal(getRef(refs.map((x,i)=>i===3?{...x,period:'dia'}:x)),'');
assert.equal(getRef(refs.map(x=>({...x,date:'sem data'}))),'');
assert.match(catalog,/border-bottom':'1px solid var\(--radar-divider/);
assert.match(catalog,/function disable\(\)\{\s*r313RestoreReferences\(\)/);
assert.match(foundation, /data-r313-shared-ref\] \.radar-ref\[data-period\]\{display:none!important\}/);
assert.match(foundation,/\.mc868-trigger\)::after\{background:none!important;border:0 solid var\(--radar-muted\)/);
// The updater compares HTML release metadata, not the Git commit SHA.
const release=index.match(/<meta name="radar-app-release" content="\d+\.\d+\.\d+" data-revision="R(\d+)" data-date="\d{4}-\d{2}-\d{2}"\s*\/>/);
assert.ok(release,'Metadados de revisão mobile ausentes');
const mobileAssets=[...index.matchAll(/mobile-[\w-]+\.js\?v=R(\d+)/g)].map(m=>Number(m[1]));
assert.ok(mobileAssets.length>0,'Nenhuma revisão de recurso mobile identificada');
assert.ok(Number(release[1])>=Math.max(...mobileAssets),'Revisão publicada inferior à revisão dos recursos mobile');
// Shared R317 geometry: smaller painted faces, unchanged touch target, mobile-only scope.
const geometry=index.match(/<style id="radar-mobile-geometry-r320">([\s\S]*?)<\/style>/)?.[1];
assert.ok(geometry,'Camada de geometria mobile R320 ausente');
assert.match(geometry,/@media \(max-width:820px\),/);
assert.ok(geometry.includes('--mds-period-visual:var(--mds-nav-visual)!important'),'Período deve compartilhar altura dos segmentos');
for(const [token,px] of Object.entries({touch:44,'nav-visual':34,'filter-visual':34,'primary-visual':40,'action-visual':34,'icon-visual':32,'currency-visual':28,'search-h':44,'radius':8,'gap':4})){
 assert.ok(geometry.includes('--mds-'+token+':'+px+'px!important'),'Geometria divergente: '+token);
}
assert.match(geometry,/inset:calc\(\(var\(--mds-touch\) - var\(--mds-action-visual\)\)\/2\)/);
assert.match(geometry,/min-height:var\(--mds-touch\)!important/);
assert.ok(Number(release[1])>=317);
// The sort-direction band must inherit the dialog, not paint the old dark palette.
const catalogCss=fs.readFileSync('mobile-catalog-v932862.css','utf8');
assert.match(catalogCss,/#mc868Dialog\[data-mc871-sort\] \.mc870-direction\{flex:none;background:transparent;border-color:var\(--radar-divider/);
assert.match(geometry,/#mc868Dialog :is\(\.mc868-panel,\.mc868-body,\.mc870-direction,[^}]+background:transparent!important/);
assert.ok(Number(release[1])>=320);
assert.match(catalog,/mobileStyle\(action,'flex-direction','row'\)/);
assert.doesNotMatch(catalog,/mobileStyle\(action,'flex-direction','column'\)/);
assert.match(geometry,/#mr889Sheet \{[^}]+background:var\(--radar-surface\)!important/);
// R322 — source formatting and idempotence for the raw percentages seen in the catalog.
const ratioFormat=vm.runInNewContext('const fmt=new Intl.NumberFormat("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});'+catalog.slice(catalog.indexOf('function r322RatioText('),catalog.indexOf('function present(card)'))+';r322RatioText');
for(const [raw,wanted] of [['123.2308543826197% do CDI','123,23%'],['117.48534833572799% do CDI','117,49%'],['413.7449774393041% do CDI','413,74%'],['405.61602177644846% do CDI','405,62%'],['357.7973673417062% do CDI','357,80%'],['1.234,56%','1.234,56%'],['—',null],['Sem 12M completo',null]]){
 assert.equal(ratioFormat(raw),wanted);if(wanted!==null)assert.equal(ratioFormat(wanted),wanted);
}
for(const path of ['app-previa-financeira-v932-9-5.js','app-v932-8-31-executive.js']){
 const app=fs.readFileSync(path,'utf8'),source=app.slice(app.indexOf('function cdiRatioInfo('),app.indexOf('function pctClass(',app.indexOf('function cdiRatioInfo(')));
 for(const mobile of [true,false]){
  const get=vm.runInNewContext(source+';cdiRatioInfo',{window:{matchMedia:()=>({matches:mobile})},v927CdiRatio:r=>r});
  assert.equal(get(null,123.2308543826197).txt,mobile?'123,23%':'123.2308543826197% do CDI');
  assert.equal(get(null,null).txt,'—');
 }
}
assert.doesNotMatch(catalog,/mobileStyle\(action,'display','flex'\)/);
assert.match(catalog,/new MutationObserver\(r322CardsMutated\)/);
assert.match(geometry,/not\(\[data-r322-presented\]\)\{visibility:hidden!important;opacity:0!important/);
console.log(JSON.stringify({status:'PASS',palettes:result.count,minTextContrast:result.worst,minActionContrast:result.worstInk,bootParity:'main/CVM',desktop:'no mobile tokens',referenceCases:6},null,2));

// R342 — five by default in both mobile presentations; explicit preferences preserved.
const sizesSource=catalog.slice(catalog.indexOf('const mc121Sizes='),catalog.indexOf('function mc121NativeSize()'));
for(const [stored,wanted] of [[{},[5,5]],[{'cards':10,'lista':25},[10,25]],[{'cards':99,'lista':5},[5,5]]]){
 const actual=vm.runInNewContext("const mc120Storage='pref';"+sizesSource+";[mc121Prefs.cards,mc121Prefs.lista]",{localStorage:{getItem:key=>stored[key.split('-').pop()]??null}});
 assert.equal(JSON.stringify(actual),JSON.stringify(wanted));
}
assert.match(index,/mobile-catalog-v932862\.js\?v=R411/);
assert.match(catalog,/window\.__V932_AUDIT__/);
console.log('R342 mobile pagination defaults and saved choices PASS');
require('../scripts/test-mobile-catalog-r345.cjs');
// R346 — nenhum agrupador deve sobrescrever o rótulo emitido pelo adaptador.
assert.doesNotMatch(index,/a\.textContent\s*=\s*'Sem monoação\/FMP'/);
assert.doesNotMatch(index,/a\.setAttribute\('aria-label','Excluir fundos monoação e FMP'\)/);
assert.doesNotMatch(catalog,/mc119QuickExclusion/);assert.match(catalog,/Fundos monoação/);assert.match(catalog,/FMP \/ FGTS/);

 // R343 — auxiliary scheduler: first paint, direct route, early navigation, deadline; exactly once.
 const r343Core=fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8');
 const r343Scheduler=r343Core.slice(r343Core.indexOf('function r343ScheduleMobileAuxiliary'),r343Core.indexOf('async function iniciarDashboard'));
 for(const mode of ['paint','direct','navigate','deadline']){
   const root={dataset:{v875View:mode==='direct'?'mercado':'catalogo',r332Interface:mode==='paint'?'ready':'pending',r332CatalogData:mode==='paint'?'ready':'loading'}};
   let check,starts=0,disconnected=false;const frames=[],timers=[];
   const mq={matches:true,addEventListener(){},removeEventListener(){}};
   class Observer{constructor(cb){check=cb}observe(){}disconnect(){disconnected=true}}
   const ctx={document:{documentElement:root},matchMedia:()=>mq,MutationObserver:Observer,requestAnimationFrame:cb=>frames.push(cb),requestIdleCallback:cb=>frames.push(cb),setTimeout:cb=>{timers.push(cb);return timers.length;},clearTimeout(){},run:()=>starts++};
   vm.runInNewContext(r343Scheduler+';r343ScheduleMobileAuxiliary(run);',ctx);
   if(mode!=='direct')assert.equal(starts,0);
   if(mode==='navigate'){root.dataset.v875View='mercado';check();}
   if(mode==='deadline')timers[0]();
   if(mode==='paint')while(frames.length)frames.shift()();
   assert.equal(starts,1,mode);assert.equal(disconnected,true,mode);
   timers[0]();assert.equal(starts,1,mode+' duplicate');
 }
 assert.match(index,/radar-mobile-timing-r343/);
 assert.match(catalog,/r343-catalog-skeleton/);
 console.log('R343 mobile startup queue PASS');

// R344 — first-use-only early bytes, no change to checked financial validation.
assert.match(index,/radar-mobile-data-prefetch-r344/);
assert.match(r343Core,/__radarTakeCatalogBytesR344\(path\)/);
assert.match(r343Core,/crypto\.subtle\.digest\('SHA-256',bytes\)/);
assert.match(r343Core,/report\.sha256_caixa!==raw\.hash\|\|report\.sha256_asset!==metaFile\.hash/);
assert.match(r343Core,/parallel:mobilePerfR342/);
console.log('R344 parallel catalog input and unchanged hash checks PASS');

(async()=>{
 const {webcrypto,createHash}=require('node:crypto');
 const start=index.indexOf('<script id="radar-mobile-data-prefetch-r344">');
 const early=index.slice(index.indexOf('>',start)+1,index.indexOf('</script>',start));
 const checked=r343Core.slice(r343Core.indexOf('async function v921Checked'),r343Core.indexOf('const V9272_AUDIT_SHA'));
 const path='laboratorio-integracao/base-comercial-v932-2/dados_atuais.csv';
 for(const mode of ['mobile','desktop','alternate','failed']){
  const requests=[],links=[],window={};
  const fetch=async(url,options)=>{requests.push(url);assert.equal(options.cache,'no-store');if(mode==='failed'&&requests.length<=3)return {ok:false,status:503};return {ok:true,arrayBuffer:async()=>new TextEncoder().encode('abc').buffer};};
  const ctx={window,fetch,AbortController,setTimeout,clearTimeout,URLSearchParams,TextEncoder,TextDecoder,crypto:webcrypto,BASE_URL:'',mobilePerfR342:mode!=='desktop',matchMedia:()=>({matches:mode!=='desktop'}),location:{protocol:'https:',search:mode==='alternate'?'?financeiro=anterior':''},document:{createElement:()=>({}),head:{append:l=>links.push(l)}}};
  vm.runInNewContext(early,ctx);
  const anticipated=mode==='mobile'||mode==='failed';
  assert.equal(requests.length,anticipated?3:0,mode);
  assert.equal(links.length,anticipated?2:0,mode);
  const read=vm.runInNewContext(checked+';v921Checked',ctx);
  const result=await read(path);
  assert.equal(result.text,'abc');assert.equal(result.hash,createHash('sha256').update('abc').digest('hex'));
  assert.equal(requests.length,mode==='mobile'?3:mode==='failed'?4:1,mode+' consumption');
  const before=requests.length;await read(path);assert.equal(requests.length,before+1,mode+' one-use');
 }
 console.log('R344 mobile early fetch, fallback, SHA and desktop isolation PASS');
})().catch(err=>{console.error(err);process.exitCode=1});

 // R348 — data identity must not depend on visual title, and stale mismatched rows are rejected.
 {
  const source=catalog.slice(catalog.indexOf('function rowFor('),catalog.indexOf('// V932.8.62.2'));
  const row={codfundo:'5204',CNPJ:'12.345.678/0001-99',Fundo:'CAIXA FMP FGTS PETROBRAS IV'};
  const other={codfundo:'5203',CNPJ:'12.345.678/0002-70',Fundo:row.Fundo};
  const filtered=[row],allRows=[row,other];
  const card=(dataset,name,chip='SIART 5204')=>({dataset:{cardIdx:'0',...dataset},hasAttribute:k=>k==='data-r348-siart'?'r348Siart' in dataset:'r348Cnpj' in dataset,querySelector:s=>({textContent:s==='.fund-code-chip'?chip:name})});
  const find=vm.runInNewContext(source+';rowFor',{filtered,allRows});
  assert.equal(find(card({r348Siart:'5204',r348Cnpj:'12345678000199'},'Petrobras IV')).row,row);
  assert.equal(find(card({},'CAIXA FMP FGTS Petrobras IV')).row,row);
  assert.equal(find(card({},'CAIXA FMP FGTS Petrobras IV','SIART 5203')),null);
  assert.equal(find(card({r348Siart:'5204',r348Cnpj:'12345678000270'},'Petrobras IV')),null);
  filtered[0]=other;assert.equal(find(card({r348Siart:'5204',r348Cnpj:'12345678000199'},'Petrobras IV')),null);
  assert.match(r343Core,/data-r348-siart="\$\{htmlAttr\(v921Code\(r\.codfundo\)\)\}" data-r348-cnpj=/);
 }
 console.log('R348 native SIART + CNPJ identity and visual spelling PASS');

 // R352 — mobile comparator warm-up, native list stability and route isolation.
 {
 const compare=fs.readFileSync('mobile-comparador-v932866.js','utf8');
 new vm.Script(compare);
 const loader=boot(index,'mobile-comparador-loader-v932866');
 new vm.Script(loader);
 for(const mode of ['mobile','desktop','direct','early-tap']){
  const root={dataset:{v875View:mode==='direct'?'comparador':'catalogo',r332CatalogData:'pending'}};
  const scripts=[],callbacks=[],idle=[];
  const mq={matches:mode!=='desktop',addEventListener(){}};
  class Observer{constructor(fn){callbacks.push(fn);}observe(){}}
  const doc={documentElement:root,getElementById:()=>null,addEventListener(){},createElement:()=>({}),head:{appendChild:x=>scripts.push(x)}};
  vm.runInNewContext(loader,{document:doc,window:{matchMedia:()=>mq},MutationObserver:Observer,requestIdleCallback:fn=>idle.push(fn),setTimeout:fn=>idle.push(fn)});
  assert.equal(scripts.length,mode==='direct'?1:0,mode+' initial');
  root.dataset.r332CatalogData='ready';callbacks[0]();
  if(mode==='early-tap'){root.dataset.v875View='comparador';callbacks[0]();}
  idle.forEach(fn=>fn());
  assert.equal(scripts.length,mode==='desktop'?0:1,mode+' exactly one load');
  if(scripts.length)assert.match(scripts[0].src,/R411$/);
 }
 const setup=compare.slice(compare.indexOf('function setupWorkspace()'),compare.indexOf('// V932.8.79'));
 const attrs=new Map(),list={dataset:{}},strip={querySelector:()=>({append(){}})},workspace={setAttribute:(k,v)=>attrs.set(k,v),hasAttribute:k=>attrs.has(k),getAttribute:k=>attrs.get(k)};
 const nodes={comparWorkspaceV723:workspace,comparWorkspaceSelectionStripV765:strip,comparWorkspaceListV723:list};
 let renders=0;
 const context={active:()=>context.mq.matches&&context.route==='comparador',route:'comparador',mq:{matches:true},$:id=>nodes[id],allRows:[{}],activeBefore:false,r352RenderedRows:null,r352RenderedLength:-1,cta:null,notice:null,originalParent:null,originalNext:null,comparWorkspaceRenderV723:()=>{renders++;list.dataset.resultCount='0';},selectionCount:()=>0,document:{createElement:()=>({setAttribute(){}})},text(){},mc876Sync(){},mc878Workspace(){},r254FilterSync(){},mc876Close(){}};
 vm.createContext(context);vm.runInContext(setup,context);
 const run=()=>vm.runInContext('setupWorkspace()',context);
 run();run();assert.equal(renders,1);context.route='catalogo';run();context.route='comparador';run();assert.equal(renders,1,'mobile revisit retains native list');context.allRows=[{},{}];run();assert.equal(renders,2,'new source refreshes native list');
 for(const id of ['radar-mobile-refinamentos-r229-js','radar-mobile-comparator-js-r209','v875-router'])new vm.Script(boot(index,id));
 assert.doesNotMatch(boot(index,'radar-mobile-refinamentos-r229-js'),/__rankingMobileSnapshotV932887|r352LeaderCache/);
 assert.match(index,/if\(mobile&&current==='comparador'\)\{window\.__radarComparePrepareR352/);
 console.log('R352 comparator prewarm, single render, new-data refresh and route guard PASS');
 }

 // R353 — theme-bound loader and no loading flash when returning to a ready ranking.
 {
 const rank=boot(index,'mobile-ranking-ui-v932887');
 new vm.Script(rank);
 const block=rank.slice(rank.indexOf('function release(){'),rank.indexOf('function init(){'));
 const attrs=new Set(),state={mono:false,fmp:false};
 let builds=0,renders=0,starts=0,releases=0,closed=0;
 const snapshot={loaded:true,invalid:false,total:1,eligibleTotal:1,excluded:0,rows:[],period:'12m'};
 const section={setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k)};
 const ctx={root:{dataset:{v875View:'rankings'}},mq:{matches:true},section,legacy:{},host:null,results:null,ownsScreen:false,activeVisit:false,failedVisit:false,hiddenLegacy:new Map(),lastKey:'',visibleCount:10,frame:0,state,window:{__mobileExclusionsV9328117:{catalog:state},__rankingMobileSnapshotV932887:()=>snapshot},mr128Clear(){},mr151Start(){starts++;},mr151Status(){},hideLegacy(){},restoreLegacy(){releases++;},closeSheet(){closed++;},r323CloseAdvanced(){},syncControls(){},build(){builds++;ctx.host={parentNode:section};ctx.results={childElementCount:1};},render(){renders++;},mr150Code(){},mr208Cdi(){},r405SyncReference(){},mr128Fallback(){throw Error('unexpected fallback');},requestAnimationFrame(){return 1;},cancelAnimationFrame(){}};
 vm.createContext(ctx);vm.runInContext(block,ctx);
 const go=page=>{ctx.root.dataset.v875View=page;vm.runInContext('run()',ctx);};
 go('rankings');assert.equal(builds,1);assert.equal(renders,1);assert.ok(attrs.has('data-mr887'));
 go('catalogo');assert.ok(attrs.has('data-mr887'));assert.equal(releases,0);
 go('rankings');assert.equal(starts,1,'no second loading state');assert.equal(renders,1,'same ranking unchanged');
 snapshot.total=2;go('rankings');assert.equal(renders,2,'new data refreshes result');
 snapshot.loaded=false;go('rankings');assert.equal(attrs.has('data-mr887'),false,'unready data cannot display stale ranking');assert.equal(starts,2);
 snapshot.loaded=true;go('rankings');assert.ok(attrs.has('data-mr887'));
 ctx.mq.matches=false;go('rankings');assert.equal(attrs.has('data-mr887'),false);assert.equal(releases,1,'desktop restored');
 assert.match(index,/#mr128Loading \.mr128-card\{[^}]+background:var\(--radar-surface/);
 assert.match(index,/#mr128Loading \.r353-preview i\{[^}]+background:var\(--radar-control/);
 assert.match(index,/if\(mobile&&current==='rankings'\)window\.__radarRankingPrepareR353/);
 console.log('R353 ranking route, fallback, refresh and semantic loader PASS');
 }

// R354 — scoped Market role map uses the existing mobile geometry layer.
{
 const geometry=index.match(/<style id="radar-mobile-geometry-r320">([\s\S]*?)<\/style>/)[1];
 const market=geometry; // R356 centralizou a definição sem o comentário original.
 assert.ok(market.includes('html[data-mobile-foundation-v932860][data-v875-view="mercado"]'));
 assert.ok(market.includes('--mds-period-visual:var(--mds-nav-visual)'));
 assert.ok(market.includes('--mds-card-radius:12px'));
 assert.ok(market.includes('background:var(--radar-surface)!important'));
 for(const selector of ['#monthlyIndicatorsSummaryV445','#monthlyComparisonChartV580','.rates-reference-v167','#mobileSelicV400','#poupDesktopExecutiveV741','#diFuturoV719','#inflationOverviewV932856','#fxDeskV932853 .fx-block','#focus115Panel'])assert.ok(market.includes(selector),selector);
 assert.ok(Number(release[1])>=355);
 console.log('R354 mobile Market contract PASS');
}

 // R355 — keep the same widget bridge and avoid double-card geometry.
 {
 const geometry=index.match(/<style id="radar-mobile-geometry-r320">([\s\S]*?)<\/style>/)[1];
 const market=geometry.slice(geometry.indexOf('/* R355'));
 assert.match(market,/\.savings-reference-v167>#poupDesktopExecutiveV741:not\(\[hidden\]\)/);
 assert.match(market,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(market,/\.sv-kpis>div:last-child \{grid-column:1\/-1!important\}/);
 assert.match(foundation,/\.legend strong\{color:#1F2F46!important;opacity:1!important\}/);
 assert.ok([...index.matchAll(/mobile-foundation-r306\.js\?v=R(\d+)/g)].every(x=>Number(x[1])>=355));
 console.log('R355 real nested savings and DI legend contract PASS');
 }

// R401 — mobile comparator discovers funds on demand; no duplicate ranking.
{
 const quick=boot(index,'radar-mobile-refinamentos-r229-js');
 assert.doesNotMatch(quick,/__rankingMobileSnapshotV932887|quickMode|suggestions\(/);
 assert.doesNotMatch(boot(index,'v875-router'),/__radarCompareLeadersR352/);
 assert.match(index,/<button id="r401CompareRankings" type="button" data-v875-go="rankings">Consultar rankings/);
 const rows=[{Fundo:'Alpha',Categoria:'RENDA FIXA','Perfil de Risco':'Moderado'},{Fundo:'Beta',Categoria:'RENDA FIXA','Perfil de Risco':'Moderado',excluded:true},{Fundo:'Gamma',Categoria:'ACOES','Perfil de Risco':'Conservador'}];
 for(const file of ['app-previa-financeira-v932-9-5.js','app-v932-8-31-executive.js']){
  const source=fs.readFileSync(file,'utf8');
  const start=source.indexOf('function comparWorkspaceRenderV723(');
  const prefix=source.slice(start,source.indexOf('  const total=matches.length;',start))+'  return matches.map(x=>x.idx);\n}';
  const nodes={comparWorkspaceV723:{},comparWorkspaceListV723:{},comparWorkspaceSelectedV723:{},comparWorkspaceSearchV723:{value:''},comparWorkspaceCategoryV723:{value:''},comparWorkspaceRiskV723:{value:''}};
  const comparSet=new Map([[1,rows[1]]]);
  let exclude=true;
  const ctx={allRows:rows,comparSet,document:{getElementById:id=>nodes[id]},comparNormV721:s=>s.toLowerCase(),comparSearchMatchV725:(r,s)=>r.Fundo.toLowerCase().includes(s),radarActiveSearchScore:()=>0,window:{__mobileExclusionsV9328117:{catalogAllows:r=>!exclude||!r.excluded}}};
  vm.createContext(ctx);vm.runInContext(prefix,ctx);
  const get=()=>Array.from(vm.runInContext('comparWorkspaceRenderV723()',ctx));
  assert.deepEqual(get(),[]);nodes.comparWorkspaceSearchV723.value='a';assert.deepEqual(get(),[]);
  nodes.comparWorkspaceSearchV723.value='al';assert.deepEqual(get(),[0]);
  nodes.comparWorkspaceSearchV723.value='be';assert.deepEqual(get(),[1]);
  nodes.comparWorkspaceSearchV723.value='';nodes.comparWorkspaceCategoryV723.value='RENDA FIXA';assert.deepEqual(get(),[0,1]);
  exclude=false;assert.deepEqual(get(),[0,1]);nodes.comparWorkspaceRiskV723.value='Conservador';assert.deepEqual(get(),[]);
  assert.equal(comparSet.size,1);assert.equal(comparSet.get(1),rows[1]);
 }
 const compare=fs.readFileSync('mobile-comparador-v932866.js','utf8'),sheet=compare.slice(compare.indexOf('function mc876Open('),compare.indexOf('function mc876Sync('));new vm.Script(compare);
 assert.match(sheet,/select\.value=v;select\.dispatchEvent\(new Event\('change'/);assert.doesNotMatch(sheet,/mc876-primary|mc876-cancel/);assert.match(sheet,/mc876Close\(\)/);
 assert.doesNotMatch(catalog,/syncComparatorExclusions|refreshComparatorExclusions/);
 assert.match(compare,/r411Chips\.replaceChildren/);assert.match(compare,/Remover filtro:/);assert.match(index,/radar-compare-filter-r411/);
 console.log('R411 complete comparator universe independent of catalog exclusions, active chips and native discovery PASS');
}

 // R366 — Android/PWA viewport loss, keyboard and zoom safety.
 {
 const code=foundation.slice(foundation.indexOf('function viewportGapR366('),foundation.indexOf('function keyboard(){'));
 const gap=vm.runInNewContext(code+';viewportGapR366');
 assert.equal(gap(820,{height:804,offsetTop:0,scale:1},false),16);
 assert.equal(gap(820,{height:804,offsetTop:16,scale:1},false),0);
 assert.equal(gap(820,{height:820,offsetTop:0,scale:1},false),0);
 assert.equal(gap(820,{height:430,offsetTop:0,scale:1},true),0);
 assert.equal(gap(820,{height:410,offsetTop:0,scale:2},false),0);
 assert.equal(gap(820,null,false),0);
 const css=fs.readFileSync('mobile-foundation-v932860.css','utf8');
 assert.match(css,/inset:auto 0 var\(--mf860-viewport-gap,0px\) 0!important/);
 assert.match(css,/--mf860-safe-bottom:calc\(var\(--mf860-nav-height\) \+ var\(--mf860-viewport-gap,0px\)/);
 assert.equal((index.match(/mobile-foundation-v932860\.css\?v=R419/g)||[]).length,2);
 assert.match(index,/mobile-foundation-r306\.js\?v=R419/);
 console.log('R366 viewport gap, resize/pan, keyboard and safe reserve PASS');
 }

 // R367 — reported-zero Android system overlay (observed on a physical Samsung).
 {
 const code=foundation.slice(foundation.indexOf('function androidSystemBottomR367('),foundation.indexOf('function disable(){'));
 const fallback=vm.runInNewContext(code+';androidSystemBottomR367');
 assert.equal(fallback('Android','',0,false),20);
 assert.equal(fallback('','Mozilla/5.0 (Linux; Android 16; SM-S911B)',0,false),20);
 assert.equal(fallback('Android','',16,false),4);
 assert.equal(fallback('Android','',26,false),0);
 assert.equal(fallback('Android','',0,true),0);
 assert.equal(fallback('iOS','iPhone',0,false),0);
 assert.equal(fallback('Windows','Chrome',0,false),0);
 const values=new Map(),attrs=new Map();
 const ctx={root:{clientHeight:820,style:{getPropertyValue:k=>values.get(k),setProperty:(k,v)=>values.set(k,v)},toggleAttribute:(k,v)=>attrs.set(k,v)},nav:{},mq:{matches:true},document:{activeElement:{matches:()=>false}},navigator:{userAgent:'Mozilla/5.0 (Linux; Android 16; SM-S911B)'},window:{innerHeight:820,visualViewport:{height:820,scale:1,offsetTop:0}},viewportGapR366:()=>0};
 vm.createContext(ctx);vm.runInContext(code+';keyboard()',ctx);
 assert.equal(values.get('--mf860-system-bottom'),'20px');
 assert.equal(values.get('--mf860-viewport-gap'),'0px');
 const css=fs.readFileSync('mobile-foundation-v932860.css','utf8');
 assert.match(css,/--mf860-safe-inset:max\(env\(safe-area-inset-bottom,0px\),var\(--mf860-system-bottom,0px\)\)/);
 assert.match(css,/padding:3px 6px calc\(3px \+ var\(--mf860-safe-inset\)\)/);
 assert.match(index,/bottom:calc\(var\(--mf860-nav-height,56px\) \+ var\(--mf860-safe-inset,env\(safe-area-inset-bottom,0px\)\) \+ var\(--mf860-viewport-gap,0px\) \+ 4px\)/);
 console.log('R367 Android zero-reported inset, additive reserve and comparison action PASS');
 }

// R370 — ranking-specific presentation and snapshot regression.
require("../scripts/test-mobile-rankings-r370.cjs");

// R376 — only funds that accept applications through 18h, not redemption-only.
{
 const source=catalog.slice(catalog.indexOf('const r373Labels='),catalog.indexOf('let r373Mode='));
 const {parse,limit,eligible,description}=vm.runInNewContext(source+';({parse:r373Parse,limit:r373Limit,eligible:r373Eligible,description:r373Description})');
 const row=(a,b,open=true)=>({'__fundosMeta':{de_horario_limite:a,de_horario_resgate:b,ic_aberto_captacao:open}});
 for(const [value,n] of [['18:00',1080],['18h00',1080],['17:30',1050],['17:00',1020],['14:30',870],['---',null],['25:00',null],['17:99',null],['',null]])assert.equal(parse(value),n);
 assert.equal(eligible(row('17:00','18h00')),false);
 assert.equal(eligible(row('17:59','18h00')),false);
 assert.equal(eligible(row('18:00','17h00')),true);
 assert.equal(eligible(row('18:30','17h00')),true);
 assert.equal(eligible(row('18:00','18h00',false)),false);
 assert.equal(eligible(row('18:00','18h00',null)),false);
 assert.equal(eligible(row(null,'18h00')),false);
 assert.equal(limit({...row('18:00',null),'Horário Limite Resgate':'18h00'},'redeem'),null);
 assert.equal(description(row('18:00','18h00')),'Aplic. até 18h');
 assert.equal(description(row('18:30','17h00')),'Aplic. até 18h30');
 const funds=JSON.parse(fs.readFileSync('fundos.json','utf8')).map(m=>({__fundosMeta:m}));
 assert.equal(funds.filter(eligible).length,7);
 assert.match(index,/__mobileHoursR373\?\.allows\(r\)/);
 assert.match(index,/__mobileHoursR373\?\.active\(\)/);
 assert.match(index,/loadingCatalog\?'CVM · Sincronizando'/);
 assert.match(catalog,/r332CatalogData==='ready'\?api\?\.count\(\):null/);
 assert.doesNotMatch(catalog,/#r373HoursPanel|r373Operation|r373Time|entries.push\(\{id:'r373Hours'/);
 console.log('R376: captação aberta, aplicação até 18h, resgate isolado, base real e carregamento PASS');
}

// R377 — responsive one-line mobile toolbar, same semantic themes and existing controls.
assert.match(catalog,/toolbar\.dataset\.r377Quick/);
assert.match(catalog,/flex:'1 0 auto'/);
assert.match(catalog,/<span>Até 18h<\/span>/);
assert.match(catalog,/'white-space':'nowrap'/);
assert.match(fs.readFileSync('mobile-foundation-v932860.css','utf8'),/--r377-gap:6px/);
console.log('R377: atalho curto, linha única, rolagem e tokens de tema PASS');

// R381 - separation of search and quick filters, mobile only.
assert.match(catalog,/margin:'var\(--r381-before-gap,6px\) 0 var\(--r377-after-gap,10px\)'/);
assert.match(fs.readFileSync('mobile-foundation-v932860.css','utf8'),/--r381-before-gap:6px/);

// R384 — telemetry is read-only outside the measured rotation, and mobile legacy guards are local.
const rotationSource=index.match(/<script id="radar-rotation-r384">([\s\S]*?)<\/script>/)[1];
new vm.Script(rotationSource);
assert.match(rotationSource,/skipLegacyCatalog/);
assert.match(rotationSource,/const quietMs=400,maxMs=3500/);
assert.match(foundation,/data-r384-rotation/);
assert.match(fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8'),/forceCardsAfterResizeR384/);
console.log('R384: rotation telemetry, technical panel and legacy resize guards PASS');
// R404: elapsed catalog time excludes time spent on other routes, not merely wall time.
{
 const code=boot(index,'radar-mobile-timing-r343'),root={dataset:{v875View:'comparador',r332Interface:'ready',r332CatalogData:'loading'}};
 let now=1000,observe,frames=[],disconnected=false;const window={};
 vm.runInNewContext(code,{window,document:{documentElement:root},matchMedia:()=>({matches:true}),performance:{now:()=>now},requestAnimationFrame:f=>frames.push(f),MutationObserver:class{constructor(f){observe=f}observe(){}disconnect(){disconnected=true}}});
 const flush=()=>{while(frames.length)frames.shift()()};
 flush();now=39000;root.dataset.v875View='catalogo';observe();flush();
 now=39500;root.dataset.v875View='mercado';observe();flush();
 now=60000;root.dataset.v875View='catalogo';root.dataset.r332CatalogData='ready';observe();now=60100;flush();
 assert.equal(window.__radarMobileStartupR343.catalogMs,600);assert.equal(window.__radarMobileStartupR343.interfaceMs,1000);assert.equal(disconnected,true);
}
// R404: opt-in guards are mobile-only and preserve native/fallback paths.
{
 let mobile=true;const attrs=new Set(['data-mobile-foundation-v932860','data-market-r393','data-mobile-catalog-v932862']);
 const root={dataset:{v875View:'comparador'},hasAttribute:k=>attrs.has(k)},window={};let nativeRank=false;
 vm.runInNewContext(rotationSource,{window,document:{documentElement:root,querySelector:()=>nativeRank?{}:null},matchMedia:()=>({get matches(){return mobile}}),performance:{now:()=>100},innerWidth:360,innerHeight:700,addEventListener(){}});
 const skip=window.__radarRotationR384.skipLegacyResize;
 assert.equal(skip('rates'),true);assert.equal(skip('ptax'),true);assert.equal(skip('ranking-catalog'),true);
 root.dataset.v875View='mercado';root.dataset.v875Market='dolar';assert.equal(skip('ptax'),false);
 root.dataset.v875View='rankings';assert.equal(skip('ranking-catalog'),false);nativeRank=true;assert.equal(skip('ranking-catalog'),true);
 root.dataset.v875View='catalogo';assert.equal(skip('ranking-catalog'),true);attrs.delete('data-mobile-catalog-v932862');assert.equal(skip('ranking-catalog'),false);
 mobile=false;assert.equal(skip('rates'),false);assert.equal(skip('ptax'),false);
}
console.log('R404: catalog active-time measurement and mobile-only legacy resize guards PASS');


assert.match(rotationSource,/radar:rotation-r386/);
assert.match(rotationSource,/run.to/);
assert.match(foundation,/refreshRotationR386/);
assert.match(fs.readFileSync('catalog-detail-original-r386.js','utf8'),/!document.documentElement.hasAttribute\('data-mobile-foundation-v932860'\)/);

require('./teste-etapa1-mobile-r388.cjs');

// R393 — use the same confirmed Copom cache for the mobile history.
// In particular, the underlying market history must not skip the missing decisions.
{
 const vm393=require('node:vm'),fs393=require('node:fs'),assert393=require('node:assert/strict');
 const html393=fs393.readFileSync('index.html','utf8');
 const code393=html393.slice(html393.indexOf('function selicDay393('),html393.indexOf('function selicMetrics393('));
 const market393=JSON.parse(fs393.readFileSync('mercado_atual.json','utf8'));
 const cache393=JSON.parse(fs393.readFileSync('copom-comunicados-oficiais.json','utf8'));
 const rows393=market393.historico_selic.map(r=>({...r,_dt:new Date(String(r.DataReuniaoCopom).slice(0,10)+'T12:00:00'),_valor:Number(r.valor)}));
 const official393=new Map(cache393.conteudo.map(r=>[r.dataReferencia,Number(r.titulo.match(/Selic\s+(?:em|para|de)\s*(\d{1,2}[,.]\d{1,2})\s*%/i)?.[1]?.replace(',','.'))]).filter(r=>Number.isFinite(r[1])));
 const sandbox393={Date,Map,rows393,official393,meta393:market393.cards.selic_meta};
 const result393=vm393.runInNewContext(code393+`
 const all=selicFullSeries393(rows393,official393,meta393,'2026-12-31');
 const year=selicRangeSeries393(all,'ytd',{},'2026-12-31');
 const custom=selicRangeSeries393(all,'custom',{start:'2026-06',end:'2026-08'},'2026-12-31');
 JSON.stringify({rates:year.map(r=>r._valor),end:selicKey393(year.at(-1)._dt),effective:selicKey393(all.at(-1)._dt),customEnd:selicKey393(custom.at(-1)._dt),customRates:custom.map(r=>r._valor)})
 `,sandbox393);
 const out393=JSON.parse(result393);
 assert393.deepEqual([...new Set(out393.rates)],[15,14.75,14.5,14.25,14,13.75]);
 assert393.equal(out393.end,'2026-12-31');assert393.equal(out393.effective,'2026-09-17');
 assert393.equal(out393.customEnd,'2026-08-31');assert393.deepEqual([...new Set(out393.customRates)],[14.5,14.25,14]);
 console.log('R393: comunicados oficiais, cinco cortes, vigência, fim do período e recorte personalizado PASS');
}

// R405: choose the latest compatible reference by period, never mix groups or alter desktop.
{
 const core=fs.readFileSync('app-previa-financeira-v932-9-5.js','utf8');
 const groups={mes:[{fim:'2026-12-24',siicos:['1']},{fim:'2026-12-24',siicos:['4']},{fim:'2026-12-23',siicos:['2']}],ano:[{fim:'2026-12-21',siicos:['3']}],'12m':[]};
 const env={window:{__radarNativeBridgeV9369:{groups:p=>groups[p]},__v93295RankDate:'2026-12-08'},v921Code:String,v93295Preview:null};
 const select=vm.runInNewContext(core.slice(core.indexOf('function r405MobileRankReference'),core.indexOf('function v93295RankRows'))+';r405MobileRankReference',env);
 const rows=[1,2,3,4].map(codfundo=>({codfundo}));
 const check=(period,requested,date,ids)=>{const x=select(rows,period,requested);assert.equal(x.date,date);assert.deepEqual(Array.from(x.rows,r=>r.codfundo),ids);assert.ok(x.loaded);};
 check('mes','','2026-12-24',[1]);check('mes','2026-12-23','2026-12-23',[2]);check('ano','2026-12-23','2026-12-21',[3]);check('12m','','',[]);
 assert.equal(env.window.__v93295RankDate,'2026-12-08');
 assert.deepEqual(Array.from(select(rows,'mes','').dates),['2026-12-24','2026-12-23']);
 env.window.__radarNativeBridgeV9369=null;env.v93295Preview={grupos_comparaveis:groups.mes.map(g=>({...g,periodo:'mes'}))};check('mes','','2026-12-24',[1]);
 env.v93295Preview=null;check('mes','','',[1,2,3,4]);
 assert.match(index,/data-revision="R419"/);
 assert.doesNotMatch(index,/<script id="mobile-ranking-date-menu-js-r131">/);
 assert.match(index,/r409-rank-date/);
 console.log('R405: automatic period reference, alternative, no group mixing, fallback and desktop isolation PASS');
}

// R412: monthly history uses theme semantic tokens at the source, not a delayed JS recolor.
{
 const history=index.split('\n').filter(l=>l.includes('data-v875-market="indicadores"'));
 for(const [needle,token] of [['.mm897-month>summary{','--radar-text'],['.monthly-mobile-all-item-v634)>em{','--radar-muted'],['.mm897-month>summary::after{','--radar-muted'],['.r160-month-label{','--radar-text'],['.r160-month-partial:not([hidden]){','--radar-warning']]){
  assert.ok(history.some(l=>l.includes(needle)&&l.includes('var('+token)),needle+' uses '+token);
 }
 assert.ok(history.filter(l=>l.includes('.r160-month-partial')&&l.includes('color:')).every(l=>l.includes('var(--radar-warning')), 'partial month color is theme-bound');
 console.log('R412 mobile monthly history semantic contrast contract PASS');
}

// R413: year rollover must not remove prior monthly rows; summaries retain their existing window.
{
 for(const path of ['app-previa-financeira-v932-9-5.js','app-v932-8-31-executive.js']){
  const source=fs.readFileSync(path,'utf8');
  let data={atualizado_em:'01/01/2027',indicadores_mensais:Array.from({length:12},(_,i)=>({key:'2026-'+String(i+1).padStart(2,'0'),cdi:1}))};
  const env={range:'year',getMercadoV445:()=>data,keyFromPartsV445:(y,m)=>y+'-'+String(m+1).padStart(2,'0'),getConsolidatedMonthlyV448:d=>d.indicadores_mensais,normalizeMonthKeyV445:x=>x.key,toNumV445:x=>typeof x==='number'?x:null};
  const fn=vm.runInNewContext(source.slice(source.indexOf('  function marketReferenceV932842('),source.indexOf('  function compoundV445('))+';({history:mobileHistoryKeysR413,summary:getMonthKeysV445})',env);
  const maps=[new Map(data.indicadores_mensais.map(x=>[x.key,x.cdi]))];
  const expected=[...maps[0].keys(),'2027-01'];
  assert.deepEqual(Array.from(fn.history(data,maps)),expected);
  assert.deepEqual(Array.from(fn.summary(maps)),['2027-01']);
  env.range='12m';
  assert.deepEqual(Array.from(fn.summary(maps)),expected.slice(0,-1));
  assert.deepEqual(Array.from(fn.history(data,maps)),expected);
  assert.match(source,/historyMobileR413 \? mobileHistoryKeysR413\(dados,tableMaps.concat\(usMapsV632\)\) : keys/);
  assert.match(source,/const tableKeysV789 = \[\.\.\.historyKeys\]\.reverse\(\)/);
  assert.match(source,/summaryValueForKeysV449\(cdiMap, keys,/);
  assert.match(source,/syncIndicatorButtonsV447\(root, maps, historyKeys, activeView\)/);
  data={atualizado_em:'2027-02-01',indicadores_mensais:[]};
  assert.deepEqual(Array.from(fn.history(data,[new Map()])),['2027-02']);
 }
 const script=index.match(/<script id="mobile-market-history-r158">([\s\S]*?)<\/script>/)[1];
 let pending;const makeRow=()=>{const attrs=new Set();return {cells:[{},{}],classList:{contains:()=>false},hasAttribute:k=>attrs.has(k),toggleAttribute:(k,v)=>v?attrs.add(k):attrs.delete(k)};};
 const tbody={rows:[makeRow()]},attrs=new Set(),more={toggleAttribute:(k,v)=>v?attrs.add(k):attrs.delete(k)};
 const html={dataset:{v875View:'mercado',v875Market:'indicadores'}};
 const root={};const document={documentElement:html,getElementById:k=>({monthlyIndicatorsV445:root,monthlyIndicatorsRowsV445:tbody,monthlyIndicatorsMoreV445:more})[k],addEventListener(){}};
 const ctx={document,window:{addEventListener(){}},matchMedia:()=>({matches:true,addEventListener(){}}),requestAnimationFrame:f=>(pending=f,1),MutationObserver:class{observe(){}}};
 vm.runInNewContext(script,ctx);pending();
 assert.ok(attrs.has('data-r413-no-more'));
 tbody.rows=Array.from({length:13},makeRow);
 vm.runInNewContext(script,ctx);pending();
 assert.ok(!attrs.has('data-r413-no-more'));
 assert.deepEqual(tbody.rows.map(r=>r.hasAttribute('data-r158-show')),[false,false,false,true,true,true,false,false,false,false,false,false,false]);
 assert.match(index,/#monthlyIndicatorsMoreV445:is\(\[hidden\],\[data-r413-no-more\]\)\{display:none!important\}/);
 console.log('R413: year rollover, financial summary isolation, six-month history and expansion contract PASS');
}

// R414: January rollover in the independent mobile CDI history and single-point Selic chart.
{
 const code=index.slice(index.indexOf('function cdiHistoryR414('),index.indexOf('function cdi(){',index.indexOf('function cdiHistoryR414(')));
 const history=vm.runInNewContext(code+';cdiHistoryR414');
 const card={historico:[...Array.from({length:12},(_,i)=>({key:'2026-'+String(i+1).padStart(2,'0'),valor:1})),{key:'2027-01',valor:null}],parcial_ref:'jan/2027',mes_ref:'dez/2026'};
 const prior=history(card,'2027',null);
 assert.equal(prior.year,'2026');assert.equal(prior.rows.length,12);assert.equal(prior.waiting,true);assert.ok(Math.abs(prior.total-((1.01**12-1)*100))<1e-9);assert.equal(prior.rows.at(-1).partial,false);
 const empty=history(card,'2027','2027');assert.equal(empty.year,'2027');assert.equal(empty.total,null);assert.equal(empty.rows.length,0);
 card.historico.push({key:'2027-01',valor:.1});const january=history(card,'2027',null);assert.equal(january.year,'2027');assert.equal(january.waiting,false);assert.equal(january.rows[0].partial,true);
 assert.equal(history(card,'2027','2026').rows.length,12);
 const gap=history({historico:[{key:'2025-02',valor:1}]},'2027',null);assert.equal(gap.total,null);
 const codeSelic=index.slice(index.indexOf('function selicDay393('),index.indexOf('function selicMetrics393('));
 const single=vm.runInNewContext(codeSelic+`const all=[{_dt:selicDay393('2026-09-17'),_valor:13.75}]; const rows=selicRangeSeries393(all,'ytd',{},'2027-01-01');JSON.stringify({n:rows.length,rate:rows[0]._valor,date:selicKey393(rows[0]._dt),since:selicKey393(rows[0]._effective)})`);
 assert.deepEqual(JSON.parse(single),{n:1,rate:13.75,date:'2027-01-01',since:'2026-09-17'});
 assert.match(index,/pending.toggleAttribute\('data-r414-single',!!point\)/);
 assert.match(index,/Taxa vigente no início de/);assert.match(index,/aria-label="Ano do histórico do CDI"/);

 const note=vm.runInNewContext(code+';cdiCoverageNoteR415');
 assert.equal(note(prior,'2027'),'');
 assert.equal(note(empty,'2027'),'');
 assert.equal(note(history({historico:[{key:'2023-06',valor:1},{key:'2023-07',valor:1}]},'2027','2023'),'2027'),'Histórico parcial — disponível desde junho.');
 assert.equal(note(history({historico:[{key:'2024-01',valor:1},{key:'2024-03',valor:1}]},'2027','2024'),'2027'),'Histórico parcial — há meses sem dados.');
 assert.equal(note(history({historico:[{key:'2024-01',valor:1}]},'2027','2024'),'2027'),'Histórico parcial — disponível até janeiro.');
 assert.match(index,/Ver todos os meses/);assert.match(index,/b.hidden=i!==0/);assert.match(index,/Sem alterações em/);
 console.log('R414/R415: CDI annual selection, missing data, compound coverage and first-day Selic PASS');
}

// R416: the CDI year menu is native to the app, not the Android select dialog.
{
 assert.match(index,/aria-haspopup="listbox" aria-expanded="false"/);
 assert.match(index,/class="r416-year-menu" role="listbox"/);
 assert.match(index,/menu\.onkeydown/);assert.match(index,/pointerdown/);
 assert.match(index,/progress.hidden=agendaOnly/);
 assert.match(index,/if\(!agendaOnly\|\|r.kind!=='future'\)/);
 assert.match(index,/No ano: em aberto/);
 console.log('R416: custom CDI year control and concise Copom calendar PASS');
}

// R417: one display-only period resolver; reference year and status never inferred from a bare number.
{
 const context={window:{},Intl,Date};vm.runInNewContext(index.match(/<script id="mobile-period-r417">([\s\S]*?)<\/script>/)[1],context);
 const api=context.window.radarPeriodR417;
 const rows=Array.from({length:12},(_,i)=>({key:'2026-'+String(i+1).padStart(2,'0'),valor:1}));
 const cdi={historico:rows,mensal:1,mes_ref:'dez/2026',parcial_ref:'jan/2027',parcial_mes_atual:null};
 const before=JSON.stringify(cdi),last=api.resolve(cdi,'2027-01','cdi');
 assert.equal(last.month.key,'2026-12');assert.equal(last.annual.key,'2026-12');assert.equal(last.annual.status,'closed');assert.ok(Math.abs(last.annual.value-12.682503)<.00001);
 assert.equal(JSON.stringify(cdi),before);
 const partial=api.resolve({...cdi,parcial_mes_atual:0},'2027-01','cdi');
 assert.equal(partial.annual.key,'2027-01');assert.equal(partial.annual.status,'partial');assert.equal(partial.annual.value,0);
 const empty=api.resolve({mensal:null,acum_ano:null,historico_ano:[]},'2027-01','savings');
 assert.equal(empty.month.status,'open');assert.equal(empty.annual.key,'2027-01');assert.equal(api.pct(empty.annual.value),'Em aberto');
 const savings=api.resolve({historico_ano:rows.map(x=>({data:'01/'+x.key.slice(5)+'/2026',valor:x.valor}))},'2027-01','savings');
 assert.equal(savings.month.key,'2026-12');assert.equal(savings.annual.status,'closed');
 const missing=api.resolve({historico:rows.filter((_,i)=>i!==3)},'2027-01','cdi');assert.equal(missing.annual.value,null);
 const duplicate=api.resolve({historico_ano:[{data:'01/12/2026',valor:.5},{data:'02/12/2026',valor:.6}]},'2027-01','savings');assert.equal(duplicate.month.value,null);
 assert.match(index,/marketBarV9344\.scrollTo\(\{left:target,behavior:'instant'\}\)/);
 assert.match(foundation,/===\x27focus\x27\?\x27Datas e fontes\x27:\x27Fontes e metodologia\x27/);
 assert.match(index,/\['previous','Mês ant\.','Mês anterior'\]/);
 const css=fs.readFileSync('mobile-foundation-v932860.css','utf8').split('/* R417 —')[1];
 assert.match(css,/data-v875-view="mercado"[\s\S]*position:sticky/);assert.doesNotMatch(css,/#(?:[0-9a-f]{6})\b/i);
 console.log('R417: rollover, zero/partial, gaps, ambiguous savings, original data unchanged, horizontal navigation, Focus exception and token scope PASS');
}

// R418: use the same displayed month as anchor for the previous month, while desktop keeps its original model.
{
 const start=index.indexOf('function r144Model('),end=index.indexOf('function activeViewMode()',start);
 const context={window:{radarPeriodR417:{today:()=> '2027-01'}},jsonData:{atualizado_em:'01/01/2027',cards:{ipca:{label_mes:'nov/26',acum_ano:4}}},monthsForRange:()=>[{key:'2026-11',cdi:1,ipca:.36},{key:'2026-12',cdi:1.07},{key:'2027-01',cdi:null}],valid:v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v)),Intl,Date};
 vm.runInNewContext(index.slice(start,end),context);
 const {window:w}=context;
 assert.equal(w.__marketSummaryR417('current','usd').keys.join(),'2026-12');
 assert.equal(w.__marketSummaryR417('previous','usd').keys.join(),'2026-11');
 assert.ok(Math.abs(w.__marketSummaryR417('previous','usd').values.ipca-.36)<1e-9);
 assert.equal(w.__marketSummaryR417('year','usd').keys.at(-1),'2026-12');
 assert.equal(w.__marketSummaryR144('previous','usd').keys.join(),'2026-12');
 console.log('R418 month and previous distinct on year rollover; desktop reference unchanged PASS');
}

// R419 — exercise the actual mobile presentation functions across different years,
// zeros, gaps and complete horizons (the shared projection model is never altered).
{
 const source=boot(index,'mobile-focus-v9328115-js');
 const start=source.indexOf('function available('),end=source.indexOf('function node(');
 const c={};vm.createContext(c);vm.runInContext(source.slice(start,end)+';this.api={available,trajectory,sentence,summary};',c);
 const pts=(years,values)=>years.map((y,i)=>({year:String(y),value:values[i]}));
 const years=[2031,2032,2033,2034],selic=pts(years,[null,12.75,11,10.5]);
 assert.equal(c.api.trajectory(selic).kind,'down');assert.equal(c.api.summary([{name:'Selic',points:selic}])[0].label,'Queda de 2032 a 2034');
 assert.match(c.api.sentence('Selic',selic),/recua no horizonte disponível \(2032–2034\)/);
 assert.equal(c.api.trajectory(pts(years,[0,null,0,null])).kind,'flat');
 assert.equal(c.api.trajectory(pts(years,[null,null,0,null])).kind,'missing');
 const up=pts(years,[1,2,1,0]),down=pts(years,[2,1,2,3]);
 assert.equal(c.api.trajectory(up).kind,'upDown');assert.equal(c.api.trajectory(down).kind,'downUp');
 assert.notEqual(c.api.summary([{name:'IPCA',points:up}])[0].mark,c.api.summary([{name:'PIB',points:down}])[0].mark);
 assert.match(source,/points\.length===1\?160:34\+i\*252\/\(points\.length-1\)/);
 assert.match(source,/points\.length>=2\?last\.value-first\.value:null/);
 assert.doesNotMatch(source,/selicReferenceR359|data-r359-vigente/);
 assert.match(index,/data-r419-default/);assert.match(index,/radar_mobile_compare_recent_v1/);
 const css=fs.readFileSync('mobile-foundation-v932860.css','utf8').split('@layer radarMobileR419')[1];
 assert.ok(css&&css.includes('@media(max-width:820px)'));assert.doesNotMatch(css,/#[0-9a-f]{6}\b/i);
 console.log('R419 available Focus series, year-generic trend, zero, gaps, direction icons, default ranking filters and mobile scope PASS');
}
