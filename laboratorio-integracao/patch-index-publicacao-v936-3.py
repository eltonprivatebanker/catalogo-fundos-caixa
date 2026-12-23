from pathlib import Path
import hashlib,sys
raw=Path(sys.argv[1]).read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='3ba0ceaed3fde2ba96ccd908e9d587554f0bf305'
s=raw.decode('utf-8')
def replace(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
replace("    var show=def.page===current&&(!def.sub||def.sub===sub);","    var show=def.page===current&&(!def.sub||def.sub===sub);\n    if(document.documentElement.hasAttribute('data-v936')&&['sec-fundos','comparWorkspaceV723','rankingsSection'].includes(id))show=false;")
replace("function open(q,clear){\n  if(!mq.matches)return;","function open(q,clear){\n  if(!mq.matches)return;\n  if(window.__V936_HOME_QUERY__?.(q))return;")
replace("if(!q)return;d48Close();const request=++d48Opening;open(q,true);","if(!q)return;d48Close();if(window.__V936_HOME_QUERY__?.(q,code(r),cnpj(r)))return;const request=++d48Opening;open(q,true);")
addition='''<!-- V936.3: publicacao parcial autorizada. Financeiro=atual preserva a visão anterior. -->
<script id="periodos-v936-flag">
(function(){
 const mode=new URLSearchParams(location.search).get('financeiro');
 if(mode===null||mode==='periodos'){
  document.documentElement.setAttribute('data-v936','');
  window.__V936_HOME_QUERY__=function(q,id,cnpj){
   if(!document.documentElement.hasAttribute('data-v936')||!String(q||'').trim())return false;
   window.__V936_HOME_PENDING__={q:String(q),id:id==null?null:String(id),cnpj:cnpj==null?null:String(cnpj)};
   if(document.documentElement.dataset.v875View!=='catalogo')location.hash='catalogo';
   window.dispatchEvent(new Event('radar-v936-home-query'));return true;
  };
  import('./laboratorio-integracao/integracao-v936.mjs').catch(function(e){
   console.error('[V936]',e);
   const fail=()=>{const s=document.createElement('section');s.id='v936-host';s.setAttribute('role','alert');s.textContent='Integração indisponível. ';const a=document.createElement('a');a.href='?financeiro=atual#catalogo';a.textContent='Visão anterior';s.append(a);(document.getElementById('v877-stage')||document.body).prepend(s);};
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fail,{once:true});else fail();
  });
 }else if(mode==='atual'&&new URLSearchParams(location.search).get('aviso')==='ciclo-posterior'){
  const note=()=>{const n=document.createElement('aside');n.id='v936-ciclo-posterior';n.setAttribute('role','status');n.textContent='Ciclo financeiro posterior validado. Exibindo a atualização mais recente, sem misturar períodos da V936.3.';n.style.cssText='margin:8px;padding:10px 12px;border:1px solid currentColor;border-radius:8px;font:13px system-ui';(document.getElementById('v877-stage')||document.body).prepend(n)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',note,{once:true});else note();
 }
})();
</script>
<style id="periodos-v936-isolamento">
html[data-v936] body #v936-host#v936-host{display:block!important;box-sizing:border-box!important;min-width:0!important;width:100%!important;max-width:100%!important;position:relative!important;clear:both!important}
html[data-v936]:not([data-v875-view="catalogo"]):not([data-v875-view="comparador"]):not([data-v875-view="rankings"]) body #v936-host#v936-host{display:none!important}
html[data-v936]:is([data-v875-view="catalogo"],[data-v875-view="comparador"],[data-v875-view="rankings"]) body :is(#v934Notice,#v9352Coverage,#r256CriticalStatus,#comparBar,#comparOverlay,#v93285MobileNotice,#comparNavCountV723,.desktop-nav-quick-v730){display:none!important}
</style>
'''
replace('</head>',addition+'</head>')
Path(sys.argv[2]).write_bytes(s.encode('utf-8'))
