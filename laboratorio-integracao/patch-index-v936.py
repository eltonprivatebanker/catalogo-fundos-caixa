"""Reprodutor da alteração mínima do index original, deixando o modo padrão intacto."""
from pathlib import Path
import sys
source=Path(sys.argv[1]).read_text(encoding='utf-8')
old="    var show=def.page===current&&(!def.sub||def.sub===sub);"
new=old+"\n    if(document.documentElement.hasAttribute('data-v936')&&['v875-home','sec-fundos','comparWorkspaceV723','rankingsSection'].includes(id))show=false;"
assert source.count(old)==1
source=source.replace(old,new)
addition='''<!-- V936 — homologação opt-in; a navegação nativa continua operando. -->
<script id="periodos-v936-flag">
if(new URLSearchParams(location.search).get('financeiro')==='periodos'){
 document.documentElement.setAttribute('data-v936','');
 import('./laboratorio-integracao/integracao-v936.mjs').catch(function(e){
  console.error('[V936]',e);
  const fail=()=>{const s=document.createElement('section');s.id='v936-host';s.setAttribute('role','alert');s.textContent='Integração indisponível. ';const a=document.createElement('a');a.href='?financeiro=atual#catalogo';a.textContent='Voltar à base anterior';s.append(a);(document.getElementById('v877-stage')||document.body).prepend(s);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fail,{once:true});else fail();
 });
}
</script>
<style id="periodos-v936-isolamento">
html[data-v936] body #v936-host#v936-host{display:block!important;box-sizing:border-box!important;min-width:0!important;width:100%!important;max-width:100%!important;position:relative!important;clear:both!important}
html[data-v936][data-v875-view="mercado"] body #v936-host#v936-host,html[data-v936][data-v875-view="fontes"] body #v936-host#v936-host{display:none!important}
html[data-v936] body :is(#v934Notice,#v9352Coverage,#r256CriticalStatus,#comparBar,#comparOverlay,#v93285MobileNotice,#comparNavCountV723,.desktop-nav-quick-v730){display:none!important}
</style>
'''
assert source.count('</head>')==1
source=source.replace('</head>',addition+'</head>')
Path(sys.argv[2]).write_text(source,encoding='utf-8')
