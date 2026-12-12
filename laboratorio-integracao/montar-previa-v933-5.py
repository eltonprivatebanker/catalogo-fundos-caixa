"""Generate only the isolated desktop preview, with an explicit reserve mode."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parent.parent
out=Path(sys.argv[1])
html=(root/"previa-financeira-v933-4.html").read_text(encoding="utf-8")
start=html.index("  const response=await fetch(new URL('atual.json',root)")
end=html.index("  window.__v93295PayloadHash=",start)
html=html[:start]+"""  async function loadPointer(name){
   const response=await fetch(new URL(name,root),{cache:'no-store',signal:AbortSignal.timeout(20000),redirect:'error'});
   if(!response.ok)throw Error('Ponteiro indisponível (HTTP '+response.status+')');
   const p=await response.json();
   if(p.versao!=='932.9.5'||p.modo!=='previa_experimental'||!['homologado','publicar','aplicar'].every(k=>p[k]===false)||
    !Number.isSafeInteger(p.run_id)||!Number.isSafeInteger(p.tentativa)||p.pasta!=='run-'+p.run_id+'-'+p.tentativa||
    p.referencia_publica!==trustBase.referenceDate||p.sha256_referencia_publica!==trustBase.publicHash||p.sha256_asset!==trustBase.assetHash||
    !Number.isFinite(Date.parse(p.validado_em))||!(/^[a-f0-9]{64}$/.test(p.sha256_payload)))throw Error('Ponteiro incompatível');
   const loader=await import('./laboratorio-integracao/carregador-dinamico-v932-9-5.mjs');
   const manifestUrl=new URL(p.pasta+'/manifesto-dinamico-v932-9-5.json',root);
   const data=await loader.loadExperimentalPreview(manifestUrl,{...trustBase,manifestHash:p.sha256_manifesto});
   const mResponse=await fetch(manifestUrl,{cache:'no-store',signal:AbortSignal.timeout(20000),redirect:'error'});
   if(!mResponse.ok)throw Error('Manifesto indisponível');
   const mb=await mResponse.arrayBuffer(),mh=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',mb)),n=>n.toString(16).padStart(2,'0')).join('');
   const m=JSON.parse(new TextDecoder().decode(mb));
   if(mh!==p.sha256_manifesto||m.sha256!==p.sha256_payload||JSON.stringify(m.resumo)!==JSON.stringify(p.resumo))throw Error('Ponteiro e manifesto divergentes');
   return {p,data};
  }
  let loaded;
  try{loaded=await loadPointer('atual.json');window.__v9335Reserva=false;}
  catch(e){loaded=await loadPointer('reserva.json');window.__v9335Reserva=true;}
  const {p,data}=loaded;
"""+html[end:]
html=html.replace("V933.4 · PRÉVIA SELETIVA NÃO HOMOLOGADA · ","V933.5 · PRÉVIA SELETIVA NÃO HOMOLOGADA · ").replace("Catálogo CAIXA — prévia seletiva V933.4","Catálogo CAIXA — prévia seletiva V933.5").replace("v932.9.5 · prévia","v933.5 · prévia").replace("V933.4 seletiva","V933.5 seletiva")
needle="join(' · ');const coverage="
assert html.count(needle)==1
html=html.replace(needle,"join(' · ')+(window.__v9335Reserva?' · BASE DE RESERVA — atualização indisponível; confira as datas':'');const version=document.getElementById('platformVersionV917');if(version)version.textContent='v933.5 · prévia';const coverage=")
(out/"previa-financeira-v933-5.html").write_text(html,encoding="utf-8")
