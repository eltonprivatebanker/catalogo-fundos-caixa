// V933.1 — auditoria somente leitura. Não altera catálogo, fonte ou política.
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {validatePreview} from "./carregador-dinamico-v932-9-5.mjs";
function sanear(p,pointer,policy){
 const periods=["dia","mes","ano","12m"], latest=p.registros.map(x=>x.data_referencia_financeira).filter(Boolean).sort().at(-1);
 const flags={homologado:false,publicar:false,aplicar:false};
 const count=(a,k)=>Object.fromEntries([...a.reduce((m,x)=>m.set(k(x),(m.get(k(x))||0)+1),new Map()).entries()].sort());
 const rows=p.registros.map(x=>{
  const r=x.registro_fonte,f=r.financeiro,anchors=r.asset?.ancoras||[],c=x.identidade_proposta||r.candidato;
  const issues=[], actions=[];
  const add=(issue,action)=>{issues.push(issue);actions.push(action)};
  let classification;
  if(!x.data_referencia_financeira){
   if(f.status==="fonte_especifica_necessaria_FII"){classification="fii_fonte_especifica";add("sem_cota_diaria_fi","Conferir informe mensal FII e VP/cota separadamente; nunca usar VP como cota diária.")}
   else if(r.status==="classe_pre_operacional"){classification="pre_operacional";add("sem_cota_diaria_fi","Confirmar início de funcionamento antes de calcular retorno.")}
   else{classification="identidade_pendente";add("sem_cota_diaria_fi","Resolver vínculo cadastral por CNPJ, classe e evidência oficial; sem associação por similaridade.")}
  }else if(x.data_referencia_financeira<latest){classification="referencia_anterior";add("referencia_anterior","Preservar referência e reconciliar âncoras antes de novo avanço.")}
  else classification="referencia_recente_preliminar";
  const divergences=anchors.filter(a=>a.status==="divergente");
  if(divergences.length)add("ancora_divergente","Confrontar cota Asset e CVM na mesma data e identidade; documentar causa.");
  if(f.datas_conflitantes?.length)add("datas_conflitantes","Resolver observações de cotas conflitantes.");
  if(f.datas_com_outra_identidade>0)add("outra_identidade_historica","Conferir continuidade cadastral e excluir mistura de séries.");
  const idChanges=x.identidade_proposta&&r.candidato?["id_registro_fundo","id_registro_classe","id_subclasse"].filter(k=>x.identidade_proposta[k]!==r.candidato[k]):[];
  if(idChanges.length)add("ids_cadastrais_alterados","Conferir equivalência de identificadores entre snapshots; mudança isolada não prova erro.");
  if(x.data_referencia_financeira&&(!c||c.cnpj_financeiro!==r.cnpj_caixa||!f.ultima_cota?.fonte||f.ultima_cota.data!==x.data_referencia_financeira))add("proveniencia_incompleta","Confirmar vínculo e fonte da cota.");
  const periodsOut=Object.fromEntries(periods.map(k=>{const v=r.rentabilidades[k];return [k,{status:v.status,base:v.base,fim:v.fim,grupo_comparavel:v.status==="calculado_preliminar"?[k,v.base,v.fim,String(v.cdi_pct),v.dias_cdi]:null}]}));
  if(x.data_referencia_financeira&&periods.some(k=>periodsOut[k].status!=="calculado_preliminar"))add("historico_insuficiente","Manter períodos indisponíveis fora do ranking correspondente; não anualizar.");
  return {siico:x.siico,cnpj:r.cnpj_caixa,nome:r.nome_caixa,classificacao:classification,referencia:x.data_referencia_financeira,estado_origem:x.estado,motivo_origem:x.motivo,status_cadastral:r.status,status_financeiro:f.status,fonte_cota:f.ultima_cota?.fonte||null,cota:r.cota_data_comum,identidade_original:r.candidato,identidade_proposta:x.identidade_proposta,campos_id_alterados:idChanges,ancoras_divergentes:divergences,outras_identidades:f.datas_com_outra_identidade??null,datas_conflitantes:f.datas_conflitantes??[],periodos:periodsOut,pendencias:issues,acoes:actions,...flags};
 });
 return {versao:"933.1",modo:"auditoria_isolada",...flags,origem:{run_id:pointer.run_id,tentativa:pointer.tentativa,sha256_manifesto:pointer.sha256_manifesto,sha256_payload:pointer.sha256_payload,validado_em:pointer.validado_em},referencia_mais_recente:latest,resumo:{total:rows.length,classificacoes:count(rows,x=>x.classificacao),referencias:count(rows,x=>x.referencia||"sem_cota"),pendencias:count(rows.flatMap(x=>x.pendencias),x=>x),periodos:Object.fromEntries(periods.map(k=>[k,count(rows,x=>x.periodos[k].status)])),grupos_comparaveis:p.grupos_comparaveis.length},gate:{liberar:false,politica_publicacao_automatica:policy.publicacao_automatica_cvm, motivos:["Auditoria estrutural não constitui homologação financeira","Reconciliação cadastral e histórica pendente","Auditoria independente de retornos e CDI pendente","Validação documental e aprovação explícita pendentes"]},registros:rows};
}
export {sanear};
async function main(){
 const root=new URL("./",import.meta.url), read=async path=>JSON.parse(await readFile(new URL(path,root),"utf8"));
 const pointer=await read("previa-dinamica/atual.json"), policy=await read("politica-publicacao-v932-5.json");
 const flags=x=>["homologado","publicar","aplicar"].every(k=>x[k]===false);
 if(!flags(pointer)||pointer.modo!=="previa_experimental"||pointer.versao!=="932.9.5"||!Number.isSafeInteger(pointer.run_id)||!Number.isSafeInteger(pointer.tentativa)||pointer.tentativa<1||pointer.pasta!==`run-${pointer.run_id}-${pointer.tentativa}`||policy.publicacao_automatica_cvm!==false)throw Error("Ponteiro ou política incompatível");
 const checked=async(path,hash)=>{const b=await readFile(new URL(path,root));if(createHash("sha256").update(b).digest("hex")!==hash)throw Error("Hash divergente: "+path);return JSON.parse(b.toString("utf8"));};
 const dir="previa-dinamica/"+pointer.pasta+"/";
 const manifest=await checked(dir+"manifesto-dinamico-v932-9-5.json",pointer.sha256_manifesto);
 if(manifest.sha256!==pointer.sha256_payload)throw Error("Payload divergente do ponteiro");
 const payload=await checked(dir+"previa-dinamica-v932-9-5.json",pointer.sha256_payload);
 // Mesma âncora independente do bootstrap V933; o ponteiro não define sua própria base de confiança.
 const trust={referenceDate:"2026-12-08",publicHash:"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267",assetHash:"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9",total:210};
 if(pointer.referencia_publica!==trust.referenceDate||pointer.sha256_referencia_publica!==trust.publicHash||pointer.sha256_asset!==trust.assetHash)throw Error("Base de confiança divergente");
 validatePreview(manifest,payload,trust);
 if(pointer.resumo&&JSON.stringify(pointer.resumo)!==JSON.stringify(payload.resumo))throw Error("Resumo do ponteiro divergente");
 const report=sanear(payload,pointer,policy);
 const out=process.argv[2];if(out)await writeFile(resolve(out),JSON.stringify(report,null,2)+"\n",{flag:"wx"});else console.log(JSON.stringify(report,null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e);process.exitCode=1});
