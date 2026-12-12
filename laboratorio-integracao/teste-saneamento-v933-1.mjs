// V933.1 — teste isolado, sem navegador e sem alterar dados.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const file=fileURLToPath(new URL("./sanear-financeiro-v933-1.mjs",import.meta.url));
const report=JSON.parse(execFileSync(process.execPath,[file],{encoding:"utf8",maxBuffer:20*1024*1024}));
assert.equal(report.versao,"933.1");
assert.equal(report.registros.length,210);
assert.equal(new Set(report.registros.map(r=>r.siico)).size,210);
assert.equal(report.gate.liberar,false);
assert.equal(report.gate.politica_publicacao_automatica,false);
for(const r of [report,...report.registros])for(const key of ["homologado","publicar","aplicar"])assert.equal(r[key],false);
for(const r of report.registros){
 if(!r.referencia){assert.equal(r.cota,null);assert.ok(Object.values(r.periodos).every(p=>p.grupo_comparavel===null));}
 for(const p of Object.values(r.periodos))if(p.grupo_comparavel){assert.equal(p.status,"calculado_preliminar");assert.equal(p.fim,r.referencia);}
 if(r.classificacao==="referencia_anterior")assert.ok(r.referencia<report.referencia_mais_recente);
 if(r.classificacao==="referencia_recente_preliminar")assert.equal(r.referencia,report.referencia_mais_recente);
}
if(report.origem.run_id===48929195672&&report.origem.tentativa===1){
 assert.deepEqual(report.resumo.classificacoes,{fii_fonte_especifica:3,identidade_pendente:2,pre_operacional:1,referencia_anterior:25,referencia_recente_preliminar:179});
 assert.equal(report.resumo.pendencias.ancora_divergente,25);
 assert.equal(report.resumo.pendencias.outra_identidade_historica,2);
 assert.equal(report.resumo.pendencias.ids_cadastrais_alterados,179);
 assert.equal(report.resumo.periodos["12m"].calculado_preliminar,183);
 assert.equal(report.resumo.periodos["12m"].historico_insuficiente,21);
 assert.equal(report.resumo.grupos_comparaveis,8);
}
console.log("V933.1: auditoria isolada OK",JSON.stringify(report.resumo));
