import {loadExperimentalPreview} from "./laboratorio-integracao/carregador-dinamico-v932-9-5.mjs";
const status=document.getElementById("v933-monitor-status"),info=document.getElementById("v933-monitor-info");
const root=new URL("./laboratorio-integracao/previa-dinamica/",location.href);
const get=async u=>{const r=await fetch(u,{cache:"no-store",signal:AbortSignal.timeout(20000),redirect:"error"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()};
const flags=p=>["homologado","publicar","aplicar"].every(k=>p?.[k]===false);
try{
 const [p,policy,history]=await Promise.all([get(new URL("atual.json",root)),get("./laboratorio-integracao/politica-publicacao-v932-5.json"),get("./laboratorio-integracao/historico-automacao-v932-5.json")]);
 if(!flags(p)||p.modo!=="previa_experimental"||!Number.isSafeInteger(p.run_id)||!Number.isSafeInteger(p.tentativa)||p.pasta!=="run-"+p.run_id+"-"+p.tentativa)throw Error("Ponteiro inválido");
 const data=await loadExperimentalPreview(new URL(p.pasta+"/manifesto-dinamico-v932-9-5.json",root),{manifestHash:p.sha256_manifesto,referenceDate:"2026-12-08",publicHash:"e53bd45e643ccc934b3393753a67f4fe78ff9739e6612fa0640a26ececb99267",assetHash:"62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9",total:210});
 const latest=history.execucoes.find(x=>x.rotina==="cvm");
 const date=d=>d.split("-").reverse().join("/");
 const summary=data.resumo,covered=summary.total-(summary.datas_financeiras.sem_cota||0);
 const fields=[["Última prévia aceita",new Date(p.validado_em).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})],["Cobertura",covered+"/"+summary.total],...Object.entries(summary.datas_financeiras).map(([d,n])=>[d==="sem_cota"?"Sem cota":date(d),n]),["Auditoria de origem",p.run_id],["Última auditoria CVM",latest?latest.run_id+" · "+latest.resultado_tecnico:"Indisponível"],["Publicação financeira",policy.publicacao_automatica_cvm?"Habilitada na política":"Bloqueada na política"]];
 info.replaceChildren(...fields.map(([k,v])=>{const d=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong");label.className="label";label.textContent=k;value.textContent=String(v);d.append(label,value);return d}));
 status.textContent=latest&&latest.run_id>p.run_id?"Prévia íntegra; existe auditoria mais recente ainda não incorporada.":"Prévia íntegra · não homologada · atualização experimental.";
}catch(e){status.textContent="Não foi possível validar a prévia: "+e.message;info.replaceChildren();}
