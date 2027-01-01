/* V932.8.66 — refinamento mobile do Comparador, sem alterar o motor de comparação. */
(function(){
'use strict';
const root=document.documentElement,mq=matchMedia('(max-width:820px)'),$=id=>document.getElementById(id);
const resultMq=matchMedia('(max-width:820px), (pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)');
let resultOrigin=null,resultNext=null,resultHistory=false,resultBack=false;
let queued=false,activeBefore=false,originalNext=null,originalParent=null,cta=null,notice=null,insightsOpen=false,overlayWasOpen=false,observed=false;
let r254SearchOriginal=null, r352RenderedRows=null, r352RenderedLength=-1;
// R352: retain mobile workspace DOM between tabs; restore only when crossing to desktop.
const r254DocText=new Map();
function active(){return mq.matches&&root.dataset.v875View==='comparador';}
function text(el,value){if(el&&el.textContent!==value)el.textContent=value;}
function selectionCount(){
 try{return typeof comparSet!=='undefined'?comparSet.size:parseInt($('comparWorkspaceAsideCountV758')?.textContent,10)||0;}catch(e){return 0;}
}
// V932.8.76: mobile-only bottom sheet, retaining native select values and events.
const mc876Controls=new Map(),mc876Copy=new Map();
let mc876Dialog=null,mc876Invoker=null;
let r411Chips=null;
function mc876Set(el,value){
 if(!el)return;
 const old=mc876Copy.get(el);
 if(!old||el.textContent!==old.applied)mc876Copy.set(el,{original:el.textContent,applied:value});
 if(el.textContent!==value)el.textContent=value;
}
function mc876Close(fromHistory=false,restore=true){
 const d=mc876Dialog,b=mc876Invoker;mc876Dialog=mc876Invoker=null;
 if(d&&!fromHistory)window.__mobileHistoryV932875?.close('compare-filter');
 if(d?.open)d.close();d?.remove();
 if(restore&&b?.isConnected&&active())b.focus({preventScroll:true});
}
function r261OptionLabel(select,raw){
 if(select.id!=='comparWorkspaceCategoryV723')return raw;
 return ({'RF Simples':'RF simples','Renda Fixa':'Renda fixa','RF Ref.':'RF referenciado','RF Curto':'RF curto prazo','Fundo de Índice':'Fundo de índice','FMP / Privatização':'FMP / Privatização'})[raw]||raw;
}
function mc876Button(label,cls){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;}
function mc876Open(select,trigger,title){
 if(!active()||select.disabled||mc876Dialog)return;
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return;
 const d=document.createElement('dialog');d.id='mc876Dialog';d.setAttribute('aria-labelledby','mc876DialogTitle');
 const panel=document.createElement('div');panel.className='mc876-panel';
 const head=document.createElement('header'),heading=document.createElement('h2');heading.id='mc876DialogTitle';heading.textContent=title;
 const close=mc876Button('×','mc876-close');close.setAttribute('aria-label','Fechar sem aplicar');head.append(heading,close);
 const body=document.createElement('div');body.className='mc876-options';
 const chosen=select.value;
 for(const opt of select.options){
  if(opt.hidden)continue;
  const b=mc876Button(r261OptionLabel(select,opt.textContent.trim()),'mc876-option');b.disabled=opt.disabled;
  const v=opt.value;b.setAttribute('aria-pressed',String(v===chosen));
  b.addEventListener('click',()=>{
   if(!active()||select.disabled||!Array.from(select.options).some(o=>!o.disabled&&!o.hidden&&o.value===v))return;
   if(select.value!==v){select.value=v;select.dispatchEvent(new Event('change',{bubbles:true}));schedule();}
   mc876Close();
  });
  body.append(b);
 }
 close.addEventListener('click',()=>mc876Close());
 panel.append(head,body);d.append(panel);document.body.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();mc876Close();});
 d.addEventListener('click',e=>{if(e.target===d)mc876Close();});
 mc876Dialog=d;mc876Invoker=trigger;
 try{d.showModal();close.focus({preventScroll:true});window.__mobileHistoryV932875?.open('compare-filter',()=>mc876Close(true));}catch(e){mc876Close();}
}
function mc876Sync(workspace,list){
 const supported=typeof HTMLDialogElement!=='undefined'&&typeof HTMLDialogElement.prototype.showModal==='function';
 if(supported)for(const [id,title] of [['comparWorkspaceCategoryV723','Selecionar categoria'],['comparWorkspaceRiskV723','Selecionar perfil de risco']]){
  const select=$(id);if(!select)continue;
  let button=mc876Controls.get(select);
  if(!button?.isConnected){
   button=mc876Button('','mc876-trigger');button.setAttribute('aria-haspopup','dialog');
   // Keep the label associated with the original native control; the trigger has its own accessible name.
   select.after(button);select.setAttribute('data-mc876-native','');mc876Controls.set(select,button);
   button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();mc876Open(select,button,title);});
  }
  const label=r261OptionLabel(select,select.selectedOptions[0]?.textContent.trim()||'Selecionar');
  text(button,label);button.setAttribute('aria-label',title+': '+label);button.toggleAttribute('data-r411-selected',!!select.value);button.disabled=select.disabled;
 }
 const empty=list.querySelector('.compar-workspace-empty-v723');
 const strong=empty?.querySelector('strong'),desc=empty?.querySelector('span');
 // Only rewrite the initial empty state; preserve no-results and one-character messages.
 const search=$('comparWorkspaceSearchV723'),idle=!search?.value.trim()&&!$('comparWorkspaceCategoryV723')?.value&&!$('comparWorkspaceRiskV723')?.value&&list.classList.contains('is-discovery-idle-v779');
 workspace.toggleAttribute('data-mc876-idle',idle);
 if(idle&&strong&&desc){
  mc876Set(strong,'Selecione de 2 a 6 fundos');
  mc876Set(desc,'Digite 2 caracteres ou use os filtros.');
 }
 for(const el of mc876Copy.keys())if(!el.isConnected)mc876Copy.delete(el);
}
function mc876Restore(){
 mc876Close(false,false);
 for(const [select,b] of mc876Controls){select.removeAttribute('data-mc876-native');b.remove();}
 mc876Controls.clear();
 for(const [el,old] of mc876Copy){if(el.isConnected&&el.textContent===old.applied)el.textContent=old.original;}
 mc876Copy.clear();
}
// V932.8.78 — reversible presentation only; never change the financial model.
const mc878Originals=new Map(),mc878Risks=new Set();
function mc878Format(raw){
 const normalized=raw.replace(/(\d)\s+%/g,'$1%').replace(/\bD\+\s*0+(\d+)\b/gi,'D+$1');
 // Format only whole monetary strings; never alter cotas, percentages or model values.
 return normalized.replace(/^(\s*R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+))(?:(,\d))?(\s*)$/,(_,base,frac,tail)=>base+(frac?frac+'0':',00')+tail);
}
function mc878Apply(el){
 if(!el||el.children.length)return;
 const raw=el.textContent,formatted=mc878Format(raw.replace(/\u00a0/g,' '));
 if(raw!==formatted){mc878Originals.set(el,{raw,formatted});el.textContent=formatted;}
}
function mc878Risk(el){
 if(!el)return;
 const risk=el.textContent.trim().toLowerCase();
 if(!['conservador','moderado','arrojado','agressivo'].includes(risk))return;
 if(el.dataset.mc878Risk!==risk)el.dataset.mc878Risk=risk;
 mc878Risks.add(el);
}
function mc878Clean(scope){
 for(const [el,v] of mc878Originals){
  if(!el.isConnected){mc878Originals.delete(el);continue;}
  if(scope?.contains(el)){if(el.textContent===v.formatted)el.textContent=v.raw;mc878Originals.delete(el);}
 }
 for(const el of mc878Risks){
  if(!el.isConnected){mc878Risks.delete(el);continue;}
  if(scope?.contains(el)){el.removeAttribute('data-mc878-risk');mc878Risks.delete(el);}
 }
}
function mc878Workspace(workspace){
 workspace.querySelectorAll('.compar-workspace-meta-v758>span').forEach(mc878Risk);
 workspace.querySelectorAll('.compar-workspace-return-v723>strong').forEach(mc878Apply);
}
const r262Copies=new Map();
const r262Categories={'MM':'Multimercado','MULTIMERCADO':'Multimercado','RENDA FIXA':'Renda fixa','RF SIMPLES':'RF simples','RF REFERENCIADO':'RF referenciado','RF CURTO PRAZO':'RF curto prazo','RF LONGO PRAZO':'RF longo prazo','AÇÕES':'Ações','ACOES':'Ações','FMP / PRIVATIZAÇÃO':'FMP / Privatização','FUNDO DE ÍNDICE':'Fundo de índice','INVESTIMENTO IMOBILIÁRIO':'Investimento imobiliário'};
function r262Set(el,value){
 if(!el||el.children.length||el.textContent===value)return;
 const prev=r262Copies.get(el);
 r262Copies.set(el,{original:prev&&el.textContent===prev.applied?prev.original:el.textContent,applied:value});
 el.textContent=value;
}
function r262Restore(){
 for(const [el,v] of r262Copies){if(el.isConnected&&el.textContent===v.applied)el.textContent=v.original;}
 r262Copies.clear();
}
function r262Result(overlay,table){
 for(const el of r262Copies.keys())if(!el.isConnected)r262Copies.delete(el);
 for(const el of table.querySelectorAll('thead .ct-fundo-cat')){
  const category=r262Categories[el.textContent.trim().toUpperCase()];
  if(category)r262Set(el,category);
 }
 const n=selectionCount()||table.querySelectorAll('thead th.ct-fundo').length;
 const title=overlay.querySelector('#mc866InsightsToggle');
 if(title&&n)r262Set(title,'Destaques do comparativo');
}
function mc878Result(overlay,table){
 table.querySelectorAll('.ct-cell-text-v728').forEach(mc878Apply);
 table.querySelectorAll('tbody tr').forEach(tr=>{
  const label=tr.querySelector('.ct-indicator-label-v757');
  if(label&&/^perfil de risco\b/i.test(label.textContent.trim()))tr.querySelectorAll('.ct-cell-text-v728').forEach(mc878Risk);
 });
 overlay.querySelectorAll('#comparInsightsV728 :is(.compar-kpi-v731,.comp-ux-card)>:is(strong,em)').forEach(mc878Apply);
 // Prune only disconnected nodes, so the original strings can be restored on desktop.
 mc878Clean(null);
}

