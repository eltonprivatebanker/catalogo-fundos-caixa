import {verifyPublication,newerVerifiedCycle,RELEASE} from './autorizacao-publicacao-v936-3.mjs';
import {CYCLE} from './ciclo-periodos-v936-3.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {connectPeriods,HASH_PAYLOAD,HASH_PUBLICADO,fetchVerifiedPayload} from './ponte-periodos-v936-3.mjs';
const legacyFile=process.argv[2]||'laboratorio-integracao/previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json';
const bytes=fs.readFileSync(legacyFile);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),HASH_PUBLICADO);
const legacy=JSON.parse(bytes),encoded=fs.readFileSync(new URL('./dados-periodos-v936-3.b64',import.meta.url),'utf8'),unpacked=gunzipSync(Buffer.from(encoded,'base64'));
assert.equal(crypto.createHash('sha256').update(unpacked).digest('hex'),HASH_PAYLOAD);
const payload=JSON.parse(unpacked);
const baseline=JSON.stringify(legacy),evidence=JSON.stringify(payload);
const {view,summary}=connectPeriods(payload,legacy,{hash:HASH_PUBLICADO});
assert.equal(summary.fundos,210);assert.equal(summary.periodos_preservados,788);assert.equal(summary.periodos_simulados,52);assert.equal(summary.fundos_simulados,26);assert.equal(summary.publicar,false);assert.equal(summary.referencia_cvm,"2026-12-21");assert.equal(summary.run,51269828033);
assert.equal(summary.retificacoes,3);
assert.equal(verifyPublication(CYCLE,summary),RELEASE);
assert.throws(()=>verifyPublication({...CYCLE,sha256_payload:'0'.repeat(64)},summary),/Autorização/);
assert.throws(()=>verifyPublication(CYCLE,{...summary,periodos_simulados:53}),/Autorização/);
assert(newerVerifiedCycle({legacy,hash:'1'.repeat(64),run:RELEASE.run_financeiro+1,reserve:false}));
assert(!newerVerifiedCycle({legacy,hash:'1'.repeat(64),run:RELEASE.run_financeiro,reserve:false}));
assert(!newerVerifiedCycle({legacy,hash:'1'.repeat(64),run:RELEASE.run_financeiro+1,reserve:true}));
assert(!newerVerifiedCycle({legacy:null,hash:'1'.repeat(64),run:RELEASE.run_financeiro+1,reserve:false}));
for(const sid of ['7990','7991','7992']){
 const f=view.getFund(sid);assert.equal(f.periodos.dia.referencia,'2026-12-21');assert.equal(f.periodos.dia.retificacao_historica.siart,sid);
 assert.equal(f.periodos.mes.referencia,'2026-12-21');assert.equal(f.periodos.ano.estado,'indisponivel');assert.equal(f.periodos['12m'].estado,'indisponivel');
}
assert.equal(view.groups('dia')[0].total,199);
const wrong=structuredClone(payload);delete wrong.registros.find(r=>r.siico==='7990').periodos.dia.retificacao_historica;
assert.throws(()=>connectPeriods(wrong,legacy,{hash:HASH_PUBLICADO}),/Retificação/);
assert.equal(JSON.stringify(legacy),baseline);assert.equal(JSON.stringify(payload),evidence);
for(const p of ['dia','mes','ano','12m']){
 const groups=view.groups(p);assert.equal(groups.length,2);
 for(const g of groups){const ranking=view.ranking(p,g.key);assert.equal(ranking.fundos.length,g.total);assert.equal(view.compare(g.siicos.slice(0,2),p).comparavel,true);}
 assert.equal(view.compare([groups[0].siicos[0],groups[1].siicos[0]],p).comparavel,false);
}
assert.throws(()=>connectPeriods(payload,legacy,{hash:'0'.repeat(64)}),/mudou/);
assert.throws(()=>connectPeriods(payload,legacy,{hash:HASH_PUBLICADO,reserve:true}),/reserva/);
for(const mutate of [
 x=>x.registros[0].registro_fonte.cnpj_caixa='00000000000000',
 x=>x.registros[0].registro_fonte.cota_data_comum='99.9',
 x=>x.registros[0].registro_fonte.rentabilidades.ano.retorno_pct='99.9',
 x=>x.registros[1].siico=x.registros[0].siico,
 x=>x.publicar=true,
]){
 const copy=structuredClone(legacy);mutate(copy);assert.throws(()=>connectPeriods(payload,copy,{hash:HASH_PUBLICADO}));
}
const bad=structuredClone(payload);bad.origem.referencia_cvm="2026-12-18";assert.throws(()=>connectPeriods(bad,legacy,{hash:HASH_PUBLICADO}),/Ciclo/);
const fetched=await fetchVerifiedPayload(new URL('https://example.invalid/data'),async()=>new Response(encoded));
assert.deepEqual(fetched,payload);
await assert.rejects(fetchVerifiedPayload(new URL('https://example.invalid/data'),async()=>new Response(Buffer.from('invalid').toString('base64'))));
console.log('PASSOU: 210 identidades, 788 objetos preservados, 52 períodos simulados, 8 grupos, 8 rankings, comparação equivalente e rejeição de divergências; dados originais imutáveis.');
