'use strict';
const $=id=>document.getElementById(id), snapshotPath='./conferencia-cvm-dados/', publicPath='./laboratorio-integracao/publicacao-v934/atual.json';
const bank=new Map(), periodNames=['dia','mes','ano','12m'];
const names={vinculo_candidato_historico:'Vínculo candidato (histórico)',ressalva_historica:'Ressalva histórica',sem_cota_historica:'Sem cota na coleta histórica',ressalva_historica_ou_ancora_ausente:'Ressalva de âncora histórica ou ausência de âncora exata',nao_avaliada_na_fonte_historica:'Não avaliada na fonte histórica',ancoras_asset_cvm_divergentes:'Âncoras CAIXA Asset × CVM divergentes',fora_da_fila_prioritaria:'Fora da fila financeira prioritária',reproduzido_experimental:'Série reproduzida (experimental)',fonte_especifica_necessaria_FII:'Fonte específica de FII necessária',P0_sem_serie:'P0 · sem série',P1_excecao_financeira:'P1 · exceção financeira',P2_documento_prioritario:'P2 · documento prioritário',P3_revisao_regular:'P3 · revisão regular',fora_do_lote_financeiro_p3:'Fora do lote autorizado P3',referencia_publica_preservada:'Referência anterior preservada',continuidade_historica_e_vinculo_comercial:'Continuidade histórica e vínculo comercial',documentos_comerciais:'Documentos comerciais',documento_prioritario:'Documento prioritário',variacao_atipica:'Variação atípica',identidade_pendente:'Identidade pendente'};
let catalog=null,data=null,entries=[],shown=[],request=0;
function norm(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function date(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):'—'}
function clock(v){const d=new Date(v);return Number.isFinite(d.valueOf())?d.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})+' (Brasília)':'—'}
function validNum(x){return typeof x==='string'&&x.trim()!==''&&Number.isFinite(Number(x))}
function fmt(x,n){return validNum(x)?Number(x).toLocaleString('pt-BR',{minimumFractionDigits:n,maximumFractionDigits:n}):'—'}
function key(x){return String(x).replace(/^0+(?=\d)/,'')}
function friendly(x){return names[x]||String(x??'').replace(/_/g,' ')}
function exactDecimal(x){if(!validNum(x))return null;const m=String(x).match(/^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);if(!m)return null;let s=(m[2]+(m[3]||'')).replace(/^0+/,'');if(!s)return '0';let exponent=Number(m[4]||0)-(m[3]||'').length;while(s.endsWith('0')){s=s.slice(0,-1);exponent++}return (m[1]==='-'?'-':'')+s+'e'+exponent}
function locked(x){return x&&['homologado','publicar','aplicar'].every(k=>x[k]===false)}
async function read(url,hash){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status+' · '+url);const bytes=await r.arrayBuffer();if(hash){if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Hash inválido');const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(h!==hash)throw Error('Integridade do arquivo não confirmada')}return JSON.parse(new TextDecoder().decode(bytes))}
function mapRows(rows,id){if(!Array.isArray(rows)||rows.length!==210)throw Error('Universo diferente de 210');const m=new Map();for(const r of rows){const k=key(r[id]);if(!/^\d+$/.test(k)||m.has(k))throw Error('SIICO inválido ou duplicado');m.set(k,r)}return m}
async function loadCatalog(){
 const t=await read(publicPath);if(!locked(t)||!/^run-\d+-\d+$/.test(t.pasta)||t.pasta!==('run-'+t.run_id+'-'+t.tentativa))throw Error('Ponteiro incompatível');
 const base='./laboratorio-integracao/previa-seletiva-v933-4/'+t.pasta+'/';
 const m=await read(base+'manifesto-dinamico-v932-9-5.json',t.sha256_manifesto),p=await read(base+'previa-dinamica-v932-9-5.json',t.sha256_payload);
 if(!locked(m)||!locked(p)||m.sha256!==t.sha256_payload||m.sha256_asset!==t.sha256_asset||p.sha256_asset!==t.sha256_asset||m.sha256_referencia_publica!==t.sha256_referencia_publica||p.sha256_referencia_publica!==t.sha256_referencia_publica)throw Error('Base financeira incompatível');
 const map=mapRows(p.registros,'siico');
 for(const r of map.values()){if(!r.registro_fonte||!/^\d{14}$/.test(r.registro_fonte.cnpj_caixa)||key(r.registro_fonte.codigo_siico)!==key(r.siico))throw Error('Identidade do catálogo divergente')}
 return {map,t,p,overlay:new Map(),overlayError:null};
}
// Mesmos requisitos de integridade da camada pontual V935.2 do catálogo.
const mode='cotas_pontuais_experimentais';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const decimal=x=>typeof x==='string'&&/^\d+(?:\.\d+)?$/.test(x)&&Number.isFinite(Number(x))&&Number(x)>0;
const same=(a,b)=>decimal(a)&&decimal(b)&&exactDecimal(a)===exactDecimal(b);
const require=(ok,m)=>{if(!ok)throw Error(m)};
function validateOverlay(t,r,s,p){
 require(locked(t)&&locked(r)&&locked(s)&&locked(p)&&t.versao===1&&r.versao===1&&t.modo===mode&&r.modo===mode&&s.modo==="conferencia_experimental","Modo pontual inválido");
 require(Number.isSafeInteger(t.run_id)&&t.run_id>0&&Number.isSafeInteger(t.tentativa)&&t.tentativa>0&&t.arquivo==="cotas-pontuais-run-"+t.run_id+"-"+t.tentativa+".json"&&iso(t.referencia),"Ponteiro pontual inválido");
 for(const k of ["run_id","tentativa","referencia"])require(t[k]===r[k]&&r[k]===s[k],"Fonte pontual divergente");
 require(r.sha256_asset===p.sha256_asset&&hash(r.sha256_asset)&&hash(r.sha256_artefato)&&r.sha256_artefato===s.sha256_artefato,"Cadastro ou artefato divergente");
 require(Array.isArray(r.fontes)&&r.fontes.length>0&&r.fontes.every(f=>hash(f.sha256)&&/^https:\/\/dados\.cvm\.gov\.br\/dados\/FI\/DOC\/INF_DIARIO\/DADOS\/inf_diario_fi_\d{6}\.zip$/.test(f.url)),"Fonte CVM inválida");
 require(Array.isArray(s.rows)&&s.rows.length===210&&Array.isArray(p.registros)&&p.registros.length===210&&Array.isArray(r.registros)&&r.registros.length>0&&r.registros.length<=210,"Universo pontual inválido");
 const central=new Map(s.rows.map(x=>[key(x.siico),x])),base=new Map(p.registros.map(x=>[key(x.siico),x])),seen=new Set(),identities=new Set(),overlay=new Map();
 require(central.size===210&&base.size===210,"Universo duplicado");
 for(const q of r.registros){
  const id=key(q.siico),x=central.get(id),b=base.get(id),f=b?.registro_fonte,c=f?.candidato;
  require(/^\d+$/.test(id)&&!seen.has(id)&&/^\d{14}$/.test(q.cnpj)&&typeof q.subclasse==="string"&&/^[A-Za-z0-9_-]{0,80}$/.test(q.subclasse)&&iso(q.data)&&q.data<=t.referencia&&decimal(q.cota),"Registro pontual inválido");
  const identity=q.cnpj+"|"+q.subclasse+"|"+q.data;require(!identities.has(identity),"Chave pontual duplicada");seen.add(id);identities.add(identity);
  require(x&&b&&f&&x.cnpj===q.cnpj&&x.cnpj_cvm===q.cnpj&&f.cnpj_caixa===q.cnpj&&x.data===q.data&&same(x.cota,q.cota),"Cota não coincide com coleta ou cadastro");
  require(r.fontes.some(z=>z.url.endsWith("inf_diario_fi_"+q.data.slice(0,7).replace("-","")+".zip")),"Fonte do mês ausente");
  // Nao atribuir cota de uma nova identidade comercial/financeira, nem liberar fundos sem serie historica.
  if(!c||c.cnpj_financeiro!==q.cnpj||(c.id_subclasse||"")!==q.subclasse||c.tipo_fundo!=="FI"||!iso(b.data_referencia_financeira)||q.data<=b.data_referencia_financeira)continue;
  overlay.set(id,Object.freeze({...q,serie:b.data_referencia_financeira}));
 }
 return overlay;
}

async function loadOverlay(cp,idx){
 try{
  const t=await read(snapshotPath+'cotas-pontuais-atual.json');
  require(locked(t)&&t.versao===1&&t.modo===mode&&Number.isSafeInteger(t.run_id)&&Number.isSafeInteger(t.tentativa)&&t.arquivo==='cotas-pontuais-run-'+t.run_id+'-'+t.tentativa+'.json'&&hash(t.sha256),'Ponteiro pontual inválido');
  const r=await read(snapshotPath+t.arquivo,t.sha256),name='run-'+t.run_id+'-'+t.tentativa+'.json',es=idx.snapshots.filter(e=>e.arquivo===name);
  require(es.length===1&&es[0].sha256===r.sha256_snapshot&&hash(r.sha256_snapshot),'Snapshot central divergente');
  const s=await read(snapshotPath+name,r.sha256_snapshot);validateSnapshot(s,es[0]);
  cp.overlay=validateOverlay(t,r,s,cp.p);
 }catch(e){cp.overlayError=String(e.message)}
 return cp;
}
function effective(p){if(!p)return {data:null,cota:null,pontual:null};const q=catalog?.overlay.get(key(p.siico));return q?{data:q.data,cota:q.cota,pontual:q}:{data:p.data_referencia_financeira,cota:p.registro_fonte.cota_data_comum,pontual:null}}
function status(r){
 if(!r.cota)return {kind:'missing',text:'Sem cota CVM',pub:null};
 if(!catalog)return {kind:'unknown',text:'Catálogo indisponível',pub:null};
 const p=catalog.map.get(key(r.siico));
 if(!p||p.registro_fonte.cnpj_caixa!==r.cnpj)return {kind:'unknown',text:'Identidade não reconciliada',pub:null};
 const q=effective(p),pc=q.cota,pd=q.data,seriesMatch=p.data_referencia_financeira===r.data&&exactDecimal(p.registro_fonte.cota_data_comum)===exactDecimal(r.cota);
 if(pd===r.data&&exactDecimal(pc)===exactDecimal(r.cota))return {kind:'matching',text:q.pontual?'Cota coincide · série em conferência':'Coincide com catálogo',pub:p,seriesMatch,pontual:q.pontual};
 if(pd&&pd>r.data)return {kind:'pending',text:'Catálogo tem referência posterior',pub:p,seriesMatch};
 if(pd===r.data)return {kind:'pending',text:'Cota diferente na mesma data',pub:p,seriesMatch};
 return {kind:'pending',text:'Candidata não exibida',pub:p,seriesMatch};
}
// Cota pontual e serie de retornos sao eixos independentes. Nunca alterar a base financeira.
function quoteStatus(r,st=status(r)){
 if(!r.cota)return {kind:'missing',text:'Sem cota CVM'};
 const p=st.pub, c=p?.registro_fonte?.candidato;
 if(st.pontual)return {kind:'pontual-integrada',text:'Cota CVM pontual reproduzida e exibida'+(st.pontual.subclasse?' · subclasse '+st.pontual.subclasse:'')};
 if(!p||r.cnpj!==r.cnpj_cvm||c?.cnpj_financeiro!==r.cnpj_cvm)return {kind:'identity-review',text:'Identidade da cota em conferência'};
 if(c.id_subclasse!=null&&c.id_subclasse!=='')return {kind:'identity-review',text:'CNPJ coincide · conferir subclasse '+c.id_subclasse};
 if([...catalog.map.values()].filter(x=>x.registro_fonte.cnpj_caixa===r.cnpj).length!==1)return {kind:'identity-review',text:'CNPJ compartilhado · conferir classe/subclasse'};
 if(c.tipo_fundo!=='FI')return {kind:'identity-review',text:'CNPJ coincide · conferir tipo de fundo'};
 if(p.data_referencia_financeira&&r.data>p.data_referencia_financeira)return {kind:'exact-newer',text:'CNPJ coincide · cota mais recente localizada'};
 return {kind:'exact',text:'CNPJ coincide'};
}
function returnValue(r,k,st=status(r)){
 // O historico e imutavel; na coleta experimental, nao apresentar serie candidata pendente como aprovada.
 return data.modo==='conferencia_historica'||st.seriesMatch?r.retornos[k]:null;
}
function publicRow(r,s){if(s.pub)return s.pub;if(!catalog)return null;const p=catalog.map.get(key(r.siico));return p?.registro_fonte?.cnpj_caixa===r.cnpj?p:null}
function append(parent,tag,txt,cls){const e=document.createElement(tag);e.textContent=txt??'';if(cls)e.className=cls;parent.append(e);return e}
function visible(){const term=norm($('q').value).trim(), digits=term.replace(/\D/g,''),f=$('filter').value;return data.rows.filter(r=>(!term||norm([r.nome,r.siico,r.cnpj,r.cnpj_cvm].join(' ')).includes(term)||(/^\d+$/.test(term)&&key(r.siico)===key(term))||(digits.length>=4&&[r.cnpj,r.cnpj_cvm].some(c=>c?.includes(digits))))&&(f==='all'||status(r).kind===f||quoteStatus(r).kind===f))}
function bkey(r){return data.run_id+':'+data.tentativa+':'+r.siico+':'+r.data}
function bp(raw){const s=raw.trim();if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s)&&!/^\d+\.\d+$/.test(s))return null;const n=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s);return Number.isFinite(n)&&n>0?n:null}
function difference(r,raw){const n=bp(raw);return n&&r.cota&&(data.modo==='conferencia_historica'||quoteStatus(r).kind!=='identity-review')?String((Number(r.cota)/n-1)*100):null}
function draw(){
 if(!data)return;const count={matching:0,pending:0,missing:0,unknown:0};for(const r of data.rows)count[status(r).kind]++;
 $('total').textContent=data.total;$('available').textContent=data.cotas;$('matching').textContent=catalog?count.matching:'—';$('pending').textContent=catalog?count.pending:'—';
 const quoteCounts={};let series=0;for(const r of data.rows){const st=status(r),k=quoteStatus(r,st).kind;quoteCounts[k]=(quoteCounts[k]||0)+1;if(st.seriesMatch)series++}
 $('quoteMeta').textContent=catalog?(quoteCounts['pontual-integrada']||0)+' cotas pontuais coincidentes com rentabilidades em referência anterior · '+series+' séries coincidentes com a coleta · '+(quoteCounts['exact-newer']||0)+' cotas mais recentes ainda não exibidas · '+count.missing+' sem cota.':'Conferência de identidade indisponível; valores apenas candidatos.';
 shown=visible();$('count').textContent=shown.length+' de '+data.total+' fundos';const frag=document.createDocumentFragment();
 for(const r of shown){const st=status(r),p=publicRow(r,st),tr=document.createElement('tr'),f=append(tr,'td',r.nome);append(f,'small','SIICO '+r.siico+' · CNPJ '+r.cnpj+(r.cnpj_cvm&&r.cnpj_cvm!==r.cnpj?' · CVM '+r.cnpj_cvm:''));
 const q=effective(p),dt=append(tr,'td',date(q.data));if(q.pontual)append(dt,'small','Série: '+date(p.data_referencia_financeira));append(tr,'td',fmt(q.cota,8));append(tr,'td',date(r.data));const cvmCell=append(tr,'td',fmt(r.cota,8));if(data.modo==='conferencia_historica'&&r.cota_anterior!=null)append(cvmCell,'small',date(r.data_anterior)+': '+fmt(r.cota_anterior,8));
 for(const k of periodNames){const val=returnValue(r,k,st);append(tr,'td',fmt(val,4),Number(val)>0?'pos':Number(val)<0?'neg':'')}
 const td=append(tr,'td','', 'status'),tag=append(td,'span',st.text,'tag '+(st.kind==='matching'?'ok':st.kind==='pending'?'pending':'missing'));append(td,'small',quoteStatus(r,st).text);if(data.modo!=='conferencia_historica'&&r.cota&&!st.seriesMatch)append(td,'small','Rentabilidades em conferência · não exibidas');append(td,'small',friendly(r.triagem));if(!st.seriesMatch||st.kind!=='matching'){if(p?.motivo)append(td,'small',friendly(p.motivo));if(r.motivos.length)append(td,'small',r.motivos.map(friendly).join(' · '));const det=document.createElement('details');append(det,'summary','Fila e evidências');append(det,'small',friendly(r.prioridade_fila)+' · '+r.pendencias_fila.map(friendly).join(' · '));append(det,'small','Reconciliação: '+friendly(r.reconciliacao));td.append(det)}
 const b=append(tr,'td',''),input=document.createElement('input');input.type='text';input.inputMode='decimal';input.placeholder='0,00000000';input.disabled=!r.cota||(data.modo!=='conferencia_historica'&&quoteStatus(r,st).kind==='identity-review');input.setAttribute('aria-label','Cota banco '+r.nome+' '+date(r.data));input.value=bank.get(bkey(r))||'';b.append(input);const diff=append(tr,'td',fmt(difference(r,input.value),6));input.addEventListener('input',()=>{bank.set(bkey(r),input.value);diff.textContent=fmt(difference(r,input.value),6)});frag.append(tr)}
 $('body').replaceChildren(frag);$('csv').disabled=false;
}
function exportCsv(){
 if(!data)return;const quote=x=>{let s=String(x??'');if(/^[=+@\-\t\r]/.test(s)&&!/^[-+]?\d+(?:,\d+)?$/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 let fields=['SIICO','Fundo','CNPJ','CNPJ CVM','Data cota exibida no catálogo','Cota exibida no catálogo','Data série financeira do catálogo','Referência CVM candidata','Cota CVM localizada',...(data.modo==='conferencia_historica'?['Referência CVM anterior','Cota CVM anterior']:[]),'Dia %','Mês %','Ano %','12m %','Conferência','Identidade da cota','Triagem experimental','Motivos','Fila histórica','Cota banco (data CVM)','Dif. CVM − banco %'];const lines=[fields.map(quote).join(';')];
 for(const r of shown){const st=status(r),p=publicRow(r,st),raw=bank.get(bkey(r))||'';lines.push([r.siico,r.nome,r.cnpj,r.cnpj_cvm,date(effective(p).data),fmt(effective(p).cota,8),date(p?.data_referencia_financeira),date(r.data),fmt(r.cota,8),...(data.modo==='conferencia_historica'?[date(r.data_anterior),fmt(r.cota_anterior,8)]:[]),...periodNames.map(k=>fmt(returnValue(r,k,st),8)),st.text,quoteStatus(r,st).text,friendly(r.triagem),[p?.motivo,...r.motivos].filter(Boolean).map(friendly).join(' · '),friendly(r.prioridade_fila),bp(raw)?raw:'',fmt(difference(r,raw),6)].map(quote).join(';'))}
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='conferencia-cvm-'+data.referencia+'-run-'+data.run_id+'-'+data.tentativa+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function validateSnapshot(j,entry){
 if(!locked(j)||j.versao!==1||!['conferencia_experimental','conferencia_historica'].includes(j.modo)||j.referencia!==entry.referencia||j.run_id!==entry.run_id||j.tentativa!==entry.tentativa||j.total!==210||j.cotas!==entry.cotas)throw Error('Snapshot incompatível');mapRows(j.rows,'siico');if(j.modo==='conferencia_historica'&&(j.run_id!==48574467796||j.referencia!=='2026-12-08'||j.referencia_anterior!=='2026-12-07'||j.sha256_snapshot_legado!=='5caf4a29042b0ef9ae8ef022feb3e5da4143e82ee0ac389d8e5b528a22f42413'))throw Error('Arquivo histórico incompatível');
 for(const r of j.rows){if(!/^\d{14}$/.test(r.cnpj)||(!r.cota)!==(!r.data)||(r.cota&&(!validNum(r.cota)||Number(r.cota)<=0||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.data)||r.data>j.referencia))||!r.retornos||!Array.isArray(r.motivos)||!Array.isArray(r.pendencias_fila))throw Error('Registro incompatível')}
 if(j.rows.filter(r=>r.cota).length!==j.cotas)throw Error('Cobertura incompatível');
}
async function choose(){
 const id=++request, e=entries.find(x=>x.arquivo===$('history').value);if(!e)return;data=null;$('csv').disabled=true;$('body').replaceChildren();$('count').textContent='';$('quoteMeta').textContent='';for(const id of ['total','available','matching','pending'])$(id).textContent='—';$('meta').textContent='Carregando referência…';$('source').textContent='';
 try{const j=await read(snapshotPath+e.arquivo,e.sha256);validateSnapshot(j,e);if(id!==request)return;data=j;$('meta').textContent='Referência da coleta: '+date(j.referencia)+' · Processado em '+clock(j.gerado_em)+' · '+j.cotas+' cotas localizadas';const s=$('source');s.textContent='Execução CVM: ';const a=append(s,'a',String(j.run_id));a.href='https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/'+j.run_id;append(s,'span',' · tentativa '+j.tentativa+(j.modo==='conferencia_historica'?' · Referência histórica preservada. Cotas de 07/12 exibidas quando disponíveis; classificação posterior não aplicada.':' · Fila de revisão: '+clock(j.fila_origem)));draw()}catch(err){if(id===request)$('meta').textContent='Referência indisponível: '+err.message+'. Nenhum valor estimado.'}
}
async function init(){
 const id=++request;$('reload').disabled=true;$('history').disabled=true;$('csv').disabled=true;data=null;catalog=null;$('body').replaceChildren();$('source').textContent='';$('count').textContent='';$('quoteMeta').textContent='';for(const k of ['total','available','matching','pending'])$(k).textContent='—';$('meta').textContent='Verificando referências…';$('catalogMeta').textContent='Consultando base atual do catálogo…';
 try{const [idx,cp]=await Promise.all([read(snapshotPath+'indice.json'),loadCatalog().catch(e=>({error:e.message}))]);if(id!==request)return;if(idx.versao!==1||!Array.isArray(idx.snapshots)||!idx.snapshots.length)throw Error('Índice de referências inválido');entries=idx.snapshots;if(entries.some(e=>!/^run-\d+-\d+\.json$/.test(e.arquivo)||e.arquivo!=='run-'+e.run_id+'-'+e.tentativa+'.json'||!Number.isSafeInteger(e.run_id)||!Number.isSafeInteger(e.tentativa)))throw Error('Histórico incompatível');catalog=cp.error?null:await loadOverlay(cp,idx);if(id!==request)return;$('catalogMeta').textContent=catalog?'Base atual do catálogo: execução '+cp.t.run_id+' · validada em '+clock(cp.t.validado_em)+(cp.overlayError?' · Cotas pontuais indisponíveis: '+cp.overlayError:' · '+cp.overlay.size+' cotas pontuais integradas'):'Comparação com catálogo indisponível: '+cp.error;
 $('history').replaceChildren();for(const [i,e] of entries.entries()){const opt=append($('history'),'option',date(e.referencia)+(i===0?' · última coleta':' · histórico')+' · '+clock(e.gerado_em));opt.value=e.arquivo}$('history').disabled=false;await choose()}catch(err){$('meta').textContent='Central indisponível: '+err.message+'. Nenhum valor estimado.'}finally{$('reload').disabled=false}
}
$('q').addEventListener('input',draw);$('filter').addEventListener('change',draw);$('history').addEventListener('change',choose);$('csv').addEventListener('click',exportCsv);$('reload').addEventListener('click',init);init();