function r254FilterSync(workspace){
 const controls=workspace.querySelector('.compar-workspace-controls-v723'),search=$('comparWorkspaceSearchV723');
 if(!controls||!search)return;
 // R411: visible filters, removable active choices, no shared catalog exclusion.
 if(!r254SearchOriginal)r254SearchOriginal={el:search,value:search.getAttribute('placeholder')};
 if(search.placeholder!=='Nome, SIART, CNPJ ou benchmark')search.placeholder='Nome, SIART, CNPJ ou benchmark';
 const selected=['comparWorkspaceCategoryV723','comparWorkspaceRiskV723'].map($).filter(el=>el?.value);
 const signature=JSON.stringify(selected.map(el=>[el.id,el.value,el.selectedOptions[0]?.textContent]));
 if(!r411Chips){r411Chips=document.createElement('div');r411Chips.id='r411CompareChips';r411Chips.setAttribute('aria-label','Filtros ativos');controls.append(r411Chips);}
 if(r411Chips.dataset.signature!==signature){
  r411Chips.dataset.signature=signature;
  r411Chips.replaceChildren(...selected.map(el=>{
   const label=r261OptionLabel(el,el.selectedOptions[0]?.textContent.trim()||el.value);
   const b=mc876Button(label+' ×','r411-filter-chip');b.setAttribute('aria-label','Remover filtro: '+label);
   b.addEventListener('click',()=>{if(!active())return;el.value='';el.dispatchEvent(new Event('change',{bubbles:true}));mc876Controls.get(el)?.focus({preventScroll:true});});return b;
  }));
 }
 r411Chips.hidden=!selected.length;
 const clear=$('comparWorkspaceClearFiltersV758'),has=!!search.value.trim()||!!selected.length;
 if(clear){clear.hidden=!has;clear.disabled=!has;}
}
function r254FilterRestore(workspace){
 r411Chips?.remove();r411Chips=null;
 if(r254SearchOriginal){const {el,value}=r254SearchOriginal;if(value===null)el.removeAttribute('placeholder');else el.setAttribute('placeholder',value);r254SearchOriginal=null;}
}

