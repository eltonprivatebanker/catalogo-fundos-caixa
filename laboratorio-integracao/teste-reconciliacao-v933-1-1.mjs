import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {reconciliar} from "./reconciliar-v933-1-1.mjs";
const file=fileURLToPath(new URL("./reconciliar-v933-1-1.mjs",import.meta.url));
const r=JSON.parse(execFileSync(process.execPath,[file],{encoding:"utf8",maxBuffer:20*1024*1024}));
assert.equal(r.registros.length,210);
assert.equal(new Set(r.registros.map(x=>x.siico)).size,210);
assert.equal(r.gate.liberar,false);
for(const x of [r,...r.registros])for(const k of ["homologado","publicar","aplicar"])assert.equal(x[k],false);
for(const x of r.registros){
 if(x.outras_identidades&&x.referencia)assert.equal(x.status,"segregar_identidade_historica");
 if(x.status.startsWith("classe_id_")){assert.ok(x.ancoras_exatas>=2);assert.equal(x.ancoras_divergentes.length,0);assert.equal(x.campos_estaveis_divergentes.length,0);}
}
if(r.origem.run_id===48929195672&&r.origem.tentativa===1){
 assert.equal(r.resumo.identidades_propostas,179);
 assert.equal(r.resumo.identidades_estaveis_nos_campos_financeiros,179);
 assert.equal(r.resumo.total_ancoras_divergentes,28);
 assert.equal(r.resumo.status.segregar_identidade_historica,2);
 assert.equal(r.resumo.status.reconciliar_ancoras,24);
 assert.equal(r.resumo.status.fii_fonte_propria,3);
 assert.equal(r.resumo.status.identidade_pendente,2);
 assert.equal(r.resumo.status.pre_operacional,1);
 assert.equal(r.resumo.status.classe_id_estavel_preliminar+r.resumo.status.classe_id_alterado_preliminar,178);
}
const identity={cnpj_financeiro:"123",id_subclasse:null,tipo_fundo:"FI",tipo_classe:"FIF",id_registro_classe:"1"};
const row={siico:"1",data_referencia_financeira:"2026-12-09",cota_publica_reproduzida:"1",identidade_proposta:{...identity,id_registro_classe:"2"},registro_fonte:{candidato:identity,financeiro:{},asset:{ancoras:[{status:"exata"},{status:"exata"}]}}};
assert.equal(reconciliar({registros:[row]}).registros[0].status,"classe_id_alterado_preliminar");
row.identidade_proposta.cnpj_financeiro="456";
assert.equal(reconciliar({registros:[row]}).registros[0].status,"evidencia_insuficiente");
row.registro_fonte.financeiro.datas_com_outra_identidade=1;
assert.equal(reconciliar({registros:[row]}).registros[0].status,"segregar_identidade_historica");
console.log("V933.1.1: OK",JSON.stringify(r.resumo));
