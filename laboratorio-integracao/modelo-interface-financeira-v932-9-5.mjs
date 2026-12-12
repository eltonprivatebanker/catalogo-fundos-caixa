// V932.9.5.3–5: modelo reutilizável, somente prévia validada.
// Nenhum acoplamento à interface pública ou publicação de dados.
import {validatePreview} from "./carregador-dinamico-v932-9-5.mjs";
const PERIODS=["dia","mes","ano","12m"];
export function buildFinancialView(manifest,payload,trust){
  validatePreview(manifest,payload,trust);
  const data=structuredClone(payload),byId=new Map(data.registros.map(r=>[r.siico,r]));
  const period=(p)=>{if(!PERIODS.includes(p))throw Error("Período inválido");return p;};
  const groups=p=>data.grupos_comparaveis.filter(g=>g.periodo===period(p)).sort((a,b)=>b.fim.localeCompare(a.fim));
  const groupKey=g=>JSON.stringify([g.periodo,g.base,g.fim,g.cdi_pct,g.dias_cdi]);
  function getFund(id){
    const row=byId.get(String(id));if(!row)return null;
    const r=row.registro_fonte;
    return {siico:row.siico,nome:r.nome_caixa,cnpj:r.cnpj_caixa,categoria:r.categoria_caixa,
      data:row.data_referencia_financeira,estado:row.estado,fonte:row.data_referencia_financeira?"CVM + BCB":"Sem cota CVM",
      cota:r.cota_data_comum,periodos:structuredClone(r.rentabilidades),homologado:false};
  }
  function catalog({search="",category="",reference=""}={}){
    const q=String(search).toLocaleLowerCase("pt-BR");
    return [...byId.keys()].map(getFund).filter(r=>(!category||r.categoria===category)&&
      (!reference||(r.data||"sem_cota")===reference)&&[r.nome,r.siico,r.cnpj].join(" ").toLocaleLowerCase("pt-BR").includes(q));
  }
  function compare(ids,p){
    period(p);
    const distinct=[...new Set(ids.map(String))];
    if(distinct.length!==ids.length||distinct.length<2||distinct.length>4||distinct.some(id=>!byId.has(id)))throw Error("Seleção inválida");
    const g=groups(p).find(g=>distinct.every(id=>g.siicos.includes(id)));
    if(!g)return {comparavel:false,motivo:"intervalo_diferente_ou_historico_insuficiente",fundos:distinct.map(id=>({siico:id,nome:getFund(id).nome,data:getFund(id).data}))};
    return {comparavel:true,grupo:structuredClone(g),fundos:distinct.map(id=>{const f=getFund(id);return {siico:id,nome:f.nome,data:f.data,retorno:f.periodos[p].retorno_pct,percentual_cdi:f.periodos[p].percentual_cdi};})};
  }
  function ranking(p,key,{category=""}={}){
    const g=groups(p).find(g=>groupKey(g)===key);
    if(!g)throw Error("Grupo comparável obrigatório");
    const funds=g.siicos.map(getFund).filter(r=>!category||r.categoria===category)
      .sort((a,b)=>Number(b.periodos[p].retorno_pct)-Number(a.periodos[p].retorno_pct)||a.siico.localeCompare(b.siico));
    return {grupo:structuredClone(g),fundos:funds.map((r,i)=>({posicao:i+1,siico:r.siico,nome:r.nome,categoria:r.categoria,data:r.data,
      retorno:r.periodos[p].retorno_pct,percentual_cdi:r.periodos[p].percentual_cdi}))};
  }
  return {catalog,getFund,compare,ranking,groups:p=>groups(p).map(g=>({...structuredClone(g),key:groupKey(g)})),
    control:()=>({referencia_publica:data.referencia_publica,resumo:structuredClone(data.resumo),
      fonte_financeira:"CVM + BCB",fonte_comercial:"CAIXA Asset histórica",homologado:false,publicar:false,aplicar:false})};
}
export function testFinancialView(manifest,payload,trust){
  const v=buildFinancialView(manifest,payload,trust);
  const all=v.catalog(),covered=all.filter(r=>r.data);
  if(all.length!==trust.total||covered.length!==Object.entries(payload.resumo.datas_financeiras).filter(([d])=>d!=="sem_cota").reduce((s,[,n])=>s+n,0))throw Error("Cobertura da interface divergente");
  for(const p of PERIODS){
    const gs=v.groups(p);
    for(const g of gs){
      const ranking=v.ranking(p,g.key);
      if(ranking.fundos.length!==g.total||ranking.fundos.some(r=>r.data!==g.fim||!g.siicos.includes(r.siico)))throw Error("Ranking mistura grupos");
      if(g.total>=2&&!v.compare(g.siicos.slice(0,2),p).comparavel)throw Error("Comparação válida rejeitada");
    }
    if(gs.length>=2){
      const result=v.compare([gs[0].siicos[0],gs[1].siicos[0]],p);
      if(result.comparavel||result.fundos.some(f=>"retorno" in f))throw Error("Comparação incompatível aceita");
    }
  }
  if(v.control().publicar!==false)throw Error("Publicação indevida");
  console.log("Autotestes modelo interface V932.9.5.3-5 OK: catálogo, comparador, rankings, controle");
}