function r254DocumentSync(table){
 for(const [node,original] of r254DocText)if(!node.isConnected||!table.contains(node))r254DocText.delete(node);
 for(const link of table.querySelectorAll('thead th.ct-fundo :is(a,button)')){
  const label=link.textContent.trim();
  if(!/^boletim\s+comercial(?:\s*[↗→])?$/i.test(label))continue;
  link.classList.add('r254-bulletin');
  const walker=document.createTreeWalker(link,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(!r254DocText.has(node)&&/boletim\s+comercial/i.test(node.nodeValue)){
    const original=node.nodeValue,next=original.replace(/boletim\s+comercial/i,'Boletim comercial');
    if(next!==original){r254DocText.set(node,original);node.nodeValue=next;}
   }
  }
 }
}
function r254DocumentRestore(table){
 table.querySelectorAll('.r254-bulletin').forEach(el=>el.classList.remove('r254-bulletin'));
 for(const [node,raw] of r254DocText)if(node.isConnected)node.nodeValue=raw;
 r254DocText.clear();
}

function setupWorkspace(){
 const workspace=$('comparWorkspaceV723'),strip=$('comparWorkspaceSelectionStripV765'),list=$('comparWorkspaceListV723');
 if(!workspace||!strip||!list)return;
 if(!active()){
  if(mq.matches){if(activeBefore)mc876Close(false,false);activeBefore=false;return;}
  r352RenderedRows=null;r352RenderedLength=-1;
  r254FilterRestore(workspace);mc876Restore();mc878Clean(workspace);workspace.removeAttribute('data-mc876-idle');
  if(cta&&originalParent&&cta.parentNode&&cta!==originalNext){
   originalParent.insertBefore(cta,originalNext?.parentNode===originalParent?originalNext:null);
  }
  cta=originalParent=originalNext=null;notice?.remove();notice=null;
  workspace.removeAttribute('data-mc866-active');workspace.removeAttribute('data-mc866-count');
  activeBefore=false;return;
 }
 if(!workspace.hasAttribute('data-mc866-active'))workspace.setAttribute('data-mc866-active','');
 const rows=typeof allRows==='undefined'?null:allRows;
 const length=Array.isArray(rows)?rows.length:0;
 if(!activeBefore||rows!==r352RenderedRows||length!==r352RenderedLength){
  activeBefore=true;
  if(typeof comparWorkspacePopulateCategoriesV723==='function'&&$('comparWorkspaceCategoryV723')?.options.length<=1&&length)comparWorkspacePopulateCategoriesV723();
  // Only the first native render or a changed data source needs to reconstruct the list.
  const needsRender=list.dataset.resultCount===undefined||r352RenderedRows!==null&&(rows!==r352RenderedRows||length!==r352RenderedLength)||r352RenderedLength===0&&length>0;
  if(needsRender&&typeof comparWorkspaceRenderV723==='function')comparWorkspaceRenderV723({preserveScroll:true});
  r352RenderedRows=rows;r352RenderedLength=length;
 }
 const native=$('comparWorkspacePrimaryActionV767');
 if(native&&!cta){cta=native;originalParent=native.parentNode;originalNext=native.nextSibling;strip.after(native);}
 const n=selectionCount();
 if(workspace.getAttribute('data-mc866-count')!==String(n))workspace.setAttribute('data-mc866-count',String(n));
 if(!notice){
  notice=document.createElement('p');notice.id='mc866SelectionHelp';notice.setAttribute('aria-live','polite');
  strip.querySelector('.compar-workspace-selection-summary-v765')?.append(notice);
 }
 text(notice,n===0?'Selecione pelo menos 2 fundos.':n===1?'Selecione mais 1 fundo.':n===6?'Limite de 6 fundos atingido.':'Seleção pronta para comparar.');
 mc876Sync(workspace,list);mc878Workspace(workspace);r254FilterSync(workspace);
}
// V932.8.79 — shorten only visible indicator text; retain original help and events.
const mc879Labels=new Map();
const mc879ShortLabels=new Map([
 ['Taxa de administração ↓','Taxa de adm. ↓'],
 ['Retorno no mês','Retorno mês'],
 ['Retorno no ano','Retorno ano'],
 ['Retorno em 12 meses','Retorno 12M'],
 ['% do CDI em 12 meses','% do CDI em 12M'],
 ['Cotização','Cotização do resgate'],
 ['Pagamento','Liquidação do resgate']
]);
function mc879Shorten(raw){
 const short=mc879ShortLabels.get(raw.trim());
 return short===undefined?raw:raw.replace(raw.trim(),short);
}
function mc879SyncLabels(table){
 for(const [node,old] of mc879Labels){
  if(!node.isConnected||!table.contains(node))mc879Labels.delete(node);
  else if(node.nodeValue!==old.short)mc879Labels.delete(node);
 }
 for(const label of table.querySelectorAll('tbody .ct-indicator-label-v757')){
  // Only direct text nodes, never remove the native help icon or tooltip.
  for(const node of label.childNodes){
   if(node.nodeType!==3||mc879Labels.has(node))continue;
   const raw=node.nodeValue,short=mc879Shorten(raw);
   if(short!==raw){mc879Labels.set(node,{raw,short});node.nodeValue=short;}
  }
 }
}
function mc879RestoreLabels(){
 for(const [node,old] of mc879Labels)if(node.isConnected&&node.nodeValue===old.short)node.nodeValue=old.raw;
 mc879Labels.clear();
}

