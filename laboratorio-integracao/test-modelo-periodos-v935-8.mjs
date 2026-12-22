import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildPeriodView,decimalCompare} from "./modelo-periodos-v935-8.mjs";
const flags={homologado:false,publicar:false,aplicar:false};
const periods=["dia","mes","ano","12m"];
function make(){
  const recent="2026-12-18",prior="2026-12-08",a="2026-12-07",b="2026-12-17",c="2026-11-30";
  const v=(p,date,ret,sim=false)=>({estado:sim?"simulado":"preservado",referencia:date,avaliacao:sim?"candidato_simulacao":"fora_escopo_v935_7",motivos:[],valor:{status:"calculado_preliminar",base:p==="dia"?(date===recent?b:a):c,fim:date,dias_cdi:p==="dia"?1:6,cdi_pct:"0.0500",retorno_pct:ret,percentual_cdi:"20"},...flags});
  const r=(id,sim)=>({siico:id,cnpj:"1234567890123"+id,nome:"Fundo "+id,categoria:"RF",subclasse:"",estado:sim?"simulacao_parcial":"origem_preservada",cota_publicada:{data:prior,valor:"1"},cota_cvm_observada:{data:recent,valor:"1.1"},periodos:Object.fromEntries(periods.map(p=>[p,v(p,p==="dia"&&sim?recent:prior,id,p==="dia"&&sim)])),...flags});
  // Dois simulados na data recente e um preservado na antiga. Mês inalterado.
  const rs=[r("1",true),r("2",true),r("3",false)], gs=[];
  for(const p of periods){
    const distinct=new Map();
    for(const r of rs){const v=r.periodos[p].valor,k=JSON.stringify([v.base,v.fim,v.dias_cdi]);if(!distinct.has(k))distinct.set(k,{periodo:p,base:v.base,fim:v.fim,cdi_pct:"0.05",dias_cdi:v.dias_cdi,siicos:[],total:0});distinct.get(k).siicos.push(r.siico);distinct.get(k).total++;}
    gs.push(...distinct.values());
  }
  return {versao:"935.8",modo:"simulacao_por_periodo_nao_consumir",resumo:{total:3,fundos_simulados:2,periodos_simulados:2,cotas_publicadas_alteradas:0,promocoes:0,preservacao_periodos:Object.fromEntries(periods.map(p=>[p,p==="dia"?{simulado:2,preservado:1}:{preservado:3}])),referencias_por_periodo:Object.fromEntries(periods.map(p=>[p,p==="dia"?{[recent]:2,[prior]:1}:{[prior]:3}]))},registros:rs,grupos_comparaveis:gs,...flags};
}
const test=make(),v=buildPeriodView(test);
assert(v.compare(["1","2"],"dia").comparavel);
assert(!v.compare(["1","3"],"dia").comparavel);
assert(!("retorno" in v.compare(["1","3"],"dia").fundos[0]));
assert(v.compare(["1","3"],"mes").comparavel);
assert.equal(v.catalog({periodo:"dia",reference:"2026-12-18"}).length,2);
assert.throws(()=>v.catalog({reference:"2026-12-18"}));
assert.throws(()=>v.ranking("dia",""));
assert.equal(v.ranking("dia",v.groups("dia")[0].key).fundos[0].siico,"2");
assert.equal(v.getFund("1").cota_publicada.data,"2026-12-08");
assert.equal(v.getFund("1").periodos.mes.referencia,"2026-12-08");
assert.equal(decimalCompare("0.123456789012345678901","0.123456789012345678902"),-1);
assert.equal(decimalCompare("0E-20","0.000"),0);
assert.equal(decimalCompare("-10","-2"),-1);
const tamper=f=>{const c=structuredClone(test);f(c);assert.throws(()=>buildPeriodView(c));};
tamper(c=>c.grupos_comparaveis[0].siicos.push("3"));
tamper(c=>c.registros[0].periodos.dia.referencia="2026-12-08");
tamper(c=>c.registros[0].periodos.dia.publicar=true);
tamper(c=>c.registros[0].periodos.mes.referencia="2026-12-18");
tamper(c=>c.grupos_comparaveis.pop());
tamper(c=>c.registros[0].periodos.dia.valor.cdi_pct="0.07");
tamper(c=>c.registros[1].siico="1");
console.log("20 verificações sintéticas de modelo passaram");
if(process.argv[2]){
  const payload=JSON.parse(readFileSync(process.argv[2],"utf8")),model=buildPeriodView(payload);
  const all=model.catalog();assert.equal(all.length,210);
  assert.equal(model.control().resumo.periodos_simulados,49);
  assert.equal(model.control().resumo.fundos_simulados,26);
  assert.equal(model.control().resumo.cotas_publicadas_alteradas,0);
  let pares=0,grupos=0,incompativeis=0;
  for(const p of periods){
    const gs=model.groups(p);
    for(const g of gs){
      grupos++;
      const rank=model.ranking(p,g.key);
      assert.equal(rank.fundos.length,g.total);
      for(let i=0;i<rank.fundos.length;i++){
        const r=rank.fundos[i];
        assert.equal(r.referencia,g.fim);assert.equal(r.base,g.base);assert.equal(r.posicao,i+1);
        if(i)assert(decimalCompare(rank.fundos[i-1].retorno,r.retorno)>=0);
      }
      if(g.total>=2){assert(model.compare(g.siicos.slice(0,Math.min(6,g.total)),p).comparavel);pares++;}
    }
    // Testa todo par entre grupos distintos, nunca misturar datas/bases/CDI.
    for(let i=0;i<gs.length;i++)for(let j=i+1;j<gs.length;j++){
      const r=model.compare([gs[i].siicos[0],gs[j].siicos[0]],p);
      assert(!r.comparavel&&r.fundos.every(f=>!("retorno" in f)));incompativeis++;
    }
    const os=all.filter(r=>r.periodos[p].estado==="indisponivel");
    if(os.length&&gs.length){assert(!model.compare([os[0].siico,gs[0].siicos[0]],p).comparavel);incompativeis++;}
  }
  const s=all.filter(r=>r.estado==="simulacao_parcial");
  for(const r of s){
    assert.equal(r.cota_publicada.data,"2026-12-08");
    assert.equal(r.cota_cvm_observada.data,"2026-12-18");
    for(const p of ["ano","12m"])assert.notEqual(r.periodos[p].estado,"simulado");
  }
  console.log(JSON.stringify({fundos:all.length,grupos,comparacoes_validas:pares,comparacoes_rejeitadas:incompativeis,simulados:s.length}));
}
