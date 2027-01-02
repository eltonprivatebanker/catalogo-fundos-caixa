// V932.9.5.2 — carregador experimental, sem importação no catálogo público.
// A origem confiável deve fornecer os hashes e a referência mínima.
// O manifesto não autoriza a si mesmo; não há fallback silencioso.
const PERIODS=["dia","mes","ano","12m"];
const fail=(condition,message)=>{if(!condition)throw new Error(message);};
const experimental=x=>fail(x && ["homologado","publicar","aplicar"].every(k=>x[k]===false),"Permissão incompatível");
const iso=x=>typeof x==="string" && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  Number.isFinite(Date.parse(x+"T00:00:00Z")) && new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
const hex=x=>typeof x==="string" && /^[a-f0-9]{64}$/.test(x);
const finite=x=>x!==null && x!=="" && (typeof x==="string"||typeof x==="number") && Number.isFinite(Number(x));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const counts=(list,key)=>Object.fromEntries([...list.reduce((m,x)=>m.set(key(x),(m.get(key(x))||0)+1),new Map()).entries()].sort());
function countEqual(a,b){return same(Object.fromEntries(Object.entries(a||{}).sort()),Object.fromEntries(Object.entries(b||{}).sort()));}
async function readChecked(url,expected,fetcher,cryptoProvider){
  fail(hex(expected),"Hash confiável ausente");
  const response=await fetcher(url,{cache:"no-store",credentials:"same-origin",redirect:"error"});
  fail(response.ok,"Arquivo indisponível: "+response.status);
  const bytes=await response.arrayBuffer();
  fail(bytes.byteLength>0 && bytes.byteLength<=20*1024*1024,"Tamanho de arquivo inválido");
  const hash=Array.from(new Uint8Array(await cryptoProvider.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  fail(hash===expected,"Integridade do arquivo divergente");
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
export function validatePreview(manifest,payload,trust){
  experimental(manifest);experimental(payload);
  fail(manifest.versao==="932.9.5" && payload.versao===manifest.versao &&
    manifest.modo==="previa_isolada_nao_consumir" && payload.modo===manifest.modo,"Versão ou modo incompatível");
  fail(manifest.arquivo==="previa-dinamica-v932-9-5.json" && hex(manifest.sha256),"Arquivo de prévia incompatível");
  fail(iso(trust.referenceDate)&&hex(trust.publicHash)&&hex(trust.assetHash)&&Number.isSafeInteger(trust.total)&&trust.total>0,"Parâmetros confiáveis inválidos");
  for(const x of [manifest,payload]){
    fail(x.referencia_publica===trust.referenceDate && x.sha256_referencia_publica===trust.publicHash &&
      x.sha256_asset===trust.assetHash,"Referência pública incompatível");
  }
  fail(hex(manifest.sha256_simulacao) && payload.sha256_simulacao===manifest.sha256_simulacao,"Proveniência incompatível");
  fail(same(manifest.resumo,payload.resumo),"Resumo do manifesto divergente");
  const rows=payload.registros;
  fail(Array.isArray(rows)&&rows.length===trust.total&&payload.resumo.total===rows.length,"Cobertura incompatível");
  const seen=new Set(),keys=new Set(),buckets=new Map();
  for(const row of rows){
    experimental(row);const r=row.registro_fonte;experimental(r);
    fail(typeof row.siico==="string"&&row.siico===r.codigo_siico&&!seen.has(row.siico),"SIICO duplicado ou incompatível");
    seen.add(row.siico);
    const dt=row.data_snapshot_origem;
    fail(iso(dt)&&dt>=trust.referenceDate,"Retrocesso de referência");
    const advanced=row.estado==="avanco_simulado";
    const p=row.ingresso_v937_8;
    const nominal=advanced&&row.siico==="5053"&&r.cnpj_caixa==="03737227000102"&&row.cota_publica_reproduzida===null&&p?.versao==="937.8"&&p.siico==="5053"&&p.referencia===dt&&p.identidade?.cnpj_financeiro==="03737227000102"&&p.identidade?.id_subclasse===null&&p.identidade?.tipo_fundo==="FI"&&hex(p.sha256_anterior)&&hex(p.sha256_cadastro)&&hex(p.sha256_cdi)&&[p.homologado,p.publicar,p.aplicar].every(v=>v===false)&&r.candidato?.cnpj_financeiro==="03737227000102"&&r.candidato?.id_subclasse===null&&row.identidade_proposta?.id_subclasse===null;
    const a9=row.ingresso_v937_9;
    const nominalARX=advanced&&row.siico==="7938"&&r.cnpj_caixa==="60138811000185"&&row.cota_publica_reproduzida===null&&a9?.versao==="937.9"&&a9.siico==="7938"&&a9.referencia===dt&&a9.identidade?.cnpj_financeiro==="60138811000185"&&a9.identidade?.id_registro_fundo==="84591"&&a9.identidade?.id_registro_classe==="21704"&&a9.identidade?.id_subclasse===null&&a9.identidade?.tipo_fundo==="FI"&&hex(a9.sha256_anterior)&&hex(a9.sha256_cadastro)&&hex(a9.sha256_cdi)&&[a9.homologado,a9.publicar,a9.aplicar].every(v=>v===false)&&a9.divergencia_nominal?.data==="2026-11-17"&&a9.divergencia_nominal?.asset==="1.14053452"&&a9.divergencia_nominal?.cvm==="1.14399658"&&a9.anbima?.classe==="C0001255002"&&a9.anbima?.retorno_pct==="0.30"&&r.candidato?.cnpj_financeiro==="60138811000185"&&r.candidato?.id_subclasse===null&&row.identidade_proposta?.id_subclasse===null;
    fail(advanced?dt>trust.referenceDate&&row.motivo===null&&row.identidade_proposta&&(finite(row.cota_publica_reproduzida)||nominal||nominalARX):
      row.estado==="referencia_publica_preservada"&&dt===trust.referenceDate&&typeof row.motivo==="string"&&row.identidade_proposta===null,"Estado incompatível");
    const has=r.cota_data_comum!==null;
    fail(row.data_referencia_financeira===(has?dt:null)&&(!has||(finite(r.cota_data_comum)&&Number(r.cota_data_comum)>0)),"Cota ou referência incompatível");
    const c=row.identidade_proposta||r.candidato;
    if(c){
      fail(c.cnpj_financeiro===r.cnpj_caixa,"CNPJ divergente");
      if(advanced)for(const k of ["cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe"])fail(c[k]===r.candidato?.[k],"Identidade alterada");
      const key=JSON.stringify([c.cnpj_financeiro,c.id_subclasse||""]);
      fail(!keys.has(key),"Identidade duplicada");keys.add(key);
    }
    for(const p of PERIODS){
      const v=r.rentabilidades[p];fail(v&&v.fim===dt,"Fim de período divergente");
      if(v.status==="calculado_preliminar"){
        fail(has&&iso(v.base)&&v.base<dt&&[v.retorno_pct,v.cdi_pct,v.percentual_cdi].every(finite)&&Number(v.cdi_pct)>0&&Number.isInteger(v.dias_cdi)&&v.dias_cdi>0,"Rentabilidade inválida");
        fail(Math.abs(Number(v.retorno_pct)/Number(v.cdi_pct)*100-Number(v.percentual_cdi))<=1e-7,"Percentual do CDI incompatível");
        const key=JSON.stringify([p,v.base,v.fim,String(v.cdi_pct),v.dias_cdi]);
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(row.siico);
      }else fail(v.retorno_pct===null&&v.percentual_cdi===null,"Período indisponível preenchido");
    }
  }
  fail(countEqual(payload.resumo.estados,counts(rows,r=>r.estado))&&countEqual(payload.resumo.datas_financeiras,counts(rows,r=>r.data_referencia_financeira||"sem_cota")),"Contagem divergente");
  fail(Array.isArray(payload.grupos_comparaveis)&&payload.grupos_comparaveis.length===buckets.size&&payload.resumo.grupos_comparaveis===buckets.size,"Grupos incompletos");
  for(const g of payload.grupos_comparaveis){
    const key=JSON.stringify([g.periodo,g.base,g.fim,g.cdi_pct,g.dias_cdi]),ids=buckets.get(key);
    fail(ids&&g.total===ids.length&&same(g.siicos,[...ids].sort()),"Grupo temporal divergente");
    buckets.delete(key);
  }
  fail(buckets.size===0,"Grupo ausente");
  return payload;
}
export async function loadExperimentalPreview(manifestUrl,trust,{fetcher=globalThis.fetch,cryptoProvider=globalThis.crypto}={}){
  fail(hex(trust?.manifestHash)&&cryptoProvider?.subtle&&typeof fetcher==="function","Hash do manifesto ou verificação indisponível");
  const url=new URL(manifestUrl,globalThis.location?.href);
  fail(url.protocol==="https:" || (url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)),"Origem inválida");
  const manifest=await readChecked(url,trust.manifestHash,fetcher,cryptoProvider);
  experimental(manifest);
  fail(manifest.arquivo==="previa-dinamica-v932-9-5.json","Nome de arquivo inesperado");
  const payload=await readChecked(new URL(manifest.arquivo,url),manifest.sha256,fetcher,cryptoProvider);
  return validatePreview(manifest,payload,trust);
}