const r2652Copy=new Map();
function r2652Set(el,value){if(!el||el.children.length||el.textContent===value)return;const old=r2652Copy.get(el);if(!old||el.textContent!==old.applied)r2652Copy.set(el,{raw:el.textContent,applied:value});else old.applied=value;el.textContent=value;}
function r2652Restore(){for(const [el,old] of r2652Copy)if(el.isConnected&&el.textContent===old.applied)el.textContent=old.raw;r2652Copy.clear();}
function r2652Presentation(overlay,table){
 if(!mq.matches){r2652Restore();return;}
 for(const el of r2652Copy.keys())if(!el.isConnected)r2652Copy.delete(el);
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
 const categories={'MM':'Multimercado','MULTIMERCADO':'Multimercado','ACOES':'Ações','RENDA FIXA':'Renda fixa','RF SIMPLES':'RF simples','RF REFERENCIADO':'RF referenciado','RF CURTO PRAZO':'RF curto prazo','FMP / PRIVATIZACAO':'FMP / Privatização','CAMBIAL':'Cambial'};
 for(const el of table.querySelectorAll('thead .ct-fundo-cat')){const label=categories[normalize(el.textContent)];if(label)r2652Set(el,label);}
 for(const tr of table.querySelectorAll('tbody tr')){
  const label=tr.querySelector('.ct-indicator-label-v757');if(!label)continue;
  const name=normalize(label.textContent);
  if(/^APLICACAO MINIMA/.test(name))for(const el of tr.querySelectorAll('.ct-cell-text-v728')){
   const raw=el.textContent.trim();if(/^R\$\s*\d+(?:\.\d{3})*$/.test(raw))r2652Set(el,raw+',00');
  }
  for(const node of label.childNodes){if(node.nodeType!==3)continue;const raw=node.nodeValue,clean=raw.trim();const next=clean==='Pagamento'?'Liquidação do resgate':clean==='Cotização'?'Cotização do resgate':null;if(next){const span=document.createElement('span');span.className='r2652-mobile-label';span.textContent=next;const orig=document.createElement('span');orig.className='r2652-original-label';orig.textContent=raw;node.replaceWith(orig,span);}}
 }
 
 const add=overlay.querySelector('#comparQuickAddV724'); // Native selection controls remain untouched.
}


