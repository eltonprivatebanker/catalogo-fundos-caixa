// V935.8 - modelo experimental com referência explícita por período.
// Não é importado pelo frontend público. Não aceita payload legado.
const PERIODS=["dia","mes","ano","12m"];
const assert=(x,m)=>{if(!x)throw Error(m);};
const experimental=x=>assert(x&&["homologado","publicar","aplicar"].every(k=>x[k]===false),"Modo experimental obrigatório");
function period(p){assert(PERIODS.includes(p),"Período inválido");return p;}
function iso(s){return typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;}
function norm(value){
  assert(typeof value==="number"||typeof value==="string","Decimal ausente");
  const m=String(value).match(/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
  assert(m&&Number.isFinite(Number(value)),"Decimal inválido");
  const exp=Number(m[4]||0),digits=m[2]+(m[3]||"");
  assert(Number.isSafeInteger(exp)&&Math.abs(exp)<=512&&digits.length<=512,"Decimal excessivo");
  const place=m[2].length+exp;
  let a,b;
  if(place<=0){a="0";b="0".repeat(-place)+digits;}
  else if(place>=digits.length){a=digits+"0".repeat(place-digits.length);b="";}
  else{a=digits.slice(0,place);b=digits.slice(place);}
  a=a.replace(/^0+(?=\d)/,"");b=b.replace(/0+$/,"");
  if(a==="0"&&!b)return "0";
  return (m[1]==="-"?"-":"")+a+(b?"."+b:"");
}
function decimalCompare(x,y){
  const a=norm(x),b=norm(y),an=a.startsWith("-"),bn=b.startsWith("-");
  if(an!==bn)return an?-1:1;
  const [ai,af=""]=a.replace(/^-/,"").split("."),[bi,bf=""]=b.replace(/^-/,"").split(".");
  let n=ai.length-bi.length||((ai>bi)-(ai<bi));
  if(!n){const len=Math.max(af.length,bf.length),aa=af.padEnd(len,"0"),bb=bf.padEnd(len,"0");n=(aa>bb)-(aa<bb);}
  return an?-Math.sign(n):Math.sign(n);
}
function key(p,v){return JSON.stringify([p,v.base,v.fim,norm(v.cdi_pct),v.dias_cdi]);}
const sortedKeys=x=>Object.keys(x).sort();
const counts=list=>Object.fromEntries([...list.reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map()).entries()].sort());
const eqCounts=(a,b)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort());
export function buildPeriodView(payload){
  experimental(payload);
  assert(payload.versao==="935.8"&&payload.modo==="simulacao_por_periodo_nao_consumir","Schema incompatível");
  const data=structuredClone(payload), rows=data.registros,byId=new Map(), buckets=new Map();
  assert(Array.isArray(rows)&&rows.length===data.resumo.total&&rows.length>0,"Cobertura inválida");
  let simulated=0,funds=0;
  for(const r of rows){
    experimental(r);
    assert(typeof r.siico==="string"&&/^\d+$/.test(r.siico)&&!byId.has(r.siico)&&typeof r.cnpj==="string"&&/^\d{14}$/.test(r.cnpj),"SIART/CNPJ inválido ou duplicado");
    byId.set(r.siico,r);
    const c=r.cota_publicada,o=r.cota_cvm_observada;
    assert(c&&((c.valor===null&&c.data===null)||(iso(c.data)&&decimalCompare(c.valor,0)>0)),"Cota publicada inválida");
    if(o)assert(iso(o.data)&&decimalCompare(o.valor,0)>0&&(!c.data||o.data>=c.data),"Cota observada inválida");
    assert(JSON.stringify(sortedKeys(r.periodos))===JSON.stringify([...PERIODS].sort()),"Períodos divergentes");
    let sim=0;
    for(const p of PERIODS){
      const t=r.periodos[p],v=t.valor;experimental(t);
      assert(v&&["simulado","preservado","indisponivel"].includes(t.estado)&&Array.isArray(t.motivos),"Estado inválido");
      const valid=v.status==="calculado_preliminar";
      if(!valid){
        assert(t.estado==="indisponivel"&&t.referencia===null&&["retorno_pct","cdi_pct","percentual_cdi"].every(k=>v[k]===null||v[k]===undefined),"Ausência incoerente");
        continue;
      }
      assert(t.estado!=="indisponivel"&&iso(v.base)&&iso(v.fim)&&v.base<v.fim&&t.referencia===v.fim&&Number.isSafeInteger(v.dias_cdi)&&v.dias_cdi>0&&decimalCompare(v.cdi_pct,0)>0,"Período incompatível");
      norm(v.retorno_pct);norm(v.percentual_cdi);
      if(t.estado==="simulado"){
        assert(["dia","mes"].includes(p)&&o&&c.data&&t.referencia===o.data&&t.referencia>c.data&&t.avaliacao==="candidato_simulacao"&&t.motivos.length===0,"Simulação não permitida");
        sim++;simulated++;
      }else assert(t.referencia===c.data,"Período preservado mudou de data");
      const k=key(p,v);
      if(!buckets.has(k))buckets.set(k,[]);
      buckets.get(k).push(r.siico);
    }
    assert(r.estado===(sim?"simulacao_parcial":"origem_preservada"),"Estado do fundo incompatível");
    if(sim)funds++;
  }
  assert(simulated===data.resumo.periodos_simulados&&funds===data.resumo.fundos_simulados&&data.resumo.cotas_publicadas_alteradas===0&&data.resumo.promocoes===0,"Resumo incompatível");
  for(const p of PERIODS){
    assert(eqCounts(counts(rows.map(r=>r.periodos[p].estado)),data.resumo.preservacao_periodos[p]),"Resumo de estado incompatível");
    assert(eqCounts(counts(rows.map(r=>r.periodos[p].referencia||"indisponivel")),data.resumo.referencias_por_periodo[p]),"Resumo de datas incompatível");
  }
  const declared=new Map();
  for(const g of data.grupos_comparaveis){
    period(g.periodo);
    const k=JSON.stringify([g.periodo,g.base,g.fim,norm(g.cdi_pct),g.dias_cdi]);
    assert(buckets.has(k)&&!declared.has(k)&&g.siicos.length===g.total&&JSON.stringify([...buckets.get(k)].sort())===JSON.stringify([...g.siicos].sort()),"Grupo incompatível");
    declared.set(k,{...g,key:k});
  }
  assert(declared.size===buckets.size,"Cobertura de grupos incompleta");
  function getFund(id){const r=byId.get(String(id));return r?structuredClone(r):null;}
  function listGroups(p){period(p);return [...declared.values()].filter(g=>g.periodo===p).sort((a,b)=>b.fim.localeCompare(a.fim)||b.base.localeCompare(a.base)).map(g=>structuredClone(g));}
  function catalog({search="",category="",periodo=null,reference=null}={}){
    if(periodo!==null)period(periodo);
    assert(reference===null||periodo!==null,"Filtro de referência exige período");
    const q=String(search).toLocaleLowerCase("pt-BR");
    return rows.filter(r=>(!category||r.categoria===category)&&(!reference||(r.periodos[periodo].referencia||"indisponivel")===reference)&&[r.nome,r.siico,r.cnpj].join(" ").toLocaleLowerCase("pt-BR").includes(q)).map(r=>structuredClone(r));
  }
  function selected(r,p){
    const t=r.periodos[p],v=t.valor;
    return {siico:r.siico,nome:r.nome,categoria:r.categoria,referencia:t.referencia,base:v.base,estado:t.estado,avaliacao:t.avaliacao,retorno:v.retorno_pct,percentual_cdi:v.percentual_cdi};
  }
  function compare(ids,p){
    period(p);assert(Array.isArray(ids),"Seleção inválida");
    const distinct=[...new Set(ids.map(String))];assert(distinct.length===ids.length&&distinct.length>=2&&distinct.length<=6&&distinct.every(id=>byId.has(id)),"Seleção inválida");
    const funds=distinct.map(id=>byId.get(id)),g=listGroups(p).find(g=>distinct.every(id=>g.siicos.includes(id)));
    if(!g)return {comparavel:false,motivo:"intervalo_diferente_ou_indisponivel",periodo:p,fundos:funds.map(r=>({siico:r.siico,nome:r.nome,referencia:r.periodos[p].referencia,base:r.periodos[p].valor.base,estado:r.periodos[p].estado}))};
    return {comparavel:true,grupo:g,fundos:funds.map(r=>selected(r,p))};
  }
  function ranking(p,k,{category=""}={}){
    const g=listGroups(p).find(x=>x.key===k);assert(g,"Grupo comparável obrigatório");
    const funds=g.siicos.map(id=>byId.get(id)).filter(r=>!category||r.categoria===category).sort((a,b)=>decimalCompare(b.periodos[p].valor.retorno_pct,a.periodos[p].valor.retorno_pct)||a.siico.localeCompare(b.siico));
    return {grupo:g,fundos:funds.map((r,i)=>({...selected(r,p),posicao:i+1}))};
  }
  return {getFund,catalog,groups:listGroups,compare,ranking,control:()=>({modo:data.modo,resumo:structuredClone(data.resumo),homologado:false,publicar:false,aplicar:false})};
}
export {decimalCompare};
