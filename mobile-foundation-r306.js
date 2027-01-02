/* R315 — paleta exclusiva CAIXA Classic. R314 — explicit card surface/foreground pairing. R313 — semantic component refinements and reference presentation. R312 — coverage warning semantic role. R311 — first-paint theme and informational component roles. R310 — shared interactive and detail roles. R309 — semantic mobile design tokens and component role contracts. R305 — CAIXA Dark e CAIXA Classic; camada de cores exclusiva do mobile. R223 — temas personalizados. R198 — painel técnico com acionamento explícito; acesso também por cinco toques. Somente mobile. */
(function(){
'use strict';
const mq=window.matchMedia('(max-width:820px)');
const root=document.documentElement;
let nav,header,observer,sourceObserver,queued=false,aboutDialog=null,aboutRequest=null,aboutRotationListener=null;
let marketDates=null,marketDatesRoute='',originalDocNote=null;

/* R199: preferences stored locally; no data or financial calculation changes. */
const appearanceKey='radar-mobile-appearance-v1',catalogViewKey='catalogo-caixa-mobile-view-v1';
const palettes={radar:['Azul Gelo','#82b8dc'],sapphire:['Azul Safira','#739aff'],gold:['Dourado','#d5ae62'],petrol:['Turquesa','#48b8c5'],titanium:['Titânio','#b8c7d9'],violet:['Violeta','#b5a9ee'],copper:['Cobre','#d69a77'],royal:['Azul Royal','#8caaf8'],emerald:['Jade','#68cbb8'],caixaOrange:['Laranja CAIXA','#F39200'],caixaBlue:['Azul CAIXA (escuro)','#86C5F6'],classicBlue:['Azul CAIXA','#006BB6'],privateGold:['Dourado Private','#D4B36A']};
const backgrounds={original:['Marinho','#0a0e17'],sapphire:['Safira','#0a1224'],night:['Noturno','#0b0f1a'],graphite:['Grafite','#101216'],petrol:['Petróleo','#09191f'],black:['Preto','#08090c'],caixa:['Azul profundo','#0B1C30'],classic:['Branco suave','#F4F7FA'],private:['Grafite profundo','#131519']};
const surfaces={original:['Azulado','#131a28'],sapphire:['Safira','#142441'],navy:['Marinho','#1a2235'],graphite:['Grafite','#24252a'],petrol:['Petróleo','#142d36'],slate:['Ardósia','#303b4b'],caixa:['Azul CAIXA escuro','#112D49'],classic:['Branco','#FFFFFF'],private:['Grafite Private','#202327']};
const presets={original:{base:'original',surface:'original',accent:'radar'},modern:{base:'sapphire',surface:'sapphire',accent:'sapphire'},private:{base:'private',surface:'private',accent:'privateGold'},caixa:{base:'caixa',surface:'caixa',accent:'caixaBlue'},classic:{base:'classic',surface:'classic',accent:'classicBlue'}};
// R315: exact preset palette. Keep shared option dictionaries unchanged for custom themes.
const classicPaletteR315={blue:'#0038E6',deep:'#001F7A',soft:'#E8EEFF',orange:'#FF7A00',warning:'#A83D00',positive:'#086D4D',negative:'#B51B3F',base:'#F3F6FC',surface:'#FFFFFF',control:'#EDF1F8',text:'#0F172A',muted:'#4E5D78',divider:'#DCE3F2'};
const densities=['compact','balanced','wide'];
let appearance={...presets.original,density:'balanced'},appearanceDialog=null;
const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
try{const p=JSON.parse(localStorage.getItem(appearanceKey)||'null');if(p){for(const [key,options] of [['base',backgrounds],['surface',surfaces],['accent',palettes]])if(owns(options,p[key]))appearance[key]=p[key];if(densities.includes(p.density))appearance.density=p.density;if((p.base==='night'&&p.surface==='navy'&&p.accent==='gold')||(p.base==='graphite'&&p.surface==='graphite'&&p.accent==='gold'))Object.assign(appearance,presets.private);if(p.base==='caixa'&&p.surface==='caixa'&&p.accent==='caixaOrange')Object.assign(appearance,presets.caixa);if((appearance.base==='classic')!==(appearance.surface==='classic'))Object.assign(appearance,presets.classic);}}catch(e){}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function mix(a,b,t){const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function luminance(hex){return rgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
// Every foreground token is checked against the actual page, card, control and
// selected backgrounds. Presets describe brand colors, not component styling.
function readableColor(preferred, backgrounds, light, min=4.5){
 let color=preferred;
 const pole=light?'#000000':'#ffffff';
 for(let i=0;i<60&&backgrounds.some(bg=>contrast(color,bg)<min);i++)color=mix(color,pole,.16);
 return color;
}
function semanticTokens({base,surface,control,soft,accent,info,light,preset}){
 const backgrounds=[base,surface,control,soft];
 const tone=c=>readableColor(c,backgrounds,light);
 const classic=preset==='classic'?classicPaletteR315:null;
 const action=tone(accent);
 const text=tone(classic?classic.text:light?'#1F2F46':preset==='private'?'#E8EDF4':preset==='caixa'?'#F1F5F9':'#E5EDF8');
 const muted=tone(classic?classic.muted:light?'#52627A':preset==='private'?'#A3ADBC':preset==='caixa'?'#A9BFD2':'#AEBBD0');
 const positive=tone(classic?classic.positive:light?'#007B57':'#42D5A4'),negative=tone(classic?classic.negative:light?'#B52C45':'#F08096'),warning=tone(classic?classic.warning:light?'#895000':'#E5B95F');
 return {'--radar-text':text,'--radar-muted':muted,'--radar-positive':positive,'--radar-negative':negative,'--radar-warning':warning,
 '--radar-accent':action,'--radar-accent-ink':contrast(action,'#101216')>=contrast(action,'#FFFFFF')?'#101216':'#FFFFFF',
 '--radar-info':tone(info),'--radar-bg':base,'--radar-primary':classic?classic.blue:light||preset==='caixa'?'#006BB6':action,'--radar-primary-ink':light||preset==='caixa'?'#FFFFFF':contrast(action,'#101216')>=contrast(action,'#FFFFFF')?'#101216':'#FFFFFF',
 '--radar-brand-orange':tone(classic?classic.warning:light?'#AD5800':'#F39200'),
 '--radar-chart-dollar':readableColor(light?'#006BB6':'#78A9ED',[surface],light,3),
 '--radar-chart-gold':readableColor(light?'#895000':'#E9C36F',[surface],light,3),
 '--radar-chart-gold-usd':readableColor(light?'#A25B20':'#F1D89A',[surface],light,3)};
}
const themeVars=['--radar-custom-bg','--radar-custom-surface','--radar-custom-control','--radar-custom-border','--radar-accent','--radar-accent-ink','--radar-accent-soft','--radar-accent-border','--radar-surface','--radar-control','--radar-border','--radar-info','--radar-divider','--radar-row','--radar-row-pad','--radar-group-br','--radar-group-fx','--radar-group-us','--radar-text','--radar-muted','--radar-positive','--radar-negative','--radar-warning','--radar-primary','--radar-primary-ink','--radar-brand-orange','--radar-bg','--radar-chart-dollar','--radar-chart-gold','--radar-chart-gold-usd','--hub-action','--hub-info','--hub-warning','--hub-action-bg','--hub-action-border','--r307-ink','--r307-muted','--r307-code','--r307-action','--r307-action-ink','--mds-control-text','--mds-muted','--mds-bg','--mds-border','--mds-selected','--radar-classic-deep','--radar-classic-orange'];
function clearAppearanceVars(){themeVars.forEach(k=>root.style.removeProperty(k));delete root.dataset.radarCustomTheme;delete root.dataset.radarColorMode;delete root.dataset.radarPreset;}
function activePreset(){return Object.keys(presets).find(k=>['base','surface','accent'].every(x=>presets[k][x]===appearance[x]))||'custom';}
function applyAppearance(early=false){
 if(!mq.matches)return;
 clearAppearanceVars();
 root.dataset.radarAccent=appearance.accent;root.dataset.radarDensity=appearance.density;
 const preset=activePreset(),classic=preset==='classic'?classicPaletteR315:null,base=classic?classic.base:backgrounds[appearance.base][1],surface=classic?classic.surface:surfaces[appearance.surface][1],light=appearance.base==='classic'&&appearance.surface==='classic',control=classic?classic.control:light?'#EDF3F8':preset==='caixa'?'#102840':mix(base,surface,.64);
 let accent=classic?classic.blue:palettes[appearance.accent][1];
 for(let i=0;i<30&&Math.min(contrast(accent,base),contrast(accent,surface))<4.5;i++)accent=mix(accent,light?'#000000':'#ffffff',.18);
 const ink=contrast(accent,'#101216')>=contrast(accent,'#ffffff')?'#101216':'#ffffff';
 const soft=classic?classic.soft:light?mix(surface,accent,.09):preset==='caixa'?'#163D61':mix(surface,accent,.18),border=classic?classic.divider:light?'#C6D5E3':mix(surface,'#aebbd0',.27),divider=classic?classic.divider:light?'#DCE5EE':mix(surface,'#aebbd0',.16);
 const info=classic?classic.blue:light?'#00639E':preset==='caixa'?'#A7CAE8':mix(accent,'#e5edf8',.25),density={compact:['48px','5px'],balanced:['56px','7px'],wide:['68px','10px']}[appearance.density];
 const groupIcon=p=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="'+info+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>')+'")';
 const values={'--radar-accent':accent,'--radar-accent-ink':ink,'--radar-accent-soft':soft,'--radar-accent-border':mix(surface,accent,.72),'--radar-info':info,'--radar-divider':divider,'--radar-row':density[0],'--radar-row-pad':density[1],
 '--radar-custom-bg':base,'--radar-custom-surface':surface,'--radar-custom-control':control,'--radar-custom-border':border,'--radar-surface':surface,'--radar-control':control,'--radar-border':border,
 '--radar-group-br':groupIcon('<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m12 7.5 6 4.5-6 4.5-6-4.5Z"/><circle cx="12" cy="12" r="1.8"/>'),
 '--radar-group-fx':groupIcon('<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>'),
 '--radar-group-us':groupIcon('<path d="M3 3v18h18M6 16l5-6 4 3 6-7m-5 0h5v5"/>')};
 if(classic)Object.assign(values,{'--radar-classic-deep':classic.deep,'--radar-classic-orange':classic.orange});
 Object.assign(values,semanticTokens({base,surface,control,soft,accent,info,light,preset}));
 Object.assign(values,{'--hub-action':values['--radar-accent'],'--hub-info':values['--radar-info'],'--hub-warning':values['--radar-warning'],'--hub-action-bg':soft,'--hub-action-border':values['--radar-accent-border'],
 '--r307-ink':values['--radar-text'],'--r307-muted':values['--radar-muted'],'--r307-code':values['--radar-info'],'--r307-action':values['--radar-accent'],'--r307-action-ink':values['--radar-accent-ink'],'--mds-control-text':values['--radar-text'],'--mds-muted':values['--radar-muted'],'--mds-bg':control,'--mds-border':border,'--mds-selected':values['--radar-accent']});
 root.dataset.radarPreset=preset;
 if(light)root.dataset.radarColorMode='light';
 root.dataset.radarCustomTheme='true';
 for(const [k,v] of Object.entries(values))root.style.setProperty(k,v,'important');
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',classic?classic.blue:base);
 if(!early){if(light)scheduleClassicColors();syncClassicDiFrames();syncClassicSigns();refreshSemanticChart();}
}

// R306 — theme the same-origin DI widgets, without modifying their source or other themes.
const classicDiFrames=new WeakSet();
const classicDiCss="@layer radarClassicDiR306{\nhtml,body,.widget,.chart,.chart svg{background:#FFFFFF!important;color:#1F2F46!important;color-scheme:light!important}\n.widget .insight,.widget[data-di934-history] .insight,.move{background:#F4F7FA!important;border-color:#C6D5E3!important;color:#1F2F46!important}\n:is(.di110-reading>strong,.di110-metrics b,.di934-comparison>strong,.di934-shape>strong,.di934-shapegrid b,.di934-tabletitle,.di944-distribution b,.di944-largest b,.insightText strong){color:#1F2F46!important}\n:is(.di110-reading>small,.di110-metrics span,.di110-unavailable,.di110-note,.di934-comparison>small,.di934-shape small,.di944-distribution span,.di944-largest span,.di944-method,.di944-method summary,.legend,.legend span,.controls span,.insightText span,.di944-threshold){color:#52627A!important}\n:is(.di934-comparison+.di934-comparison,.di934-shape,.di944-threshold,#di109Table th,#di109Table td){border-color:#DCE5EE!important}\n#di109Table{color:#1F2F46!important;background:#FFFFFF!important}\n#di109Table th,#di109Table td:nth-child(2){color:#52627A!important}\n#di109Table td:nth-child(3){color:#1F2F46!important}\n:is(#di109Table td.open,.di110-reading.open b,.di934-comparison.open .di110-metrics b,.di944-distribution .open b,.di944-largest b.open){color:#9B4E0C!important}\n:is(#di109Table td.close,.di110-reading.close b,.di934-comparison.close .di110-metrics b,.di944-distribution .close b,.di944-largest b.close){color:#007881!important}\n:is(#di109Table td.flat,.di944-distribution .flat b,.di944-largest b.flat){color:#52627A!important}\n.legend strong{color:#1F2F46!important;opacity:1!important}\n.chart :is(.axisText,.tenorText){fill:#52627A!important}\n.chart :is(.grid,.gridLine,.gridline){stroke:#DCE5EE!important}\n.chart :is(.axis,.axisLine){stroke:#8294AA!important}\n.buttons button[data-period]{color:#1F2F46!important}\n.buttons button[data-period]::before{background:#EDF3F8!important;border-color:#C6D5E3!important}\n.buttons button[data-period]:is(.active,[aria-pressed=true]):not(:disabled){color:#006BB6!important}\n.buttons button[data-period]:is(.active,[aria-pressed=true]):not(:disabled)::before{background:#E4F0F8!important;border-color:#006BB6!important}\n.di944-spread{color:#006BB6!important}\n}";
// Update the same style node when switching Classic <-> custom-light without reloading.
const classicDiCssR315=classicDiCss.replace(/#[0-9a-f]{6}/gi,color=>({
 '#1F2F46':classicPaletteR315.text,'#52627A':classicPaletteR315.muted,'#F4F7FA':classicPaletteR315.base,
 '#C6D5E3':classicPaletteR315.divider,'#DCE5EE':classicPaletteR315.divider,'#EDF3F8':classicPaletteR315.control,
 '#006BB6':classicPaletteR315.blue,'#E4F0F8':classicPaletteR315.blue,'#9B4E0C':classicPaletteR315.warning,
 '#007881':classicPaletteR315.positive
}[color]||color)).replace(']):not(:disabled){color:#0038E6!important}',']):not(:disabled){color:#FFFFFF!important}');
function syncClassicDiFrames(){
 const active=mq.matches&&root.dataset.radarColorMode==='light';
 for(const id of ['diCurrentFrameV719','diHistoryFrameV719']){
  const frame=document.getElementById(id);if(!frame)continue;
  if(!classicDiFrames.has(frame)){classicDiFrames.add(frame);frame.addEventListener('load',syncClassicDiFrames);}
  try{
   const doc=frame.contentDocument;if(!doc?.head||!doc.getElementById('widget'))continue;
   const existing=doc.getElementById('radarClassicDiR306');
   if(!active){existing?.remove();continue;}
   const css=root.dataset.radarPreset==='classic'?classicDiCssR315:classicDiCss;
   if(existing){if(existing.textContent!==css)existing.textContent=css;}
   else{const style=doc.createElement('style');style.id='radarClassicDiR306';style.textContent=css;doc.head.prepend(style);}
  }catch(_){/* Cross-origin or not yet loaded: preserve widget functionality. */}
 }
}
// Add sign attributes only for displayed financial return values, without altering the data.
let classicSignsFrame=0,classicSignsObserver=null;
const classicSignSelector='#monthlyIndicatorsSummaryV445>article>strong,.r260-leader-return,.monthly-indicators-table-v445 td strong,.monthly-indicators-table-v445 td[data-sign],#mc106Rows .mc106-result-row>strong';
function updateClassicSigns(){
 classicSignsFrame=0;if(!mq.matches||root.dataset.radarColorMode!=='light')return;
 for(const node of document.querySelectorAll(classicSignSelector)){
  const t=node.textContent.trim();
  const sign=t.startsWith('+')?'pos':/^[-−–]\s*\d/.test(t)?'neg':'neutral';
  if(node.dataset.r306Sign!==sign)node.dataset.r306Sign=sign;
 }
}
function queueClassicSigns(){if(!classicSignsFrame)classicSignsFrame=requestAnimationFrame(updateClassicSigns);}
function syncClassicSigns(){
 if(!mq.matches||root.dataset.radarColorMode!=='light'){classicSignsObserver?.disconnect();classicSignsObserver=null;return;}
 if(!classicSignsObserver){classicSignsObserver=new MutationObserver(queueClassicSigns);for(const id of ['monthlyIndicatorsV445','radarQuickCompareR229','mc106Results','comparWorkspaceV723']){const n=document.getElementById(id);if(n)classicSignsObserver.observe(n,{childList:true,subtree:true,characterData:true});}}
 queueClassicSigns();
}

/* R305: translate legacy literal UI colors only in Classic. Scoped clones preserve the source cascade;
   no mutation of original rules, financial values, charts' series colors or desktop styles. */
const classicMapped=new WeakSet();let classicJob=0;
function readClassicColor(value){
 const v=String(value).trim().toLowerCase();let a=1,r,g,b;
 if(v==='white')return {hex:'#ffffff',a:1,r:255,g:255,b:255};
 if(v==='black')return {hex:'#000000',a:1,r:0,g:0,b:0};
 let m=v.match(/^#([0-9a-f]{3,8})$/i);
 if(m){let h=m[1];if(h.length===3||h.length===4)h=[...h].map(c=>c+c).join('');if(h.length!==6&&h.length!==8)return null;r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);if(h.length===8)a=parseInt(h.slice(6,8),16)/255;}
 else {m=v.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/);if(!m)return null;[r,g,b]=m.slice(1,4).map(Number);if(m[4])a=Number(m[4]);}
 if([r,g,b].some(n=>n<0||n>255))return null;
 return {r,g,b,a,hex:'#'+[r,g,b].map(n=>Math.round(n).toString(16).padStart(2,'0')).join('')};
}
function classicColor(value,role){
 const c=readClassicColor(value);if(!c||c.a===0)return null;
 const {r,g,b,a,hex}=c,l=luminance(hex),sat=Math.max(r,g,b)-Math.min(r,g,b);
 let target=null;
 if(role==='border'){if(a<.45){target='#52627A';}else if(l<.38||l>.73)target='#C6D5E3';}
 else if(role==='bg'){
  if(l<.19){
   if(sat>22&&g>r*1.16&&g>b*1.07)target='#E6F5EF';
   else if(sat>25&&r>g*1.3&&r>b*1.1)target='#FCECF0';
   else if(sat>25&&r>g&&g>b*1.25)target='#FFF2DF';
   else target=l<.008?'#F4F7FA':l<.045?'#FFFFFF':'#EDF3F8';
  }else if(a<.4&&l>.65&&sat<50)target='#52627A';
 }
 else {
  if(l>.20){
   if(sat<55)target=l>.65?'#1F2F46':'#52627A';
   else if(g>r*1.13&&g>b*.90)target='#007B57';
   else if(r>g*1.14&&b>g*.70)target='#B52C45';
   else if(r>g*1.10&&g>b*1.1)target='#895000';
   else if(b>r*1.15)target='#00639E';
   else {target=hex;for(let i=0;i<20&&contrast(target,'#F4F7FA')<4.5;i++)target=mix(target,'#000000',.12);}
  }
 }
 if(!target||target.toLowerCase()===hex.toLowerCase())return null;
 if(role==='text'){const map={'#1F2F46':'--radar-text','#52627A':'--radar-muted','#007B57':'--radar-positive','#B52C45':'--radar-negative','#895000':'--radar-warning','#00639E':'--radar-info'};return map[target]?'var('+map[target]+')':target;}
 return a<.999?'rgba('+rgb(target).join(',')+','+Math.max(0,Math.min(1,a)).toFixed(3)+')':target;
}
function classicSelectors(selector){
 let list=[],depth=0,quote='',start=0;
 for(let i=0;i<selector.length;i++){const ch=selector[i];if(ch==='\\'){i++;continue;}if(quote){if(ch===quote)quote='';continue;}if(ch==='"'||ch==="'"){quote=ch;continue;}if(ch==='('||ch==='[')depth++;if(ch===')'||ch===']')depth--;if(ch===','&&depth===0){list.push(selector.slice(start,i));start=i+1;}}
 list.push(selector.slice(start));
 return list.map(s=>s.trim()).filter(s=>s&&!s.includes('::backdrop')&&!s.includes('data-radar-color-mode')&&!s.includes('radarOffline')).map(s=>/^html(?=[.#:[\s>+~]|$)/i.test(s)?s.replace(/^html/i,'html:where([data-radar-color-mode="light"])'):s.startsWith(':root')?s.replace(/^:root/,':root:where([data-radar-color-mode="light"])'):':where(html[data-radar-color-mode="light"]) '+s).join(',');
}
function classicDeclarations(rule){
 const st=rule.style,out=[];
 function add(prop,role){const value=st.getPropertyValue(prop);const next=classicColor(value,role);if(next)out.push(prop+':'+next+(st.getPropertyPriority(prop)?'!important':'')+';');}
 add('color','text');add('background-color','bg');
 for(const p of ['border-top-color','border-right-color','border-bottom-color','border-left-color','outline-color','text-decoration-color'])add(p,'border');
 if(/(?:\btext\b|axis|tick|label)/i.test(rule.selectorText)&&!/(series|legend.*marker|bar-fill|line-series)/i.test(rule.selectorText))add('fill','text');
 for(let i=0;i<st.length;i++){const p=st.item(i);if(!p.startsWith('--')||/series|chart|gradient|plot|shadow|rgb|graph|risk|medal|radar-/.test(p))continue;
 const role=/(?:border|divider|line|outline)/.test(p)?'border':/(?:bg|surface|panel|card|control|paper|canvas|background)/.test(p)?'bg':/(?:text|muted|secondary|label|ink|fg|positive|negative|warning|accent)/.test(p)?'text':null;
 if(role)add(p,role);
 }
 const img=st.getPropertyValue('background-image');
 if(/gradient\(/i.test(img)&&!/\burl\(/i.test(img)){const next=img.replace(/#[0-9a-f]{3,8}\b|rgba?\([^()]+\)/gi,v=>classicColor(v,'bg')||v);if(next!==img)out.push('background-image:'+next+(st.getPropertyPriority('background-image')?'!important':'')+';');}
 return out.join('');
}
// R357: legacy color conversion remains a compatibility fallback, not a route render.
function* classicRuleSteps(rules,out){
 for(const r of rules){
  if(r.selectorText&&r.style){const sels=classicSelectors(r.selectorText);if(sels){const decl=classicDeclarations(r);if(decl)out.push(sels+'{'+decl+'}');}}
  else if(r.cssRules){
   const kind=r.constructor?.name;
   const header=kind==='CSSMediaRule'?'@media '+r.conditionText:kind==='CSSSupportsRule'?'@supports '+r.conditionText:kind==='CSSLayerBlockRule'?'@layer '+r.name:kind==='CSSContainerRule'?'@container '+r.conditionText:'';
   if(header){const inner=[];yield* classicRuleSteps(r.cssRules,inner);if(inner.length)out.push(header+'{'+inner.join('')+'}');}
  }
  yield;
 }
}
let classicQueue=[],classicWork=null,classicScanDirty=true;
function scheduleClassicColors(){
 if(classicJob||root.dataset.radarColorMode!=='light'||!mq.matches)return;
 if(!classicScanDirty&&!classicWork&&!classicQueue.length)return;
 const run=deadline=>{
  classicJob=0;if(root.dataset.radarColorMode!=='light'||!mq.matches)return;
  if(classicScanDirty){
   classicScanDirty=false;
   const queued=new Set(classicQueue);
   for(const sheet of document.styleSheets){
    const node=sheet.ownerNode;
    if(!node?.isConnected||node.hasAttribute('data-r305-classic-clone')||['radar-caixa-r305','radar-market-first-paint-r359','radar-mobile-design-r309','radar-mobile-classic-r315','radar-mobile-geometry-r320'].includes(node.id)||classicMapped.has(sheet)||queued.has(sheet)||classicWork?.sheet===sheet)continue;
    classicQueue.push(sheet);
   }
  }
  const start=performance.now();let steps=0,completed=0;
  // Always allow one step, including on an idle timeout, but bound main-thread work.
  while(steps++<180&&completed<3&&performance.now()-start<7&&(steps===1||!deadline||deadline.didTimeout||deadline.timeRemaining()>2)){
   if(!classicWork){
    const sheet=classicQueue.shift();if(!sheet)break;
    try{const rules=sheet.cssRules;if(!sheet.ownerNode?.isConnected||!rules?.length)continue;const out=[];classicWork={sheet,out,iter:classicRuleSteps(rules,out)};}catch(_){classicMapped.add(sheet);continue;}
   }
   const work=classicWork;
   try{
    if(work.iter.next().done){
     classicMapped.add(work.sheet);
     if(work.out.length&&work.sheet.ownerNode?.isConnected){const clone=document.createElement('style');clone.setAttribute('data-r305-classic-clone','');clone.media='(max-width:820px)';clone.textContent=work.out.join('');work.sheet.ownerNode.after(clone);}
     classicWork=null;completed++;
    }
   }catch(_){classicMapped.add(work.sheet);classicWork=null;}
  }
  scheduleClassicColors();
 };
 classicJob=typeof requestIdleCallback==='function'?requestIdleCallback(run,{timeout:120}):setTimeout(()=>run(null),32);
}
function markClassicSheets(){classicScanDirty=true;scheduleClassicColors();}
window.addEventListener('load',markClassicSheets,{once:true});
mq.addEventListener('change',markClassicSheets);
document.addEventListener('load',e=>{if(e.target?.tagName==='LINK'&&e.target.rel==='stylesheet')markClassicSheets();},true);
if(document.head)new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(['STYLE','LINK'].includes(n.tagName))&&!n.hasAttribute('data-r305-classic-clone'))))markClassicSheets();}).observe(document.head,{childList:true});

function saveAppearance(){try{localStorage.setItem(appearanceKey,JSON.stringify(appearance));}catch(e){}applyAppearance();}
function catalogPreference(){try{return localStorage.getItem(catalogViewKey)==='lista'?'lista':'cards';}catch(e){return 'cards';}}
function setCatalogPreference(v){
 if(!['lista','cards'].includes(v))return;
 try{localStorage.setItem(catalogViewKey,v);}catch(e){}
 const b=document.querySelector('#mc120View button[data-mode="'+v+'"]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
}
function openAppearance(){
 if(!mq.matches||appearanceDialog?.open)return;
 // Native close events may be queued: remove the previous closed sheet before reopening.
 if(appearanceDialog){appearanceDialog.remove();appearanceDialog=null;}
 const d=document.createElement('dialog');d.id='radarAppearanceR199';d.setAttribute('aria-labelledby','radarAppearanceTitle');d.setAttribute('aria-modal','true');
 const opts=o=>Object.entries(o).map(([k,v])=>'<option value="'+k+'">'+v[0]+'</option>').join('');
 const labels={original:'Original · Azul Gelo',modern:'Modern · Azul Safira',private:'Private · Grafite e dourado',caixa:'CAIXA Dark · Azul institucional',classic:'CAIXA Classic · Azul, branco e laranja'};
 const cards=Object.entries(presets).map(([k,v])=>{const colors=k==='classic'?[classicPaletteR315.base,classicPaletteR315.surface,classicPaletteR315.blue,classicPaletteR315.orange,classicPaletteR315.deep]:k==='caixa'?[backgrounds[v.base][1],surfaces[v.surface][1],'#006BB6','#F39200','#FFFFFF']:[backgrounds[v.base][1],surfaces[v.surface][1],palettes[v.accent][1]];const [name,desc]=labels[k].split(' · ');return '<button type="button" data-theme-preset="'+k+'" aria-pressed="false"><span class="radar-theme-label"><b>'+name+'</b><small>'+desc+'</small></span><span class="radar-theme-swatches" aria-hidden="true">'+colors.map(color=>'<i style="background:'+color+'"></i>').join('')+'</span></button>';}).join('');
 d.innerHTML='<header><div class="radar-appearance-heading"><h2 id="radarAppearanceTitle">Aparência</h2><small>Preferências salvas neste aparelho.</small></div><button type="button" data-close autofocus aria-label="Fechar preferências">×</button></header><div class="radar-appearance-body"><section class="radar-appearance-themes"><h3>Temas</h3><div class="radar-theme-presets" role="group" aria-label="Temas disponíveis">'+cards+'</div></section><details class="radar-theme-custom"><summary>Personalizar cores</summary><label>Fundo principal<select data-pref="base">'+opts(backgrounds)+'</select></label><label>Superfícies e cartões<select data-pref="surface">'+opts(surfaces)+'</select></label><label>Cor de destaque<select data-pref="accent">'+opts(palettes)+'</select></label></details><section class="radar-pref-section"><h3>Preferências de visualização</h3><span id="radarDensityLabel">Densidade</span><div class="radar-pref-segment" role="group" aria-labelledby="radarDensityLabel"><button type="button" data-density="compact"><span class="radar-pref-face">Compacta</span></button><button type="button" data-density="balanced"><span class="radar-pref-face">Equilibrada</span></button><button type="button" data-density="wide"><span class="radar-pref-face">Ampla</span></button></div><span id="radarCatalogLabel">Visualização do catálogo</span><div class="radar-pref-segment" role="group" aria-labelledby="radarCatalogLabel"><button type="button" data-catalog="lista"><span class="radar-pref-face">Lista</span></button><button type="button" data-catalog="cards"><span class="radar-pref-face">Cartões</span></button></div></section><details class="radar-preview-details"><summary>Prévia do tema</summary><div class="radar-appearance-preview"><small><span data-theme-name></span> · Dados ilustrativos</small><div class="radar-preview-card"><small>Rentabilidade mensal</small><div class="radar-preview-numbers"><strong>+1,25%</strong><span class="radar-preview-negative">−0,30%</span></div><div class="radar-preview-cdi"><span>% do CDI</span><b>95,00%</b></div></div><span class="radar-preview-action">Comparar fundos</span><small>Rentabilidade, risco, alertas e logotipo mantêm suas cores próprias.</small></div></details></div><footer class="radar-appearance-footer"><button type="button" data-reset>Restaurar padrão</button><button type="button" data-done><span class="radar-pref-face">Concluir</span></button></footer>';
 document.body.append(d);appearanceDialog=d;
 const q=k=>d.querySelector('[data-pref="'+k+'"]');
 function syncPrefs(){
  for(const k of ['base','surface','accent'])q(k).value=appearance[k];
  d.querySelectorAll('[data-density]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.density===appearance.density)));
  d.querySelectorAll('[data-catalog]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.catalog===catalogPreference())));
  const active=activePreset();d.querySelectorAll('[data-theme-preset]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.themePreset===active)));
  d.querySelector('[data-theme-name]').textContent=labels[active]?.split(' · ')[0]||'Personalizado';
 }
 syncPrefs();
 for(const k of ['base','surface','accent'])q(k).addEventListener('change',()=>{appearance[k]=q(k).value;if(k==='base'||k==='surface'){const other=k==='base'?'surface':'base';if(appearance[k]==='classic')appearance[other]='classic';else if(appearance[other]==='classic')appearance[other]='original';}saveAppearance();syncPrefs();});
 d.querySelectorAll('[data-density]').forEach(b=>b.addEventListener('click',()=>{appearance.density=b.dataset.density;saveAppearance();syncPrefs();}));
 d.querySelectorAll('[data-theme-preset]').forEach(btn=>btn.addEventListener('click',()=>{Object.assign(appearance,presets[btn.dataset.themePreset]);saveAppearance();syncPrefs();}));
 d.querySelectorAll('[data-catalog]').forEach(b=>b.addEventListener('click',()=>{setCatalogPreference(b.dataset.catalog);syncPrefs();}));
 d.querySelector('[data-reset]').addEventListener('click',()=>{Object.assign(appearance,presets.original,{density:'balanced'});setCatalogPreference('cards');saveAppearance();syncPrefs();});
 d.querySelectorAll('[data-close],[data-done]').forEach(b=>b.addEventListener('click',()=>d.close()));
 d.addEventListener('close',()=>{d.remove();if(appearanceDialog===d){appearanceDialog=null;window.__mobileHistoryV932875?.close('appearance');}});
 d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
 if(typeof d.showModal==='function'){d.showModal();window.__mobileHistoryV932875?.open('appearance',()=>{if(d.open)d.close();},openAppearance);}else{d.remove();appearanceDialog=null;}
}

const icon=p=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
const items=[
 ['inicio','inicio','Início','<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>'],
 ['catalogo','catalogo','Catálogo','<path d="M3 6h7l2 2h9v12H3z"/>'],
 ['comparador','comparador','Comparar','<path d="M12 3v17M5 21h14M4 6h16M6 6l-4 8h8zM18 6l-4 8h8z"/>'],
 ['rankings','rankings','Rankings','<path d="M8 3h8v7a4 4 0 0 1-8 0zM8 5H4v3a4 4 0 0 0 4 4M16 5h4v3a4 4 0 0 1-4 4M12 14v5M7 21h10"/>'],
 ['mercado','indicadores','Mercado','<path d="M3 3v18h18M6 15l5-5 4 3 6-7"/>']
];
// V932.8.61: textos compactos apenas no celular; restauração integral ao sair do breakpoint.
const homeOriginal=new Map();
const homeCopy={
 catalogo:['Explorar fundos','Rentabilidade, risco e liquidez'],
 comparador:['Comparar fundos','Compare de 2 a 6 fundos'],
 rankings:['Rankings','Destaques de rentabilidade'],
 mercado:['Indicadores','Juros, inflação e mercado']
};
function compactHome(){
 if(!mq.matches)return;
 document.querySelectorAll('#v875-home .v875-workcard[data-v875-go]').forEach(card=>{
  const copy=homeCopy[card.dataset.v875Go];if(!copy)return;
  [card.querySelector('strong'),card.querySelector('.v93283-card-desc')].forEach((el,i)=>{
   if(!el)return;
   if(!homeOriginal.has(el))homeOriginal.set(el,el.textContent);
   if(el.textContent!==copy[i])el.textContent=copy[i];
  });
 });
}
function restoreHome(){
 for(const [el,value] of homeOriginal)el.textContent=value;
 homeOriginal.clear();
}
function sync(){
 queued=false;if(!mq.matches||!nav||!header)return;
 compactHome();
 const active=root.dataset.v875View||'inicio';
 const status=header.querySelector('.mf860-status');
 if(status){
  // R256 — cabeçalho uniforme; a referência financeira fica junto ao conteúdo.
  status.hidden=true;
  if(status.style.getPropertyValue('display')!=='none'||status.style.getPropertyPriority('display')!=='important')status.style.setProperty('display','none','important');
 }
 if(marketDates){
  const route=active==='mercado'?'mercado/'+(root.dataset.v875Market||'indicadores'):active;
  if(route!==marketDatesRoute){marketDates.open=false;marketDatesRoute=route;}
  marketDates.hidden=active!=='mercado';
  const label=root.dataset.v875Market==='focus'?'Datas e fontes':'Fontes e metodologia';
  const summary=marketDates.querySelector('summary');if(summary.textContent!==label)summary.textContent=label;
 }
 nav.querySelectorAll('[data-v875-go]').forEach(a=>{
   if(a.dataset.v875Go===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 const source=document.getElementById('v93283HomeDate')||document.getElementById('cvmBaseDateV929');
 const date=source?.textContent.trim()||'—';
 const out=header.querySelector('[data-mf860-date]');
 if(out.textContent!==date)out.textContent=date;
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
// R366: fixed navigation follows the visible viewport, not a temporarily larger layout
// viewport in Android/standalone mode. Do not move the nav into a keyboard or pinch zoom.
function viewportGapR366(layoutHeight,viewport,typing){
 if(typing||!viewport||!Number.isFinite(viewport.height)||viewport.height<=0||Math.abs((viewport.scale||1)-1)>.02)return 0;
 return Math.max(0,Math.ceil(layoutHeight-viewport.height-(viewport.offsetTop||0)));
}
// R367: Android can expose a zero viewport gap and a zero CSS inset while
// its system navigation bar still overlaps the bottom. Reserve 20 CSS px in
// that case; subtract a viewport gap already applied and let CSS max() use
// a larger reported safe area. Keep this in the nav padding, not a blank strip.
function androidSystemBottomR367(platform,userAgent,gap,typing){
 if(typing||!(/android/i.test(String(platform||''))||/android/i.test(String(userAgent||''))))return 0;
 return Math.max(0,20-Math.max(0,Number(gap)||0));
}
function keyboard(){
 if(!mq.matches||!nav)return;
 const focus=document.activeElement;
 const typing=!!focus?.matches('input:not([type=button]):not([type=checkbox]):not([type=radio]),textarea,[contenteditable=true]');
 const reduced=window.visualViewport&&window.innerHeight-window.visualViewport.height>140;
 const keyboardOpen=!!(typing&&reduced);
 root.toggleAttribute('data-mf860-keyboard',keyboardOpen);
 const height=Math.max(root.clientHeight||0,window.innerHeight||0);
 const gap=viewportGapR366(height,window.visualViewport,keyboardOpen);
 const fallback=androidSystemBottomR367(navigator.userAgentData?.platform,navigator.userAgent,gap,keyboardOpen);
 for(const [key,value] of [['--mf860-viewport-gap',gap],['--mf860-system-bottom',fallback]])if(root.style.getPropertyValue(key)!==value+'px')root.style.setProperty(key,value+'px');
}
function disable(){
 if(originalDocNote!==null){const note=document.getElementById('mc871DocNote');if(note)note.textContent=originalDocNote;originalDocNote=null;}
 if(appearanceDialog){appearanceDialog.close();appearanceDialog.remove();appearanceDialog=null;}
 clearAppearanceVars();document.querySelector('meta[name=theme-color]')?.setAttribute('content','#0a0e17');delete root.dataset.radarAccent;delete root.dataset.radarDensity;syncClassicDiFrames();syncClassicSigns();
 aboutRequest?.abort();aboutRequest=null;
 if(aboutRotationListener){window.removeEventListener('radar:rotation-r386',aboutRotationListener);aboutRotationListener=null;}
 if(aboutDialog){aboutDialog.close();aboutDialog.remove();aboutDialog=null;}
 restoreHome();
 observer?.disconnect();sourceObserver?.disconnect();observer=sourceObserver=null;
 marketDates?.remove();marketDates=null;marketDatesRoute='';
 nav?.remove();header?.remove();nav=header=null;
 root.removeAttribute('data-mobile-foundation-v932860');root.removeAttribute('data-mf860-keyboard');root.style.removeProperty('--mf860-viewport-gap');root.style.removeProperty('--mf860-system-bottom');
}
function enable(){
 if(!mq.matches){disable();return;}
 if(nav){sync();keyboard();return;}
 const stage=document.getElementById('v877-stage');
 if(!stage||!document.body)return;
 // R251 — comunicação documental simples no mobile; auditoria permanece interna.
 const docNote=document.getElementById('mc871DocNote');if(docNote){originalDocNote=docNote.textContent;docNote.textContent='Os documentos dos fundos são provenientes de fontes oficiais e estão sujeitos à disponibilidade na instituição de origem.';}
 nav=document.createElement('nav');nav.id='mf860Nav';nav.setAttribute('aria-label','Navegação principal no celular');
 nav.innerHTML=items.map(([page,hash,label,paths])=>'<a href="#'+hash+'" data-v875-go="'+page+'">'+icon(paths)+'<span>'+label+'</span></a>').join('');
 header=document.createElement('div');header.id='mf860Header';
 header.classList.add('mf138-header','mf139-header');
 header.innerHTML='<div class="mf860-brand"><span class="mf860-logo" aria-hidden="true"><img src="./pwa/hub-e-r213.svg" width="32" height="32" alt=""></span><span class="mf138-brand-copy"><span class="mf860-title">Radar <span class="hub-e-word">Fundos</span></span><span class="mf134-independent">Inteligência financeira independente</span></span></div><a class="mf138-info" href="#sobre-app" aria-label="Sobre o aplicativo" title="Sobre o aplicativo" aria-haspopup="dialog">'+icon('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>')+'</a><div class="mf860-status"><div class="mf138-data"><i class="mf860-dot" aria-hidden="true"></i><span class="mf860-ref">CVM · <strong data-mf860-date>—</strong></span><span class="mf138-separator" aria-hidden="true">·</span><span class="mf860-state" title="Cotas em conferência">Em conferência</span></div><div class="mf139-ranking"><i class="mf860-dot" aria-hidden="true"></i><span>CVM · Em conferência</span></div></div>';
 header.querySelector('.mf138-info').addEventListener('click',e=>{e.preventDefault();openAboutR182();});
 const settings=document.createElement('button');settings.type='button';settings.className='radar-settings-r199';settings.setAttribute('aria-label','Preferências de aparência');settings.setAttribute('aria-haspopup','dialog');settings.innerHTML=icon('<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.2-3.6 1.5 1.5 0 0 1 1-2.7H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z"/><path d="M7.5 10h.01M11 7h.01M15.5 8h.01M7.5 15h.01" stroke-width="2.6"/>');settings.addEventListener('click',openAppearance);header.insertBefore(settings,header.querySelector('.mf138-info'));
 stage.prepend(header);document.body.appendChild(nav);
 // R243: nota metodológica no fim do conteúdo de Mercado, nunca no cabeçalho.
 marketDates=document.createElement('details');marketDates.id='radarMarketDatesR243';marketDates.hidden=true;
 marketDates.innerHTML='<summary>Fontes e metodologia</summary><p>Cada indicador possui sua própria data de referência. Consulte a data e a fonte no respectivo painel, quando disponíveis. A atualização do aplicativo não altera essas referências.</p>';
 stage.appendChild(marketDates);
 root.setAttribute('data-mobile-foundation-v932860','');applyAppearance();
 observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['data-v875-view','data-v875-market']});
 sourceObserver=new MutationObserver(schedule);
 ['v93283HomeDate','cvmBaseDateV929'].forEach(id=>{const n=document.getElementById(id);if(n)sourceObserver.observe(n,{childList:true,subtree:true,characterData:true});});
 sync();keyboard();
}


// R182 — Central de informações mobile. A revisão é diagnóstica, não a versão pública.
function readReleaseR182(doc){
 const m=doc.querySelector('meta[name="radar-app-release"]');
 if(!m)return null;
 const version=m.getAttribute('content'),revision=m.getAttribute('data-revision'),date=m.getAttribute('data-date');
 if(!/^\d+\.\d+\.\d+$/.test(version||'')||!/^R\d+$/.test(revision||'')||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return null;
 return {version,revision,date};
}
function openAboutR182(){
 if(!mq.matches)return;
 if(aboutDialog?.open)return;
 if(!aboutDialog){
  const d=document.createElement('dialog');d.id='radarAboutR182';d.setAttribute('aria-labelledby','radarAboutTitleR182');d.setAttribute('aria-modal','true');
  d.innerHTML='<div class="ra182-head"><h2 id="radarAboutTitleR182">Sobre o aplicativo</h2><button type="button" class="ra182-close" aria-label="Fechar informações">×</button></div><div class="ra182-brand"><img src="./pwa/hub-e-r213.svg" alt="" width="48" height="48"><div><strong>Radar <span class="hub-e-word">Fundos</span></strong><small>Inteligência financeira independente</small></div></div><div class="ra182-release"><div><span>Versão</span><button type="button" class="ra182-version" aria-controls="radarTechnicalValuesR198">—</button></div><div><span>Publicação</span><strong class="ra182-date">—</strong></div></div><section class="ra182-check" aria-label="Atualizações do aplicativo"><p class="ra182-state" role="status" aria-live="polite">Verifique se há uma versão mais recente.</p><button type="button" class="ra182-check-btn">Verificar atualizações</button><button type="button" class="ra182-update" hidden>Atualizar aplicativo</button></section><a class="ra182-sources" href="#sobre-fontes">Fontes e metodologia <span aria-hidden="true">›</span></a><section class="ra196-technical" id="radarTechnicalR198"><button type="button" class="ra198-technical-toggle" aria-expanded="false" aria-controls="radarTechnicalValuesR198">Informações técnicas</button><div class="ra196-tech-values" id="radarTechnicalValuesR198" hidden><div class="ra182-tech"><span>Revisão instalada</span><strong>—</strong></div><div class="ra182-tech-server"><span>Revisão publicada</span><strong>—</strong></div></div></section><p class="ra182-disclaimer">Ferramenta independente de caráter informativo, sem vínculo institucional com a CAIXA ou a CAIXA Asset. Não constitui recomendação, oferta ou garantia de rentabilidade.</p><p class="ra196-credit">Idealização e desenvolvimento · Elton Cardoso</p>';
  document.body.append(d);aboutDialog=d;
  const q=selector=>d.querySelector(selector);
  const loaded=readReleaseR182(document);
  const diag=document.createElement('div');diag.className='ra182-tech';diag.innerHTML='<span>Último gesto</span><strong id="radarSwipeDiagnosticR220" style="text-align:right;max-width:60%;overflow-wrap:anywhere"></strong>';q('.ra196-tech-values').append(diag);diag.querySelector('strong').textContent=swipeStatus;
  q('.ra182-version').textContent=loaded?.version||'Não identificada';
  q('.ra182-date').textContent=loaded?loaded.date.split('-').reverse().join('/'):'—';
  q('.ra182-tech strong').textContent=loaded?.revision||'—';
  let taps=0,lastTap=0;
  const technical=q('.ra198-technical-toggle'),techValues=q('.ra196-tech-values');
  function refreshRotationR386(){
   if(window.__radarRotationR384){
    const m=window.__radarRotationR384.snapshot();const ms=n=>Number.isFinite(n)?n+' ms':'—';const num=n=>Number.isFinite(n)?String(n):'—';const estimate=x=>x?.pending?'Em medição…':x?.timedOut?'≥ '+ms(x.totalMs)+' (limite)':x?.interrupted?'Interrompida · '+ms(x.totalMs):ms(x?.totalMs);const worst=window.__radarRotationR384.worst();
    const direction=m?m.from.orientation+' → '+m.to.orientation:'Nenhuma rotação';
    const scope=m?m.route+' · '+m.from.w+'×'+m.from.h+' → '+m.to.w+'×'+m.to.h:'—';
    const entries=[['direction','Última rotação',direction],['scope','Aba e viewport',scope],['time','Estabilização estimada',estimate(m)],
     ['after','Após último resize',ms(m?.afterResizeMs)],['events','Eventos resize / viewport',m&&!m.pending?num(m.resize)+' / '+num(m.visualResize):'—'],
     ['remounts','Remontagens detectadas',num(m?.remounts)],['mode','Trocas de modo mobile',m&&!m.pending?(m.from.mobile===m.to.mobile?num(m.modeSwitches):'Sim · '+num(m.modeSwitches)):'—'],
     ['requests','Consultas concluídas (fetch/XHR)',m?.resourceSupported?num(m.requests):'—'],['long','Tarefas longas',m?.longTaskSupported?num(m.longTasks)+' · '+ms(m.longTaskMs):'—'],
     ['skip','Rotinas legadas evitadas',num(m?.skippedLegacy)],['frame','Maior intervalo de quadro',ms(m?.maxFrameMs)],['worst','Pior rotação da sessão',worst?worst.route+' · '+estimate(worst):'—']];
    const history=window.__radarRotationR384.history();
    for(const [route,label] of [['catalogo','Catálogo'],['comparador','Comparar'],['rankings','Rankings'],['mercado','Mercado']]){
     const records=history.filter(x=>x.route===route);
     const last=dir=>records.filter(x=>x.to.orientation===dir).at(-1);
     entries.push(['route-'+route,label+' (V→H / H→V)',estimate(last('horizontal'))+' / '+estimate(last('vertical'))]);
    }
    for(const [key,label,value] of entries){let row=techValues.querySelector('[data-r384-rotation="'+key+'"]');if(!row){row=document.createElement('div');row.className='ra182-tech';row.dataset.r384Rotation=key;row.append(document.createElement('span'),document.createElement('strong'));row.firstElementChild.textContent=label;row.lastElementChild.style.cssText='text-align:right;max-width:60%;overflow-wrap:anywhere';techValues.append(row);}if(row.lastElementChild.textContent!==value)row.lastElementChild.textContent=value;}
   }
  }
  aboutRotationListener=()=>{if(d.open&&!techValues.hidden)refreshRotationR386();};
  window.addEventListener('radar:rotation-r386',aboutRotationListener);
  function setTechnical(open){
   if(open&&typeof nav!=='undefined'&&nav){
    let row=techValues.querySelector('[data-r367-safe]');
    if(!row){row=document.createElement('div');row.className='ra182-tech';row.dataset.r367Safe='';row.append(document.createElement('span'),document.createElement('strong'));row.firstElementChild.textContent='Margem inferior';techValues.append(row);}
    const inset=Math.max(0,Math.round(parseFloat(getComputedStyle(nav).paddingBottom)||0)-3),gap=parseFloat(root.style.getPropertyValue('--mf860-viewport-gap'))||0;
    row.lastElementChild.textContent=(inset+gap)+' px';
   }
   if(open&&window.__radarMobileStartupR343){
    const metrics=window.__radarMobileStartupR343;
    for(const [key,label] of [['interfaceMs','Interface pronta'],['commercialMs','Bases iniciais recebidas'],['validationMs','Dados financeiros validados'],['listMs','Lista montada'],['catalogMs','Catálogo · tempo na aba']]){
     let row=techValues.querySelector('[data-r343-metric="'+key+'"]');
     if(!row){row=document.createElement('div');row.className='ra182-tech';row.dataset.r343Metric=key;row.append(document.createElement('span'),document.createElement('strong'));row.firstElementChild.textContent=label;techValues.append(row);}
     row.lastElementChild.textContent=!Number.isFinite(metrics[key])?'—':(metrics[key]/1000).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' s';
    }
   }
   if(open)refreshRotationR386();
   technical.setAttribute('aria-expanded',String(open));techValues.hidden=!open;taps=0;lastTap=0;
  }
  technical.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();setTechnical(technical.getAttribute('aria-expanded')!=='true');});
  q('.ra182-version').addEventListener('click',()=>{
   const now=Date.now();taps=now-lastTap>1800?1:taps+1;lastTap=now;
   if(taps>=5){setTechnical(true);}
  });
  q('.ra182-close').addEventListener('click',()=>d.close());
  q('.ra182-sources').addEventListener('click',e=>{e.preventDefault();if(typeof window.__openSourcesV932826==='function'){window.__openSourcesV932826('from-overlay');if(d.open)d.close();}else{d.close();location.hash='fontes';}});
  d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
  d.addEventListener('close',()=>{if(d.open)return;window.__mobileHistoryV932875?.close('about');aboutRequest?.abort();aboutRequest=null;setTechnical(false);});
  async function check(){
   if(aboutRequest)return;
   const btn=q('.ra182-check-btn'),state=q('.ra182-state'),update=q('.ra182-update');
   const controller=new AbortController();aboutRequest=controller;const timer=setTimeout(()=>controller.abort(),12000);
   btn.disabled=true;update.hidden=true;state.dataset.status='checking';state.textContent='Verificando a versão publicada…';
   q('.ra182-tech-server strong').textContent='—';
   try{
    const url=new URL('index.html',location.href);url.search='';url.hash='';url.searchParams.set('_verificar',String(Date.now()));
    const response=await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'same-origin'});
    if(!response.ok)throw Error('http');
    const html=await response.text();
    const remote=readReleaseR182(new DOMParser().parseFromString(html,'text/html'));
    if(aboutRequest!==controller||!d.open)return;
    if(!remote||!loaded)throw Error('release');
    q('.ra182-tech-server strong').textContent=remote.revision;
    if(remote.revision===loaded.revision&&remote.version===loaded.version&&remote.date===loaded.date){state.dataset.status='current';state.textContent='Aplicativo atualizado';}
    else if(Number(remote.revision.slice(1))>Number(loaded.revision.slice(1))){state.dataset.status='available';state.textContent='Nova atualização disponível.';update.hidden=false;}
    else{state.dataset.status='unknown';state.textContent='Não foi possível confirmar a versão mais recente. Tente novamente.';}
   }catch(e){if(aboutRequest===controller&&d.open){state.dataset.status='unknown';state.textContent='Não foi possível verificar a atualização. Tente novamente.';}}
   finally{clearTimeout(timer);if(aboutRequest===controller){aboutRequest=null;btn.disabled=false;}}
  }
  q('.ra182-check-btn').addEventListener('click',check);
  d.addEventListener('ra196-open',check);
  q('.ra182-update').addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.delete('v');u.searchParams.set('_atualizacao',String(Date.now()));location.replace(u.href);});
  d.addEventListener('close',()=>{q('.ra182-check-btn').disabled=false;q('.ra182-tech-server strong').textContent='—';q('.ra182-state').dataset.status='';q('.ra182-state').textContent='Verifique se há uma versão mais recente.';q('.ra182-update').hidden=true;});
 }
 const gestureInfo=document.getElementById('radarSwipeDiagnosticR220');if(gestureInfo)gestureInfo.textContent=swipeStatus;
 if(typeof aboutDialog.showModal==='function'){aboutDialog.showModal();const d=aboutDialog;window.__mobileHistoryV932875?.open('about',()=>{if(d.open)d.close();},openAboutR182);aboutDialog.dispatchEvent(new Event('ra196-open'));}else if(typeof window.__openSourcesV932826==='function')window.__openSourcesV932826();
}

/* R221 — classifica o movimento antes de registrar diagnóstico; controles reais protegidos. */
const swipeOrder=['catalogo','comparador','rankings','mercado'];
let gesture=null,swipeClickGuard=0,swipeAnimations=[];
let swipeStatus='Nenhum deslize registrado';
function swipeReport(message){
 swipeStatus=message;
 const el=document.getElementById('radarSwipeDiagnosticR220');
 if(el)el.textContent=message;
}
function swipeTargetName(el){
 if(!(el instanceof Element))return 'elemento desconhecido';
 return el.tagName.toLowerCase()+(el.id?'#'+el.id:'');
}
function swipeBlockReason(target,stage){
 const control=target.closest('input,select,textarea,[contenteditable="true"],[role="slider"],[role="switch"],[role="checkbox"],[role="combobox"],[role="listbox"],[draggable="true"],[data-no-swipe]');
 if(control)return 'Controle protegido: '+swipeTargetName(control);
 // Ícones decorativos e rótulos comuns não são gráficos nem controles de arraste.
 const graphic=target.closest('canvas,svg');
 if(graphic&&!graphic.closest('button,a,[role="button"]')&&!graphic.matches('[aria-hidden="true"]')&&!graphic.closest('svg[aria-hidden="true"]'))return 'Gráfico protegido: '+swipeTargetName(graphic);
 for(let el=target;el&&el!==stage&&el!==document.body;el=el.parentElement){
  const style=getComputedStyle(el);
  if(/^(auto|scroll|overlay)$/.test(style.overflowX)&&el.scrollWidth>el.clientWidth+16)return 'Rolagem horizontal: '+swipeTargetName(el);
  if(style.touchAction==='none'||(/\bpan-x\b/.test(style.touchAction)&&!/\bpan-y\b/.test(style.touchAction)))return 'Gesto próprio: '+swipeTargetName(el);
 }
 return '';
}
function swipeDestination(g,end,now,scrollY){
 const dx=end.clientX-g.x,dy=end.clientY-g.y;
 if(now-g.time>2000||Math.abs(dx)<Math.max(44,g.width*.12)||Math.abs(dx)<Math.abs(dy)*1.3||Math.abs(scrollY-g.scrollY)>15)return null;
 const index=swipeOrder.indexOf(g.page);
 return index<0?null:swipeOrder[index+(dx<0?1:-1)]||null;
}
function swipeStart(e){
 gesture=null;swipeClickGuard=0;
 if(!mq.matches||!nav||e.touches.length!==1||root.hasAttribute('data-mf860-keyboard'))return;
 const stage=document.getElementById('v877-stage'),page=root.dataset.v875View,t=e.touches[0],width=window.innerWidth,target=e.target;
 if(!stage||!swipeOrder.includes(page)||!(target instanceof Element))return;
 // Ignora toda a interface de preferências e informações, sem apagar o diagnóstico anterior.
 if(document.querySelector('dialog[open]')||target.closest('dialog,[role="dialog"],#mf860Nav,#mf860Header'))return;
 if(t.clientX<18||t.clientX>width-18||t.clientY>=nav.getBoundingClientRect().top)return;
 // Inclui área vazia e conteúdo normal, sem depender da geometria de um card.
 const reason=swipeBlockReason(target,stage);
 gesture={id:t.identifier,x:t.clientX,y:t.clientY,time:performance.now(),page,width,scrollY:window.scrollY,axis:null,reason,target:swipeTargetName(target)};
}
function swipeMove(e){
 const g=gesture;if(!g)return;
 if(e.touches.length!==1||root.dataset.v875View!==g.page){gesture=null;return;}
 const t=e.touches[0];if(t.identifier!==g.id)return;
 const dx=Math.abs(t.clientX-g.x),dy=Math.abs(t.clientY-g.y);
 if(!g.axis){
  if(dy>=16&&dy>dx*1.1){gesture=null;return;}
  if(dx>=12&&dx>dy*1.3)g.axis='x';
 }
 if(g.axis==='x'){
  if(g.reason){if(dx>=40)swipeReport(g.reason);return;}
  if(e.cancelable)e.preventDefault();
 }
}
function swipeEnd(e){
 const g=gesture;if(!g)return;gesture=null;
 if(e.touches.length||!mq.matches||root.dataset.v875View!==g.page)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===g.id);if(!t)return;
 const dx=t.clientX-g.x,dy=t.clientY-g.y;
 if(Math.abs(dx)<30||Math.abs(dx)<Math.abs(dy)*1.3)return;
 if(g.reason)return swipeReport(g.reason);
 const next=swipeDestination(g,t,performance.now(),window.scrollY);
 if(!next){
  if(g.axis==='x'){if(e.cancelable)e.preventDefault();swipeClickGuard=performance.now()+450;}
  return swipeReport('Deslize '+Math.round(Math.abs(dx))+' px · sem troca');
 }
 if(e.cancelable)e.preventDefault();
 swipeClickGuard=performance.now()+450;
 const link=nav.querySelector('[data-v875-go="'+next+'"]');
 if(typeof window.__radarNavigateR220==='function')window.__radarNavigateR220(next);
 else if(link)link.click();
 else return swipeReport('Roteador indisponível');
 schedule();swipeReport(root.dataset.v875View===next?'Navegação concluída · '+next:'Destino não confirmado · '+next);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const dir=dx<0?1:-1;
  requestAnimationFrame(()=>{
   if(!mq.matches||root.dataset.v875View!==next)return;
   swipeAnimations.forEach(a=>a.cancel());swipeAnimations=[];
   const stage=document.getElementById('v877-stage');if(!stage)return;
   for(const panel of stage.children){
    if(panel.id==='mf860Header'||panel.id==='radarInstallInviteR214'||panel.hidden||panel.inert||!panel.getClientRects().length||getComputedStyle(panel).visibility==='hidden')continue;
    const animation=panel.animate?.([{translate:(dir*16)+'px 0',opacity:.84},{translate:'0px 0',opacity:1}],{duration:180,easing:'ease-out'});
    if(animation)swipeAnimations.push(animation);
   }
  });
 }
}
function swipeSuppressClick(e){
 if(!mq.matches||!e.isTrusted||e.detail===0||performance.now()>swipeClickGuard)return;
 swipeClickGuard=0;e.preventDefault();e.stopImmediatePropagation();
}

// One scoped stylesheet is mounted once, before the legacy cascade layers.
// No per-theme DOM walks or per-component palette overrides.
function installSemanticStyles(){
 if(!document.head||document.getElementById('radar-mobile-design-r309'))return;
 const style=document.createElement('style');style.id='radar-mobile-design-r309';
 style.textContent=`/* R309: contracts for component roles, independent of the selected preset.
   Keep selectors scoped to mobile. No geometry, financial values or desktop styles. */
/* Declare Classic first even when this sheet is prepended before all head styles. */
@layer radarMobileR419, radarMarketR418, radarMarketR393, radarMarketFirstPaintR359, radarMobileGeometryR316, radarClassicR315, radarMobileDesignR309;
@layer radarMobileDesignR309 {
@media(max-width:820px){
html[data-radar-custom-theme] #v93286Loading .pwa129-brand strong{color:var(--radar-text)!important;opacity:1!important}
html[data-radar-custom-theme] #v93286Loading .pwa129-brand .hub-e-word{color:var(--radar-accent)!important}
html[data-radar-custom-theme] #v93286Loading .pwa129-tag{color:var(--radar-muted)!important;opacity:1!important}
html[data-radar-custom-theme] #v93286Loading .hub-e-loading-indicator i{background:var(--radar-accent)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mf860Header .mf860-title,#mobileFundCards .mc120Name,#mobileFundCards .fund-card-list-name,
  .mc120-neutral,.mc123DetailContext,#mc121ListHead .mc123Context,
  #fxQuotesV932853>button>strong,#fxQuotesV932853 .fx-name,#fx112Read strong,
  #fxStatsV932853 strong,#fxDeskV932853 .fx-head h3,#fxDeskV932853 .fx-head h4,
  #fxDeskV932853 .fx-monthly td,#fxDeskV932853 .fx-method p,#fxDeskV932853 .fx172-audit-table strong,
  #iv58CurrentGrid h3,#iv58CurrentGrid h4,.iv56-kpis strong,.ipca15-metrics-v712 dd,
  .r188-reading strong,#iv58Calendar .ipca15-calendar-v712>strong,
  #focus115Panel h3,#focus115Panel tbody td,#focus115Panel .f115-meta strong,
  #mr887 .mr889-fund,#mr887 .mr889-fund-title,#mr887 .mr-name>strong,#mr887 .mr-val,
  #comparWorkspaceV723 .compar-workspace-item-v723 strong,#comparTable .ct-fundo-nome,
  #monthlyIndicatorsSummaryV445 article>strong,.mc106-result-row>strong,.r260-leader-name
){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mf860Header .mf134-independent,#mc862Status>span,#mc862Clear,#mc121ListHead>span,#mc121ListHead>button,
  .mc120Category,.mc120Chevron,.mc121Complement small,.fund-card-list-expanded small,
  #fxDeskV932853 .fx-head small,#fxDeskV932853 .fx-unit,#fxDeskV932853 .fx-ref,#fxDeskV932853 .fx165-status,
  #fx112Returns tbody th,#fx112Read small,#fxStatsV932853 span,#fxStatsV932853 small,
  #fxMonthlyLabelV932853,#fxDeskV932853 .fx-method small,#fxDeskV932853 .fx-monthly th,
  #fx112Read button:not(:disabled),.r256-context>button,.r256-state,#mr887 .mr-meta,#mr887 .mr-columns,
  #mr887 .mr-label,#mr887 .mr895-page-count,#mr887 .mr-rank,
  .iv58OfficialHead small,.iv58OfficialHead small span,.ipca15-head-v712 small,.ipca15-badge-v712,
  .iv56-kpis>div>span,.iv56-kpis>div>small,.iv56-kpis>div>small b,.ipca15-metrics-v712 dt,
  .r188-reading-label,.r188-meta-distance,.r188-meta-detail,.iv112-read small,
  #mobileIpcaMensalV400 small,#mobileIpcaMetaV400 small,#iv58Calendar .ipca15-calendar-v712>span,
  #focus115Panel .f115-meta>span,#focus115Panel .f115-note,#focus115Panel .f134-close,
  #focus115Panel .f175-methodology,#focus173Dates small,#radarMarketDatesR243 summary,
  #comparWorkspaceV723 .compar-workspace-item-v723 small,#comparTable .ct-fundo-cat,
  #monthlyIndicatorsSummaryV445 article>span,#monthlyIndicatorsSummaryV445 article>small
){color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .mc136Code,.mr150-code,.fund-code-chip,#mc121ListHead>button.mc121Sorted,
  #fxQuotesV932853>button[aria-pressed=true] .fx-name,#fx112Returns thead th,
  #fxDeskV932853 .fx-method>summary,#fxDeskV932853 .fx-monthly>summary,
  #fxDeskV932853 .fx112-method-group>summary,#focus115Panel thead th,#focus115Panel button[aria-pressed=true],
  #focus115Panel tbody tr[data-selected] td,#focus115Panel .f175-method-toggle,
  #iv58Calendar .ipca15-calendar-v712 b,.iv59Help,.ipca15-source-v712,
  .iv56-primary [data-iv56=current],#ipca15DozeV712
){color:var(--radar-accent)!important;opacity:1!important}
/* Warning and return are semantic states; a positive inflation change is not necessarily good. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #fxDesktopAuditV93445,#fxDesktopAuditV93445 .r283-audit-link,#fxAuditV932853,
  .r188-meta-diagnosis[data-status=above] .r188-meta-status,
  .r188-meta-diagnosis[data-status=below] .r188-meta-status
){color:var(--radar-warning)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .mc120-pos,[data-mc862-sign=pos],.fx-pos,.mr-positive,.positive,.pos,.val-pos,
  [data-sign=pos],[data-r306-sign=pos],[data-tone=positive],
  .r188-meta-diagnosis[data-status=within] .r188-meta-status
){color:var(--radar-positive)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .mc120-neg,[data-mc862-sign=neg],.fx-neg,.mr-negative,.negative,.neg,.val-neg,
  [data-sign=neg],[data-r306-sign=neg],[data-tone=negative]
){color:var(--radar-negative)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .mc120-neutral,[data-mc862-sign=neutral],.fx-neutral,[data-r306-sign=neutral]
){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #fx112Returns th,#fx112Returns td,#fxStatsV932853>div,.r188-meta-diagnosis,
  #iv58Calendar .ipca15-calendar-v712>strong,#focus115Panel td,#focus115Panel th
){border-color:var(--radar-divider)!important}
/* Graph geometry/series data unchanged. Text and single-series Focus readout use roles. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #focus115Panel .f115-chart text,#mobileIpcaMensalV400 .iv-chart text,
  #mobileIpcaMetaV400 .iv-chart text,#mobileSelicV400 svg text
){fill:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #focus115Panel .f115-chart path{stroke:var(--radar-accent)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #focus115Panel .f115-chart circle{fill:var(--radar-accent)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #focus115Panel .f115-chart line{stroke:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileIpcaMensalV400,#mobileIpcaMetaV400) .iv-chart .iv-direct-label{fill:var(--radar-text)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileIpcaMensalV400,#mobileIpcaMetaV400) .iv-chart .iv-grid{stroke:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#fundFilterShell,#comparWorkspaceV723,#mr887) :is(input,textarea)::placeholder{color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#fundFilterShell,#comparWorkspaceV723,#mr887,#fxDeskV932853,#focus115Panel) :is(button,a,input,select,summary):focus-visible{outline-color:var(--radar-accent)!important}
/* R310: shared interactive roles and field roles. All themes use the same tokens.
   Enabled, selected, disabled and primary action states remain distinct. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerOptions,#mc876Dialog,#mr889Sheet,.r266-detail
){color:var(--radar-text)!important;background-color:var(--radar-surface)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerTrigger,#comparWorkspaceV723 .mc876-trigger,
  #comparWorkspaceV723 .compar-workspace-controls-v723 select,
  #mr887 .mr889-trigger,#mc862Sort
){color:var(--radar-text)!important;border-color:var(--radar-border)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerTrigger,#comparWorkspaceV723 .mc876-trigger,#mr887 .mr889-trigger
)::after{border-color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerTrigger>span,#mm142PickerOptions>button:not(:disabled),
  #mc876Dialog .mc876-option:not(:disabled),#mr889Sheet .mr889-sheet-list button:not(:disabled),
  #mc876Dialog .mc876-close,#mm142PickerOptions .r145-picker-dismiss,#mr889Sheet .mr889-sheet-head button,
  .r266-detail .r266-close
){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerOptions>button[aria-pressed=true]:not(:disabled),
  #mc876Dialog .mc876-option[aria-pressed=true]:not(:disabled),
  #mc876Dialog .mc876-option[aria-selected=true]:not(:disabled),
  #mr889Sheet .mr889-sheet-list button[aria-pressed=true]:not(:disabled),
  #mr889Sheet .mr889-sheet-list button[aria-selected=true]:not(:disabled)
){color:var(--radar-accent)!important;background-color:var(--radar-accent-soft)!important;border-color:var(--radar-accent-border)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mm142PickerOptions>button:disabled,#mc876Dialog .mc876-option:disabled,#mr889Sheet .mr889-sheet-list button:disabled
){color:var(--radar-muted)!important;opacity:.8!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mc876Dialog .mc876-primary:not(:disabled)
){color:var(--radar-primary-ink)!important;background-color:var(--radar-primary)!important;border-color:var(--radar-primary)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #comparWorkspaceV723 .compar-workspace-controls-v723 label>span,
  #comparWorkspaceV723 [data-remove-comp-v723],#mc876Dialog .mc876-cancel,
  #mobileFundCards .fund-card-list-expanded .fund-metric-label,
  #mobileFundCards .fund-fact-mobile-v235>span,#mobileFundCards .fund-fact-mobile-v235>small,
  #mobileFundCards .fund-operation-strip-v235>div>span,#mobileFundCards .fund-detail-row-v468>span,
  #mobileFundCards .fund-cnpj-row-mobile-v238>span,#mobileFundCards .fund-fact-estimated-v154,
  #mobileFundCards .mc137Liquidity>span,#mobileFundCards .mc179UnitNote,
  #mobileFundCards .fund-operation-note-v235,.r266-detail .r266-field small,
  .r266-detail .r266-muted,.r266-detail .r266-kicker,.r266-detail .r266-ref
){color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #monthlyIndicatorsMoreV445:not(:disabled),#fx165HistoryMore:not(:disabled),
  #mobileFundCards .fund-card-list-actions>a,#mobileFundCards .fund-card-list-actions>button:not(:disabled),
  #mobileFundCards .fund-card-list-actions>a>span,#mobileFundCards .fund-card-list-actions>button:not(:disabled)>span,
  #mobileFundCards .fund-card-docs-list>a,#mobileFundCards .fund-card-docs-page-v235,
  #mobileFundCards .fund-cnpj-copy-mobile-v238,#mobileFundCards .mc863-section,
  #mobileFundCards .mc8622-close,.r266-detail .r266-link,.r266-detail .r266-section>summary
){color:var(--radar-accent)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #monthlyIndicatorsMoreV445:not(:disabled),#fx165HistoryMore:not(:disabled),
  #mobileFundCards .fund-card-list-actions>a,#mobileFundCards .fund-card-list-actions>button:not(:disabled)
)::after{color:var(--radar-accent)!important;border-color:var(--radar-accent)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mobileFundCards .fund-fact-mobile-v235>strong,#mobileFundCards .fund-operation-strip-v235>div>strong,
  #mobileFundCards .fund-cnpj-value-mobile-v238,.r266-detail .r266-field strong
){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .r266-detail .r266-positive>strong,#mobileFundCards .fund-fact-mobile-v235.status-positive>strong,
  #mobileFundCards .mc137Liquidity[data-eligible=true]>strong
){color:var(--radar-positive)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  .r266-detail .r266-negative>strong,#mobileFundCards .fund-fact-mobile-v235.status-negative>strong
){color:var(--radar-negative)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #mobileFundCards .fund-card-list-actions,#mobileFundCards .fund-card-performance-v68,
  #mobileFundCards .fund-card-list-expanded,#mobileFundCards .fund-cnpj-row-mobile-v238,
  #mobileFundCards .mc863-section,.r266-detail .r266-section,.r266-detail .r266-head,.r266-detail .r266-footer
){border-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(
  #monthlyIndicatorsV445 .monthly-indicators-table-v445 [data-month-partial-v932846]
)::after{color:var(--radar-muted)!important;opacity:1!important}

/* R314: pair each rendered card surface with its foreground role.
   Explicit contracts work on first paint; do not depend on idle legacy-color conversion. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-mobile-v26{background-color:var(--radar-surface)!important;color:var(--radar-text)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-perf-highlight-v68{background:var(--radar-control)!important;color:var(--radar-text)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards :where(.fund-card-perf-chip-v68,.fund-card-perf-main-v68){background:transparent!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards :where(.fund-card-perf-chip-v68>small,.fund-card-perf-main-v68>small){color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards :where(.fund-card-perf-chip-v68,.fund-card-perf-main-v68)>strong[data-mc862-sign=pos]{color:var(--radar-positive)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards :where(.fund-card-perf-chip-v68,.fund-card-perf-main-v68)>strong[data-mc862-sign=neg]{color:var(--radar-negative)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards :where(.fund-card-perf-chip-v68,.fund-card-perf-main-v68)>strong:is([data-mc862-sign=neutral],:not([data-mc862-sign])){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>:is(.fund-code-chip,.cat-badge,.perfil-chip){background:var(--radar-control)!important;color:var(--radar-info)!important;border-color:var(--radar-border)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.cat-badge:is(.cat-MM,.cat-CAM){color:var(--radar-warning)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.cat-badge:is(.cat-AC,.cat-FMP){color:var(--radar-negative)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.cat-badge:is(.cat-RF-S,.cat-ETF){color:var(--radar-positive)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.perfil-chip[data-mc871-risk=conservador]{color:var(--radar-positive)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.perfil-chip[data-mc871-risk=moderado]{color:var(--radar-warning)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mobileFundCards .fund-card-list-tags>.perfil-chip[data-mc871-risk=arrojado]{color:var(--radar-negative)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc862Status>#mc862Clear:not([hidden]){border-left-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #selic109Chart svg>path[stroke="#e5a93c"]{stroke:var(--radar-warning)!important}

/* R313: mobile component contracts — one palette for every preset. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(.mc868-trigger){color:var(--radar-text)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(.mc868-trigger)::after{background:none!important;border:0 solid var(--radar-muted)!important;border-right-width:1.5px!important;border-bottom-width:1.5px!important;transform:rotate(45deg)!important;width:7px!important;height:7px!important;flex:0 0 7px!important;margin:0 3px 4px 2px!important;opacity:1!important;box-sizing:content-box!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog{background:var(--radar-surface)!important;color:var(--radar-text)!important;border-color:var(--radar-border)!important;color-scheme:inherit!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog :where(h2,.mc868-option,.mc868-cancel){color:var(--radar-text)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog :where(.mc868-caption,.mc868-close,.mc871-sort-hint){color:var(--radar-muted)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog :where(.mc868-option,.mc868-cancel){background:var(--radar-control)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog .mc868-option[aria-pressed=true]:not(:disabled){color:var(--radar-accent)!important;background:var(--radar-accent-soft)!important;border-color:var(--radar-accent-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog .mc868-option::after{border-color:var(--radar-muted)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog .mc868-option[aria-pressed=true]::after{border-color:var(--radar-accent)!important;background:var(--radar-surface)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog .mc868-option:disabled{color:var(--radar-muted)!important;opacity:1!important;border-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog .mc868-primary{background:var(--radar-primary)!important;color:var(--radar-primary-ink)!important;border-color:var(--radar-primary)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] #mc868Dialog :where(header,footer){border-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileFundCards .fund-detail-row-v468>.fund-metric-value,#mobileFundCards .fund-operation-strip-v235>div>strong){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileFundCards .fund-card-perf-chip-v68,#mobileFundCards .fund-card-perf-main-v68,#mobileFundCards .fund-card-perf-highlight-v68,#mobileFundCards .fund-card-list-expanded .fund-fact-mobile-v235,#mobileFundCards .mc137Liquidity){border-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileFundCards .fund-card-performance-v68 .radar-ref,#mobileFundCards .r313-performance-reference){color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-catalog-v932862] #mobileFundCards .fund-card-performance-v68[data-r313-shared-ref] .radar-ref[data-period]{display:none!important}
html[data-mobile-catalog-v932862] #mobileFundCards .r313-performance-reference{display:block!important;text-align:center!important;font:400 11px/1.4 system-ui,sans-serif!important;margin:0!important;padding:1px 0 2px!important;color:var(--radar-muted,#aebbd0)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#mobileFundCards .fund-card-list-expanded .mc863-section){padding-block:8px!important;min-height:44px!important}

/* R311: informational surfaces and their semantic component roles. */
html[data-mobile-foundation-v932860][data-radar-custom-theme] #ms872Coverage .ms872-warning{color:var(--radar-warning)!important;border-color:var(--radar-divider)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-head h2,#radarAboutR182 .ra182-release strong,#radarAboutR182 .ra196-tech-values strong,#siteSources .src-methods summary,#siteSources .src-about-v932828>summary){color:var(--radar-text)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-close,#radarAboutR182 .ra182-brand small,#radarAboutR182 .ra182-release>div>span,#radarAboutR182 .ra182-disclaimer,#radarAboutR182 .ra196-credit,#radarAboutR182 .ra196-tech-values,#radarAboutR182 .ra182-state,#siteSources .src-sources p,#siteSources .src-heading p,#siteSources .src-methods p,#siteSources .src-about-v932828>p,#siteSources .src-audit-v932848 span){color:var(--radar-muted)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-check,#radarAboutR182 .ra196-tech-values){background:var(--radar-control)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-check-btn,#radarAboutR182 .ra182-update){background:var(--radar-control)!important;color:var(--radar-accent)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-check-btn:disabled){color:var(--radar-muted)!important;opacity:.8!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-state[data-status=current]){color:var(--radar-positive)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-state[data-status=available]){color:var(--radar-warning)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-sources,#radarAboutR182 .ra182-sources span,#radarAboutR182 .ra198-technical-toggle,#siteSources a){color:var(--radar-accent)!important;opacity:1!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#radarAboutR182 .ra182-release,#radarAboutR182 .ra196-technical,#siteSources .src-methods details,#siteSources .src-sources article){border-color:var(--radar-divider)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#siteSources .src-card){background:var(--radar-surface)!important;border-color:var(--radar-border)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#inflationOverviewV932856[data-status=above] [data-iv56=status]){color:var(--radar-negative)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#inflationOverviewV932856[data-status=below] [data-iv56=status],#inflationOverviewV932856[data-status=above] [data-iv56=current]){color:var(--radar-warning)!important}
html[data-mobile-foundation-v932860][data-radar-custom-theme] :where(#inflationOverviewV932856[data-status=within] [data-iv56=status]){color:var(--radar-positive)!important}

}
}
`;
 document.head.prepend(style);
}
let semanticChartRegistered=false;
const semanticChartOriginal=new WeakMap(),semanticSeriesOriginal=new WeakMap();
function refreshSemanticChart(){
 if(!window.Chart?.register)return;
 if(!semanticChartRegistered){
  const apply=chart=>{
   if(!['fxChartV932853','goldComparisonCanvasV865','monthlyComparisonCanvasV580'].includes(chart.canvas?.id)&&!chart.canvas?.closest('#mobileIpcaMensalV400,#mobileIpcaMetaV400,#mobileSelicV400'))return;
   const active=mq.matches&&root.hasAttribute('data-mobile-foundation-v932860');
   for(const scale of Object.values(chart.scales||{})){
    const ticks=scale.options?.ticks;if(!ticks)continue;
    if(!semanticChartOriginal.has(ticks))semanticChartOriginal.set(ticks,ticks.color);
    if(active)ticks.color=root.style.getPropertyValue('--radar-muted')||ticks.color;
    else if(semanticChartOriginal.has(ticks))ticks.color=semanticChartOriginal.get(ticks);
   }
  };
  // The FX chart has a fixed semantic series identity per asset. Only its
  // presentation colors change. Restore original colors when leaving mobile.
  const series=chart=>{
   if(chart.canvas?.id!=='fxChartV932853')return;
   const active=mq.matches&&root.hasAttribute('data-mobile-foundation-v932860');
   for(const ds of chart.data?.datasets||[]){
    if(!active){const orig=semanticSeriesOriginal.get(ds);if(orig){ds.borderColor=orig.borderColor;ds.backgroundColor=orig.backgroundColor;semanticSeriesOriginal.delete(ds);}continue;}
    if(!semanticSeriesOriginal.has(ds))semanticSeriesOriginal.set(ds,{borderColor:ds.borderColor,backgroundColor:ds.backgroundColor});
    const role=ds.label==='Dólar PTAX'?'--radar-chart-dollar':ds.label==='Ouro em reais'?'--radar-chart-gold':ds.label==='Ouro internacional'?'--radar-chart-gold-usd':null;
    const color=role&&root.style.getPropertyValue(role);if(color){ds.borderColor=color;ds.backgroundColor=color;}
   }
  };
  // Scoped chart hooks only. Never change financial data or Chart.defaults.
  try{window.Chart.register({id:'radarMobileSemanticR309',beforeUpdate:chart=>{try{series(chart);}catch(_){}},beforeLayout:chart=>{try{apply(chart);}catch(_){}}});semanticChartRegistered=true;}catch(_){return;}
 }
 if(mq.matches){const chart=window.Chart.getChart?.('fxChartV932853');if(chart)try{chart.update('none');}catch(_){}}
}

// R357: do not present a fallback Selic as current before a reference date exists.
function guardCurrentRates(){
 const card=document.querySelector('.selic-summary-v167'),date=document.getElementById('selic-last-change');
 if(!card||!date||card.hasAttribute('data-r357-guard'))return;
 card.setAttribute('data-r357-guard','');
 const sync=()=>{const value=date.textContent.trim();card.toggleAttribute('data-r357-rate-pending',!value||/^[—–-]+$/.test(value));};
 new MutationObserver(sync).observe(date,{childList:true,characterData:true,subtree:true});sync();
}
function init(){
 guardCurrentRates();installSemanticStyles();enable();mq.addEventListener('change',enable);
 window.addEventListener('touchstart',swipeStart,{capture:true,passive:true});
 window.addEventListener('touchmove',swipeMove,{capture:true,passive:false});
 window.addEventListener('touchend',swipeEnd,{capture:true,passive:false});
 window.addEventListener('touchcancel',()=>{if(gesture?.axis==='x')swipeReport(gesture.reason||'Deslize cancelado pelo sistema');gesture=null;},{capture:true,passive:true});
 window.addEventListener('click',swipeSuppressClick,true);
 let geometryFrame=0;const queueGeometryR384=()=>{if(!mq.matches||!nav||geometryFrame)return;geometryFrame=requestAnimationFrame(()=>{geometryFrame=0;keyboard();});};
 window.visualViewport?.addEventListener('resize',queueGeometryR384,{passive:true});
 window.visualViewport?.addEventListener('scroll',queueGeometryR384,{passive:true});
 window.addEventListener('resize',queueGeometryR384,{passive:true});
 document.addEventListener('focusin',keyboard);document.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 window.addEventListener('pageshow',enable);
}
if(mq.matches){installSemanticStyles();applyAppearance(true);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