const r263Copy=new Map();
function r263Set(node,value){if(!node||node.nodeValue===value)return;const old=r263Copy.get(node);r263Copy.set(node,{raw:old&&node.nodeValue===old.applied?old.raw:node.nodeValue,applied:value});node.nodeValue=value;}
function r263Restore(){for(const [node,v] of r263Copy)if(node.isConnected&&node.nodeValue===v.applied)node.nodeValue=v.raw;r263Copy.clear();}
function r263Presentation(overlay,table){
 for(const node of r263Copy.keys())if(!node.isConnected)r263Copy.delete(node);
 const cats={'MM':'Multimercado','MULTIMERCADO':'Multimercado','RF':'Renda fixa','RENDA FIXA':'Renda fixa','RF CURTO PRAZO':'RF curto prazo','RF REFERENCIADO':'RF referenciado','RF SIMPLES':'RF simples','ACOES':'Ações','AÇÕES':'Ações','FMP / PRIVATIZAÇÃO':'FMP / Privatização'};
 for(const el of table.querySelectorAll('thead .ct-fundo-cat'))for(const node of el.childNodes)if(node.nodeType===3){const value=cats[node.nodeValue.trim().toUpperCase()];if(value)r263Set(node,value);}
 for(const tr of table.querySelectorAll('tbody tr')){
  const label=tr.querySelector('.ct-indicator-label-v757');if(!label)continue;
  const raw=Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').trim();
  const next=({'Cotização':'Cotização do resgate','Pagamento':'Liquidação do resgate'})[raw];
  if(next)for(const node of label.childNodes)if(node.nodeType===3&&node.nodeValue.trim()===raw)r263Set(node,next);
  if(/^aplica[cç][aã]o m[ií]nima/i.test(raw))for(const el of tr.querySelectorAll('.ct-cell-text-v728'))if(!el.children.length&&el.firstChild?.nodeType===3){
   const v=el.textContent.trim();if(/^R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(v)){const [whole,decimal='']=v.split(',');r263Set(el.firstChild,whole+','+decimal.padEnd(2,'0'));}
  }
 }
 
}

