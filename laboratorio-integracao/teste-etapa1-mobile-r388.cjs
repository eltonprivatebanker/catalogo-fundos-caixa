const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const app=fs.readFileSync(path.join(root,'app-previa-financeira-v932-9-5.js'),'utf8');
const copomSrc=index.slice(index.indexOf('function copomModel138('),index.indexOf('function copom(){',index.indexOf('function copomModel138(')));
const model=vm.runInNewContext(copomSrc+';copomModel138');
const agenda=vm.runInNewContext(app.slice(app.indexOf('const COPOM_2027_V932821 ='),app.indexOf('const COPOM_OFFICIAL_V932821 ='))+';COPOM_2027_V932821');
const prior={source:'BCB',rate:13.75};
const jan=model(2027,'2027-01-01',agenda,()=>null,prior);
assert.equal(jan.confirmed,0);assert.equal(jan.remaining,8);assert.equal(jan.next.decision,'2027-01-27');assert.equal(jan.initial,13.75);assert.equal(jan.last,null);assert.equal(jan.net,null);
const pending=model(2027,'2027-01-27',agenda,()=>null,prior);
assert.equal(pending.pending,1);assert.equal(pending.remaining,7);
const decided=model(2027,'2027-01-28',agenda,k=>k==='2027-01-27'?{source:'BCB',rate:13.5}:null,prior);
assert.equal(decided.confirmed,1);assert.equal(decided.counts.cut,1);assert.equal(decided.net,-0.25);
const core=app.slice(app.indexOf('function cdiHasCurrentYearR388('),app.indexOf('function formatarAtualizacaoHeader('));
function run(date,mobile,card){
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:''});return nodes.get(id);};
 class Clock extends Date{constructor(...a){super(...(a.length?a:[date]));} static now(){return +new Date(date);}}
 const context={Date:Clock,$:get,matchMedia:()=>({matches:mobile}),document:{documentElement:{hasAttribute:()=>mobile}},window:{matchMedia:()=>({matches:mobile})},_chartCdiYearV271:null,resolverCdiPeriodoV229:()=>14.14,setTimeout:()=>{}};
 vm.runInNewContext(core+';renderCdiYearHistory(input)',{...context,input:{cards:{cdi:card}}});
 return get;
}
const old={historico:[{key:'2026-12',label:'dez/2026',valor:1.02}],parcial_ref:'dez/2026',acum_ano_com_parcial:13.91};
let get=run('2026-12-31T12:00:00',true,old);assert.match(get('cdiAccumYearValueV271').textContent,/13,91%/);
get=run('2027-01-01T12:00:00',true,old);assert.equal(get('cdiAccumYearValueV271').textContent,'Aguardando divulgação');assert.match(get('cdiMonthCarouselV322').innerHTML,/2027/);assert.doesNotMatch(get('cdiMonthCarouselV322').innerHTML,/13,91|dez\/2026/);
get=run('2027-01-04T12:00:00',true,{...old,historico:[...old.historico,{key:'2027-01',label:'jan/2027',valor:0.05}],parcial_ref:'jan/2027',acum_ano_com_parcial:0.05});assert.match(get('cdiAccumYearValueV271').textContent,/0,05%/);
get=run('2027-01-01T12:00:00',false,old);assert.match(get('cdiAccumYearValueV271').textContent,/13,91%/);
get=run('2027-01-01T12:00:00',true,{historico:[]});assert.equal(get('cdiAccumYearValueV271').textContent,'Aguardando divulgação');
console.log('R388: Copom antes, durante e após primeira decisão; CDI 2026, virada, primeiro dado, desktop e histórico vazio: OK.');
