// Staging experimental exclusivamente. Não altera a política nem snapshots públicos.
import {readFile,writeFile,mkdir,rename} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {validatePreview} from "./carregador-dinamico-v932-9-5.mjs";
import {testFinancialView} from "./modelo-interface-financeira-v932-9-5.mjs";
const repo=resolve(dirname(fileURLToPath(import.meta.url)),".."),root=resolve(process.argv[2]);
const runId=Number(process.argv[3]),attempt=Number(process.argv[4]),archiveHash=process.argv[5];
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const sha=b=>createHash("sha256").update(b).digest("hex");
const read=async p=>JSON.parse(await readFile(p,"utf8"));
const flags=x=>["homologado","publicar","aplicar"].every(k=>x[k]===false);
const mn="manifesto-dinamico-v932-9-5.json",pn="previa-dinamica-v932-9-5.json";
const config=await read(resolve(repo,"laboratorio-integracao/referencia-publica-v932-9-5.json"));
const baseBytes=await readFile(resolve(repo,config.arquivo)),base=JSON.parse(baseBytes);
const policy=await read(resolve(repo,"laboratorio-integracao/politica-publicacao-v932-5.json"));
check(flags(config)&&flags(base)&&sha(baseBytes)===config.sha256&&policy.publicacao_automatica_cvm===false,"Referência ou política incompatível");
const mb=await readFile(resolve(root,mn)),pb=await readFile(resolve(root,pn)),m=JSON.parse(mb),p=JSON.parse(pb);
const reg=await read(resolve(root,"registro-v932-5.json"));
check(Number.isSafeInteger(runId)&&Number.isSafeInteger(attempt)&&/^[a-f0-9]{64}$/.test(archiveHash),"Origem inválida");
check(reg.run_id===runId&&reg.tentativa===attempt&&reg.rotina==="cvm"&&reg.resultado_tecnico==="success"&&reg.publicou===false&&reg.publicacao_autorizada===false&&reg.homologado===false,"Registro da auditoria incompatível");
check(Number.isFinite(Date.parse(reg.registrado_em))&&sha(pb)===m.sha256,"Hash ou data inválida");
const trust={manifestHash:sha(mb),referenceDate:base.data_referencia,publicHash:config.sha256,assetHash:base.sha256_asset,total:base.resumo.total};
validatePreview(m,p,trust);testFinancialView(m,p,trust);
const dest=resolve(repo,"laboratorio-integracao/previa-dinamica");
const pointerFile=resolve(dest,"atual.json");
let prev=null;try{prev=await read(pointerFile)}catch(e){if(e.code!=="ENOENT")throw e}
if(prev){
 check(flags(prev)&&prev.modo==="previa_experimental","Ponteiro anterior incompatível");
 if(prev.run_id>runId||(prev.run_id===runId&&prev.tentativa>=attempt)){console.log("Prévia anterior mais recente ou já registrada");process.exit(0)}
 const oldMB=await readFile(resolve(dest,prev.pasta,mn)),oldPB=await readFile(resolve(dest,prev.pasta,pn));
 check(sha(oldMB)===prev.sha256_manifesto&&sha(oldPB)===prev.sha256_payload,"Prévia anterior adulterada");
 const old=JSON.parse(oldPB);validatePreview(JSON.parse(oldMB),old,{...trust,manifestHash:prev.sha256_manifesto});
 const current=new Map(p.registros.map(r=>[r.siico,r]));
 for(const x of old.registros){
  const y=current.get(x.siico);check(y&&x.registro_fonte.cnpj_caixa===y.registro_fonte.cnpj_caixa,"Identidade alterada");
  if(x.data_referencia_financeira)check(y.data_referencia_financeira&&y.data_referencia_financeira>=x.data_referencia_financeira,"Retrocesso individual: "+x.siico);
  const a=x.registro_fonte,b=y.registro_fonte;
  if(x.data_referencia_financeira===y.data_referencia_financeira&&x.data_referencia_financeira){
   check(a.cota_data_comum===b.cota_data_comum,"Revisão de cota na mesma data: "+x.siico);
   for(const k of ["dia","mes","ano","12m"])check(JSON.stringify(a.rentabilidades[k])===JSON.stringify(b.rentabilidades[k]),"Revisão de retorno na mesma data: "+x.siico);
  }
  for(const k of ["dia","mes","ano","12m"])if(a.rentabilidades[k].status==="calculado_preliminar")check(b.rentabilidades[k].status==="calculado_preliminar","Perda de período: "+x.siico);
 }
}
const pasta="run-"+runId+"-"+attempt,folder=resolve(dest,pasta);
await mkdir(folder,{recursive:true});
await writeFile(resolve(folder,mn),mb);await writeFile(resolve(folder,pn),pb);
const pointer={versao:"932.9.5",modo:"previa_experimental",homologado:false,publicar:false,aplicar:false,run_id:runId,tentativa:attempt,
 validado_em:reg.registrado_em,pasta,sha256_manifesto:sha(mb),sha256_payload:sha(pb),sha256_artefato:archiveHash,referencia_publica:trust.referenceDate,
 sha256_referencia_publica:trust.publicHash,sha256_asset:trust.assetHash,resumo:m.resumo};
await writeFile(pointerFile+".tmp",JSON.stringify(pointer,null,2)+"\n");
await rename(pointerFile+".tmp",pointerFile);
console.log("Prévia experimental preparada",JSON.stringify(pointer));