const r266Styles=new Map(),r266Text=new Map();
function r266Style(el,props){if(!el)return;let saved=r266Styles.get(el);if(!saved){saved=new Map();r266Styles.set(el,saved)}for(const [key,value] of Object.entries(props)){if(!saved.has(key))saved.set(key,[el.style.getPropertyValue(key),el.style.getPropertyPriority(key)]);if(el.style.getPropertyValue(key)!==value||el.style.getPropertyPriority(key)!=='important')el.style.setProperty(key,value,'important')}}
function r266Set(node,value){if(!node||node.nodeValue===value)return;if(!r266Text.has(node))r266Text.set(node,{raw:node.nodeValue,applied:value});else r266Text.get(node).applied=value;node.nodeValue=value}
function r266Restore(){document.querySelectorAll('#comparTable [data-r2663-align]').forEach(el=>el.removeAttribute('data-r2663-align'));for(const [el,props] of r266Styles)if(el.isConnected)for(const [key,[value,priority]] of props){if(value)el.style.setProperty(key,value,priority);else el.style.removeProperty(key)}r266Styles.clear();for(const [node,v] of r266Text)if(node.isConnected&&node.nodeValue===v.applied)node.nodeValue=v.raw;r266Text.clear()}
function r266Presentation(overlay,table){
 for(const el of r266Styles.keys())if(!el.isConnected)r266Styles.delete(el);
 for(const node of r266Text.keys())if(!node.isConnected)r266Text.delete(node);
 const cats={'MM':'Multimercado','MULTIMERCADO':'Multimercado','RF':'Renda fixa','RENDA FIXA':'Renda fixa','RF CURTO PRAZO':'RF curto prazo','RF REFERENCIADO':'RF referenciado','RF SIMPLES':'RF simples','RF LONGO PRAZO':'RF longo prazo','RF REF.':'RF referenciado','RF CURTO':'RF curto prazo','FUNDO DE ÍNDICE':'Fundo de índice','INVESTIMENTO IMOBILIÁRIO':'Investimento imobiliário','ACOES':'Ações','AÇÕES':'Ações','FMP / PRIVATIZAÇÃO':'FMP / Privatização'};
 const headers=Array.from(table.querySelectorAll('thead th.ct-fundo'));
 const flat=overlay.hasAttribute('data-r284-flat');
 if(flat){
  // R286: discard only legacy header geometry; the flat renderer owns the header.
  for(const [el,props] of r266Styles)if(table.tHead?.contains(el)){for(const [key,[value,priority]] of props){if(value)el.style.setProperty(key,value,priority);else el.style.removeProperty(key);}r266Styles.delete(el);}
 }else{
 for(const th of headers){
  r266Style(th,{'height':'auto','min-height':'0','max-height':'none','vertical-align':'top','padding':'5px','position':'relative','z-index':'0','isolation':'isolate'});for(const child of th.children){if(child.matches('.ct-remove'))continue;r266Style(child,{'height':'auto','min-height':'0','max-height':'none','min-width':'0','max-width':'100%','justify-content':'flex-start','align-content':'start','flex':'0 0 auto'});}
  const meta=th.querySelector('.ct-fundo-meta-v756'),left=th.querySelector('.ct-fundo-meta-left-v756'),remove=th.querySelector('.ct-remove'),name=th.querySelector('.ct-fundo-nome'),cat=th.querySelector('.ct-fundo-cat');
  r266Style(name,{'display':'block','height':'auto','min-height':'0','max-height':'none','white-space':'normal','overflow':'visible','overflow-wrap':'anywhere','-webkit-line-clamp':'unset','padding-right':'24px','margin':'0'});
  r266Style(meta,{'position':'static','display':'grid','grid-template-columns':'minmax(0,1fr)','align-items':'center','gap':'1px','height':'auto','min-height':'0','max-height':'none','margin':'0','padding':'0','inset':'auto'});
  r266Style(left,{'display':'flex','flex-direction':'column','justify-content':'flex-start','align-items':'flex-start','height':'auto','min-height':'0','max-height':'none','width':'100%','min-width':'0','max-width':'100%','gap':'1px'});
  r266Style(cat,{'display':'inline-block','height':'auto','min-height':'0','max-width':'100%','min-width':'0','white-space':'normal','overflow-wrap':'anywhere','overflow':'visible','text-overflow':'clip','text-transform':'none','box-sizing':'border-box','line-height':'1.2'});
  if(cat)for(const node of cat.childNodes)if(node.nodeType===3){const label=cats[node.nodeValue.trim().toUpperCase()];if(label)r266Set(node,label)}
  r266Style(remove,{'position':'absolute','inset':'0 0 auto auto','width':'26px','min-width':'26px','height':'32px','min-height':'32px','margin':'0','padding':'0','float':'none','z-index':'1'});
  for(const el of th.querySelectorAll('.r249-compare-commercial,.r254-bulletin,.ct-fundo-doc-label-v755'))r266Style(el,{'height':'auto','min-height':'0','max-height':'none','white-space':'normal','overflow-wrap':'anywhere','overflow':'visible','margin':'0','padding':'0'});
 }
 // R266.3: measure the natural content, then align metadata across all selected columns.
 for(const selector of ['.ct-fundo-nome','.ct-fundo-cat']){
  const nodes=headers.map(th=>th.querySelector(selector)).filter(Boolean);
  for(const el of nodes)r266Style(el,{'min-height':'0'});
  const height=Math.ceil(Math.max(0,...nodes.map(el=>el.getBoundingClientRect().height)));
  if(height>0)for(const el of nodes)r266Style(el,{'min-height':height+'px'});
 }
 }
 for(const th of headers){
  const el=th.querySelector('.ct-fundo-doc-label-v755')||th.querySelector('.ct-fundo-nome');
  if(el)for(const node of el.childNodes)if(node.nodeType===3)r266Set(node,node.nodeValue.replace(/\bInflacao\b/gi,'Inflação'));
 }
 for(const tr of table.querySelectorAll('tbody tr')){
  const label=tr.querySelector('.ct-indicator-label-v757');if(!label)continue;
  const labelText=Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.nodeValue).join(' ').trim();
  // R266.7: the mobile navigation label map owns the displayed terminology; do not overwrite it.
  const numeric=/^(?:Mês atual|Retorno|No ano|12 meses|%|Taxa|Aplicação|Cotização|Liquidação|Pagamento|Conversão)/i.test(labelText);
  tr.toggleAttribute('data-r2663-align',numeric);
 }
 const legend=overlay.querySelector('#radarCompareLegendR210'),pager=overlay.querySelector('#mc882Pager');
 r266Style(legend,{'display':'flex','flex-wrap':'wrap','align-content':'start','align-items':'center','gap':'0 5px','position':'relative','height':'auto','min-height':'0','max-height':'none','flex':'0 0 auto','overflow':'visible','margin':'0','padding':'0 9px'});
 r266Style(legend?.querySelector('.radar-compare-explanation'),{'flex':'0 0 100%','position':'static','height':'auto','max-height':'none','margin':'4px 0','white-space':'normal','overflow-wrap':'anywhere'});
 r266Style(pager,{'position':'relative','inset':'auto','height':'34px','min-height':'34px','max-height':'34px','flex':'0 0 auto','margin':'0','transform':'none'});
 for(const tr of table.querySelectorAll('tbody tr')){
  const label=tr.querySelector('.ct-indicator-label-v757');if(!label)continue;
  // R266.7: preserve the original row label for the mobile grouping logic.
  if(/^aplica[cç][aã]o m[ií]nima/i.test(label.textContent.trim()))for(const el of tr.querySelectorAll('.ct-cell-text-v728'))for(const node of el.childNodes)if(node.nodeType===3){const raw=node.nodeValue.trim();if(/^R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(raw)){const [whole,decimal='']=raw.split(',');r266Set(node,whole+','+decimal.padEnd(2,'0'))}}
 }
 const title=overlay.querySelector('#mc866InsightsToggle');if(title&&selectionCount())text(title,'Destaques do comparativo');
}

