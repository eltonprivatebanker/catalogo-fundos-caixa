import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {CYCLE} from './ciclo-periodos-v936-3.mjs';
import {connectPeriods} from './ponte-periodos-v936-3.mjs';
import {verifyPublication} from './autorizacao-publicacao-v936-3.mjs';
import {createNativeBridge,loadNativeBridge,PERIOD_FIELDS} from './ponte-layout-nativo-v936-9.mjs';
const basePath=process.argv[2]||new URL('./previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json',import.meta.url);
const assetPath=process.argv[3]||new URL('./base-comercial-v932-2/fundos.json',import.meta.url);
const pkg=readFileSync(new URL('./dados-periodos-v936-3.b64',import.meta.url));
const raw=readFileSync(basePath),assetRaw=readFileSync(assetPath);
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),CYCLE.sha256_financeiro_publicado);
assert.equal(sha(assetRaw),CYCLE.sha256_asset);
assert.equal(sha(pkg),CYCLE.sha256_b64);
const decoded=gunzipSync(Buffer.from(pkg.toString().trim(),'base64'));
assert.equal(sha(decoded),CYCLE.sha256_payload);
const payload=JSON.parse(decoded),legacy=JSON.parse(raw),asset=JSON.parse(assetRaw);
const connected=connectPeriods(payload,legacy,{hash:sha(raw)});
verifyPublication(CYCLE,connected.summary);
const rows=asset.map(r=>({codfundo:String(r.co_siico00||r.co_siico).replace(/^0+(?=\d)/,''),CNPJ:r.nu_cnpj,Fundo:r.no_fundo,Perfis:r.no_perfil_risco}));
const original=structuredClone(rows);
const bridge=createNativeBridge(connected.view,rows);
assert.equal(bridge.total,210);
assert.deepEqual(rows,original);
let checked=0,missing=0,independent=0,corrected=0;
const byId=new Map(rows.map(r=>[r.codfundo,r]));
for(const f of payload.registros){
 const row=byId.get(f.siico),q=bridge.quotes(row);
 assert.equal(q.publicada?.valor??null,f.cota_publicada.valor);
 assert.equal(q.publicada?.data??null,f.cota_publicada.data);
 assert.equal(q.observada?.valor??null,f.cota_cvm_observada?.valor??null);
 for(const p of Object.keys(PERIOD_FIELDS)){
  const t=f.periodos[p],data=bridge.period(row,p),cell=bridge.cell(row,p);
  assert.equal(data.referencia,t.referencia);
  assert.equal(data.valor,t.valor.retorno_pct??null);
  assert.equal(data.percentualCDI,t.valor.percentual_cdi??null);
  assert.equal(data.base,t.referencia?t.valor.base:null);
  assert.equal(data.retificacao,!!t.retificacao_historica);
  assert.equal(cell.data,t.referencia?t.referencia.split('-').reverse().join('/'):'');
  if(!data.disponivel){missing++;assert.equal(cell.texto,'—');assert.equal(data.valor,null);}
  else if(data.referencia!==q.publicada?.data)independent++;
  if(data.retificacao)corrected++;
  checked++;
 }
}
assert.equal(checked,840);assert.equal(independent,52);assert.equal(corrected,3);
const duo=byId.get('7990');
assert.equal(bridge.quotes(duo).publicada.data,'2026-12-08');
assert.equal(bridge.quotes(duo).observada.data,'2026-12-21');
assert.equal(bridge.cell(duo,'dia').data,'21/12/2026');
assert.equal(bridge.cell(duo,'ano').texto,'—');
assert.equal(bridge.cell(duo,'mes').tom,'negative');
for(const p of Object.keys(PERIOD_FIELDS)){
 for(const g of bridge.groups(p)){
  const expected=connected.view.ranking(p,g.key),actual=bridge.groupRows(p,g.key);
  assert.deepEqual(actual.linhas.map(x=>x.resultado),expected.fundos);
  const chosen=actual.linhas.slice(0,2).map(x=>x.linha);
  if(chosen.length===2)assert.equal(bridge.compare(chosen,p).comparavel,true);
  const outside=rows.find(r=>!g.siicos.includes(r.codfundo));
  if(chosen.length&&outside)assert.equal(bridge.compare([chosen[0],outside],p).comparavel,false);
  const filtered=bridge.filterReference(rows,p,g.fim);
  assert.ok(g.siicos.every(id=>filtered.includes(byId.get(id))));
 }
}
const changed=structuredClone(rows);changed[0].CNPJ='00000000000000';
assert.throws(()=>createNativeBridge(connected.view,changed),/Identidade/);
assert.throws(()=>createNativeBridge(connected.view,rows.slice(1)),/Universo/);
const duplicate=rows.slice();duplicate[1]=duplicate[0];
assert.throws(()=>createNativeBridge(connected.view,duplicate),/Identidade/);
assert.throws(()=>bridge.period({...rows[0]},'dia'),/não vinculada/);
assert.throws(()=>bridge.period(rows[0],'x'),/Período/);
const exposed=bridge.period(duo,'dia');exposed.valor=999;
assert.notEqual(bridge.period(duo,'dia').valor,999);
const fetcher=async()=>new Response(pkg);
const loaded=await loadNativeBridge(rows,{legacy,hash:sha(raw),run:CYCLE.run,fetcher});
assert.deepEqual(loaded.period(duo,'dia'),bridge.period(duo,'dia'));
const parallelLoaded=await loadNativeBridge(rows,{legacy,hash:sha(raw),run:CYCLE.run,fetcher,parallel:true});
for(const r of rows)for(const p of Object.keys(PERIOD_FIELDS))assert.deepEqual(parallelLoaded.period(r,p),loaded.period(r,p));
const requests=[];
const failed=loadNativeBridge(rows,{legacy,hash:'a'.repeat(64),run:CYCLE.run+1,parallel:true,fetcher:url=>{requests.push(String(url));return Promise.reject(Error('network test'));}});
assert.equal(requests.length,2,'Both mobile native reads start together');
await assert.rejects(failed,/Base de períodos indisponível|network test/);
await assert.rejects(loadNativeBridge(rows,{legacy,hash:sha(raw),run:CYCLE.run,reserve:true,fetcher}),/reserva/);
await assert.rejects(loadNativeBridge(rows,{legacy,hash:'0'.repeat(64),run:CYCLE.run,fetcher}),/mudou/);
console.log(JSON.stringify({fundos:bridge.total,periodos:checked,indisponiveis:missing,referencias_independentes:independent,retificacoes:corrected,grupos:'todos conferidos',identidade:'SIART + CNPJ',publicacao:'nenhuma'},null,2));
