import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {connectPeriods,HASH_PAYLOAD,HASH_PUBLICADO,fetchVerifiedPayload} from './ponte-periodos-v936-2.mjs';
const legacyFile=process.argv[2]||'laboratorio-integracao/previa-seletiva-v933-4/run-51269828033-1/previa-dinamica-v932-9-5.json';
const bytes=fs.readFileSync(legacyFile);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),HASH_PUBLICADO);
const legacy=JSON.parse(bytes),encoded=fs.readFileSync(new URL('./dados-periodos-v936-2.b64',import.meta.url),'utf8'),unpacked=gunzipSync(Buffer.from(encoded,'base64'));
assert.equal(crypto.createHash('sha256').update(unpacked).digest('hex'),HASH_PAYLOAD);
const payload=JSON.parse(unpacked);
const baseline=JSON.stringify(legacy),evidence=JSON.stringify(payload);
const {view,summary}=connectPeriods(payload,legacy,{hash:HASH_PUBLICADO});
assert.equal(summary.fundos,210);assert.equal(summary.periodos_preservados,791);assert.equal(summary.periodos_simulados,49);assert.equal(summary.fundos_simulados,26);assert.equal(summary.publicar,false);assert.equal(summary.referencia_cvm,"2026-12-21");assert.equal(summary.run,51269828033);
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
console.log('PASSOU: 210 identidades, 791 objetos preservados, 49 períodos simulados, 8 grupos, 8 rankings, comparação equivalente e rejeição de divergências; dados originais imutáveis.');