function setupOverlay(){
 const overlay=$('comparOverlay'),insights=$('comparInsightsV728'),table=$('comparTable');
 if(!overlay||!insights||!table)return;
 const open=overlay.classList.contains('open');
 if(!resultMq.matches||!open){
  if(!overlayWasOpen&&!overlay.hasAttribute('data-mc866-mobile'))return;
  r266Restore();r2652Restore();r263Restore();r254DocumentRestore(table);mc879RestoreLabels();mc878Clean(overlay);r262Restore();
  if(resultHistory){resultHistory=false;if(!resultBack&&!open)window.__mobileHistoryV932875?.close('compare-result');}
  resultBack=false;
  insights.querySelector('#mc866InsightsToggle')?.remove();
  const generated=insights.querySelector('[data-mc866-generated-id]');if(generated){generated.removeAttribute('id');generated.removeAttribute('data-mc866-generated-id');}
  insights.removeAttribute('data-mc866-ready');insights.removeAttribute('data-mc866-expanded');
  overlay.querySelector('#r388FmpNotice')?.remove();
  overlay.querySelector('#mc866ScrollHint')?.remove();overlay.removeAttribute('data-mc866-mobile');overlay.removeAttribute('data-mc877-count');
  table.style.removeProperty('--mc877-min-width');table.style.removeProperty('--mc877-label-width');
  if(resultOrigin){if(overlay.parentNode===document.body&&resultOrigin.isConnected)resultOrigin.insertBefore(overlay,resultNext?.parentNode===resultOrigin?resultNext:null);resultOrigin=resultNext=null;}
  overlayWasOpen=false;insightsOpen=false;return;
 }
 if(!overlayWasOpen){
  overlayWasOpen=true;insightsOpen=false;
  if(overlay.parentNode!==document.body){resultOrigin=overlay.parentNode;resultNext=overlay.nextSibling;document.body.append(overlay);}
  if(mq.matches)resultHistory=!!window.__mobileHistoryV932875?.open('compare-result',()=>{
   resultBack=true;resultHistory=false;
   if(overlay.classList.contains('open'))$('comparClose')?.click();
  });
 }
 overlay.setAttribute('data-mc866-mobile','');
 const n=table.querySelectorAll('thead th.ct-fundo').length||selectionCount();
 if(overlay.dataset.mc877Count!==String(n))overlay.dataset.mc877Count=String(n);
 const w=n<=2?300:96+140*n;
 if(table.style.getPropertyValue('--mc877-min-width')!==w+'px')table.style.setProperty('--mc877-min-width',w+'px');
 const labelWidth=n<=2?'29%':'96px';
 if(table.style.getPropertyValue('--mc877-label-width')!==labelWidth)table.style.setProperty('--mc877-label-width',labelWidth);
 const top=insights.querySelector('.comp-ux-insights-top,.compar-insights-title-v731'),grid=insights.querySelector('.comp-ux-grid,.compar-kpi-grid-v731');
 if(top&&grid){
  let toggle=top.querySelector('#mc866InsightsToggle');
  if(!toggle){
   toggle=document.createElement('button');toggle.id='mc866InsightsToggle';toggle.type='button';
   toggle.textContent='Destaques do comparativo';
   toggle.addEventListener('click',()=>{insightsOpen=!insightsOpen;sync();});
   top.prepend(toggle);
  }
  if(!grid.id){grid.id='mc866InsightsGrid';grid.setAttribute('data-mc866-generated-id','');}
  toggle.setAttribute('aria-controls',grid.id);toggle.setAttribute('aria-expanded',String(insightsOpen));
  insights.setAttribute('data-mc866-ready','');insights.toggleAttribute('data-mc866-expanded',insightsOpen);
 }
 mc878Result(overlay,table);mc879SyncLabels(table);r254DocumentSync(table);if(mq.matches){r266Presentation(overlay,table);}else{r266Restore();r263Restore();r262Restore();}
 const scroller=overlay.querySelector('.compar-scroll');
 if(scroller){
  const hasFmp=Array.from(table.querySelectorAll('thead .ct-fundo-cat')).some(el=>/\bFMP\b/i.test(el.textContent));
  let notice=overlay.querySelector('#r388FmpNotice');
  if(hasFmp&&!notice){
   notice=document.createElement('div');notice.id='r388FmpNotice';notice.setAttribute('role','note');
   notice.style.cssText='margin:6px 10px;padding:9px 10px;border:1px solid var(--radar-border,#40556b);border-radius:8px;background:var(--radar-control,#202b38);color:var(--radar-text,#f2f3f5);font:500 12px/1.45 Inter,system-ui,sans-serif';
   const lead=document.createElement('strong');lead.textContent='Aplicação com recursos do FGTS. Resgate sujeito às regras do FGTS.';
   const detail=document.createElement('div');detail.textContent='Prazo de pagamento, aplicação mínima e tributação não são diretamente comparáveis com fundos comuns.';
   notice.append(lead,detail);scroller.before(notice);
  }else if(!hasFmp)notice?.remove();
  let hint=overlay.querySelector('#mc866ScrollHint');
  if(!hint){hint=document.createElement('p');hint.id='mc866ScrollHint';scroller.before(hint);}
  text(hint,n<=2?'Comparação lado a lado · '+n+' fundos':'Comparação · '+n+' fundos · deslize para os lados');
 }
}
function r271HeaderCount(){
 const header=$('mf860Header');let count=$('r271CompareCount');
 if(!active()||!root.hasAttribute('data-mobile-foundation-v932860')||!header){count?.remove();return;}
 if(!count){count=document.createElement('span');count.id='r271CompareCount';count.setAttribute('aria-live','polite');}
 if(count.parentElement!==header)header.append(count);
 const n=selectionCount();text(count,n+' de 6');count.setAttribute('aria-label',n+' de 6 fundos selecionados');
}
function sync(){queued=false;setupWorkspace();setupOverlay();r271HeaderCount();}
// Router calls this after revealing the workspace, before the next paint.
window.__radarComparePrepareR352=()=>{if(active()&&observed)sync();};
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
function init(){
 if(observed)return;observed=true;
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-v875-view','data-mobile-foundation-v932860']});
 const stage=$('v877-stage');if(stage)new MutationObserver(records=>{if(records.some(rec=>Array.from(rec.addedNodes).some(n=>n.nodeType===1&&n.id==='mf860Header')))schedule();}).observe(stage,{childList:true});
 const workspace=$('comparWorkspaceV723'),overlay=$('comparOverlay'),insights=$('comparInsightsV728');
 if(overlay)new MutationObserver(schedule).observe(overlay,{attributes:true,attributeFilter:['class'],childList:true});
 if(insights)new MutationObserver(schedule).observe(insights,{childList:true,subtree:true});
 const table=$('comparTable');if(table)new MutationObserver(schedule).observe(table,{childList:true,subtree:true,characterData:true});
 if(workspace){const changes=new MutationObserver(()=>{if(active()){setupWorkspace();r271HeaderCount();window.__radarCompareCopyR352?.();changes.takeRecords();}});changes.observe(workspace,{childList:true,subtree:true,characterData:true});}
 window.addEventListener('ranking-mobile-data-v932892',()=>{if(active())schedule();});
 new MutationObserver(()=>{if(active())schedule();}).observe(root,{attributes:true,attributeFilter:['data-r332-catalog-data']});
 document.addEventListener('change',e=>{if(active()&&e.target?.closest('#comparWorkspaceV723'))schedule();});
 mq.addEventListener('change',schedule);resultMq.addEventListener('change',schedule);window.addEventListener('pageshow',schedule);window.addEventListener('resize',()=>{if(!mq.matches||active()||$('comparOverlay')?.classList.contains('open'))schedule();},{passive:true});
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
