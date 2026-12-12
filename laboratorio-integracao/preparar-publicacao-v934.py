"""Only change the script selector in the current production HTML; preserve all layout."""
from pathlib import Path
import re,hashlib,json
ROOT=Path(__file__).resolve().parent.parent
p=ROOT/"index.html"
h=p.read_text(encoding="utf-8")
start=h.index('<script id="v933-release-selector">')
end=h.index('</script>',start)+len('</script>')
old=h[start:end]
assert "get('financeiro')==='previa'" in old and "app-v932-8-31-executive.js" in old and "app-previa-financeira-v932-9-5.js" in old
# Preserve the legacy explicit preview option; on desktop only, choose the fixed audited snapshot by default.
new="""<script id="v933-release-selector">
const modoFinanceiroV934=new URLSearchParams(location.search).get('financeiro');
if(modoFinanceiroV934==='previa'){
 document.write('<script src="previa-v933-bootstrap.js?v=1"><\\/script><script defer src="app-previa-financeira-v932-9-5.js?v=9328132"><\\/script>');
}else if(modoFinanceiroV934!=='anterior'&&matchMedia('(min-width:821px)').matches){
 document.write('<script src="publicacao-seletiva-v934.js?v=1"><\\/script><script defer src="app-previa-financeira-v932-9-5.js?v=9328132"><\\/script>');
}else{
 document.write('<script defer src="app-v932-8-31-executive.js?v=9328132"><\\/script>');
}
</script>"""
assert old!=new
p.write_text(h[:start]+new+h[end:],encoding="utf-8")
# Ensure no app drift beyond the verified financial-only differences.
def blob(p):
    raw=p.read_bytes();return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
assert blob(ROOT/"app-v932-8-31-executive.js")=="c41ea1098ff30fa9b8a93fdd5e132673b10e7db8","App atual alterado: rever integracao"
assert blob(ROOT/"app-previa-financeira-v932-9-5.js")=="d337317735172e4805698390d2f059db72a069a2","App seletivo alterado: rever integracao"
print("V934: seletor desktop alterado, sem substituir HTML ou apps")
