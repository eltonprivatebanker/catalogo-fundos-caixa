// V933.1.1 — reconciliação preliminar, sem mutação de fontes.
import {readFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
const stable=["cnpj_financeiro","id_subclasse","tipo_fundo","tipo_classe"];
const flags={homologado:false,publicar:false,aplicar:false};
export function reconciliar(p){
 const count=(a,k)=>Object.fromEntries([...a.reduce((m,x)=>m.set(k(x),(m.get(k(x))||0)+1),new Map()).entries()].sort());
 const rows=p.registros.map(x=>{
  const r=x.registro_fonte,f=r.financeiro,a=r.candidato,b=x.identidade_proposta,anchors=r.asset?.ancoras||[];
  const divergentes=anchors.filter(y=>y.status==="divergente").map(y=>({...y,diferenca_pct:Number(y.asset)>0&&Number.isFinite(Number(y.cvm))?(Number(y.cvm)/Number(y.asset)-1)*100:null}));
  const exact=anchors.filter(y=>y.status==="exata").length;
  const stableDiff=a&&b?stable.filter(k=>a[k]!==b[k]):[];
  const other=f.datas_com_outra_identidade||0;
  let status,acao;
  if(!x.data_referencia_financeira){status=f.status==="fonte_especifica_necessaria_FII"?"fii_fonte_propria":r.status==="classe_pre_operacional"?"pre_operacional":"identidade_pendente";acao="Obter evidência específica; manter sem rentabilidade diária.";}
  else if(other||f.datas_conflitantes?.length){status="segregar_identidade_historica";acao="Obter série por classe/subclasse e comprovar continuidade; não misturar séries.";}
  else if(divergentes.length){status="reconciliar_ancoras";acao="Confrontar informes oficiais e Asset nas datas divergentes; preservar referência.";}
  else if(!a||!b||stableDiff.length||exact<2||!x.cota_publica_reproduzida){status="evidencia_insuficiente";acao="Obter vínculo e reprodução independente da cota anterior.";}
  else if(a.id_registro_classe!==b.id_registro_classe){status="classe_id_alterado_preliminar";acao="Confirmar equivalência dos IDs de classe em registros oficiais dos dois snapshots.";}
  else {status="classe_id_estavel_preliminar";acao="Confirmar vínculo do fundo pai e equivalência dos identificadores internos.";}
  return {siico:x.siico,cnpj:r.cnpj_caixa,nome:r.nome_caixa,status,acao,referencia:x.data_referencia_financeira,identidade_original:a,identidade_proposta:b,campos_estaveis_divergentes:stableDiff,ancoras_exatas:exact,ancoras_divergentes:divergentes,cota_publica_reproduzida:x.cota_publica_reproduzida,outras_identidades:other,datas_conflitantes:f.datas_conflitantes||[],fonte_cota:f.ultima_cota?.fonte||null,...flags};
 });
 const anchors=rows.flatMap(r=>r.ancoras_divergentes.map(a=>({...a,siico:r.siico,cnpj:r.cnpj})));
 return {versao:"933.1.1",modo:"reconciliacao_preliminar",...flags,gate:{liberar:false,motivo:"Evidência independente e homologação pendentes"},resumo:{total:rows.length,status:count(rows,r=>r.status),divergencias_por_data:count(anchors,a=>a.data),total_ancoras_divergentes:anchors.length,identidades_propostas:rows.filter(r=>r.identidade_proposta).length,identidades_estaveis_nos_campos_financeiros:rows.filter(r=>r.identidade_proposta&&!r.campos_estaveis_divergentes.length).length},registros:rows};
}
async function main(){
 const root=new URL("./",import.meta.url);
 const audit=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL("sanear-financeiro-v933-1.mjs",root))],{encoding:"utf8",maxBuffer:20*1024*1024}));
 const p=JSON.parse(await readFile(new URL("previa-dinamica/atual.json",root),"utf8"));
 if(p.run_id!==audit.origem.run_id||p.tentativa!==audit.origem.tentativa||p.sha256_payload!==audit.origem.sha256_payload||p.pasta!==`run-${p.run_id}-${p.tentativa}`)throw Error("Snapshot mudou durante auditoria");
 const bytes=await readFile(new URL("previa-dinamica/"+p.pasta+"/previa-dinamica-v932-9-5.json",root));
 if(createHash("sha256").update(bytes).digest("hex")!==audit.origem.sha256_payload)throw Error("Hash divergente");
 const report=reconciliar(JSON.parse(bytes.toString("utf8")));report.origem=audit.origem;
 console.log(JSON.stringify(report,null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e);process.exitCode=1});
