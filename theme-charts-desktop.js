/* Radar Fundos — Etapa 3 / R1. Paleta reversível de gráficos desktop.
 * Nenhum Chart.defaults, protótipo, configuração global de cores ou preferência mobile é alterado. */
(() => {
  'use strict';
  const root = document.documentElement;
  const media = matchMedia('(min-width: 821px) and (not ((pointer: coarse) and (orientation: landscape) and (max-width: 1024px) and (max-height: 600px)))');
  const tokens = ['text','muted','surface','border','border-strong','accent','link','positive','negative'];
  const frameIds = ['diCurrentFrameV719','diHistoryFrameV719'];
  const styleId = 'radar-desktop-theme-iframe';
  const mobileStyleId = 'radarClassicDiR306';
  const frameWaiters = new WeakMap();
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj,key);
  const plain = obj => !!obj && Object.getPrototypeOf(obj) === Object.prototype;
  const records = new Map();
  let palette = null, registered = null, readyTimer = 0, readyUntil = 0;

  function readPalette() {
    const theme = root.getAttribute('data-desktop-theme');
    if (!media.matches || !root.hasAttribute('data-d06-desktop') ||
        root.hasAttribute('data-mobile-foundation-v932860') ||
        !['caixa-dark','caixa-light'].includes(theme)) return null;
    const css = getComputedStyle(root);
    const p = Object.fromEntries(tokens.map(key => [key,css.getPropertyValue('--dt-'+key).trim()]));
    return tokens.every(key => p[key]) ? {...p,theme} : null;
  }
  function rgb(value) {
    if (typeof value !== 'string') return null;
    let m = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(value.trim());
    if (m) {
      let h=m[1]; if(h.length===3) h=h.replace(/./g,c=>c+c);
      return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1];
    }
    m=/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(value);
    return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null;
  }
  function luminance(c) {
    return c.slice(0,3).reduce((sum,x,i)=>{x=x/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
  }
  function ratio(a,b) { const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
  function blend(c,b) {return c.slice(0,3).map((x,i)=>x*c[3]+b[i]*(1-c[3]));}
  // Só corrige tinta de séries pouco contrastante. Áreas translúcidas de
  // preenchimento e callbacks/gradientes são preservados; nenhuma série muda de matiz.
  function seriesInk(value,p,minimum=3) {
    if(Array.isArray(value)) {
      const next=value.map(v=>seriesInk(v,p,minimum));
      return next.some((v,i)=>v!==value[i])?next:value;
    }
    const c=rgb(value),b=rgb(p.surface);
    if(!c||!b||c[3]<.5||ratio(blend(c,b),b)>=minimum) return value;
    const light=p.theme==='caixa-light';
    for(let step=1;step<=100;step++){
      const q=c.slice(0,3).map(x=>Math.round(light?x*(1-step/100):x+(255-x)*step/100));
      // Para traços originalmente semitransparentes, preserve o matiz e
      // use opacidade suficiente para leitura.
      const alpha=Math.min(1,c[3]+step/100);
      if(ratio(blend([...q,alpha],b),b)>=minimum) return alpha===1?'#'+q.map(x=>x.toString(16).padStart(2,'0')).join(''):'rgba('+q.join(',')+','+alpha.toFixed(3)+')';
    }
    return value;
  }

  // Pontos de pintura inline que não expõem cor nas options do Chart.js.
  // No modo original/mobile devolve a expressão original, sem efeitos.
  window.__radarDesktopChartActive = () => !!palette && media.matches && root.getAttribute('data-desktop-theme')===palette.theme && root.hasAttribute('data-d06-desktop') && !root.hasAttribute('data-mobile-foundation-v932860');
  window.__radarDesktopChartInk = (fallback,role='text',background) => {
    if(!palette || !media.matches || root.hasAttribute('data-mobile-foundation-v932860') ||
       !root.hasAttribute('data-d06-desktop') || root.getAttribute('data-desktop-theme')!==palette.theme) return fallback;
    if(background) {
      const c=rgb(background),b=rgb(palette.surface);
      if(c&&b){const mixed=blend(c,b);return ratio([15,23,42],mixed)>=ratio([255,255,255],mixed)?'#0F172A':'#FFFFFF';}
    }
    return palette[role] || fallback;
  };

  // Snapshot por caminho, pois Chart.js normaliza/recria options.scales no
  // próprio update(). Copiamos os ramos antes de escrever (defaults partilhados).
  function restore(rec) {
    const opts=rec.chart.config.options;
    if(opts===rec.options) for(const change of rec.optionChanges.reverse()){
      const parent=change.path.slice(0,-1).reduce((o,k)=>o?.[k],opts);
      const key=change.path.at(-1);
      if(parent && parent[key]===change.applied) {
        if(change.had)parent[key]=change.old;else delete parent[key];
      }
    }
    for(const {obj,key,old,applied} of rec.dataChanges) if(obj[key]===applied)obj[key]=old;
    rec.optionChanges=[];rec.dataChanges=[];
  }
  function prepare(rec,p) {
    restore(rec);
    const chart=rec.chart,opts=chart.config.options;
    rec.options=opts;
    const cloned=new Set();
    function branch(path) {
      let o=opts;
      for(let i=0;i<path.length;i++){
        const key=path[i],id=path.slice(0,i+1).join('.');
        if(o[key]===false || (o[key]!==undefined && o[key]!==null && typeof o[key]!=='object'))return null;
        if(!cloned.has(id)){
          o[key]=plain(o[key])?{...o[key]}:{...(o[key]||{})};
          cloned.add(id);
        }
        o=o[key];
      }
      return o;
    }
    function set(path,value) {
      const o=branch(path.slice(0,-1));if(!o)return;
      const key=path.at(-1);
      if(o[key]===value)return;
      rec.optionChanges.push({path,had:own(o,key),old:o[key],applied:value});
      o[key]=value;
    }
    const setMany=(path,values)=>Object.entries(values).forEach(([k,v])=>set([...path,k],v));
    set(['color'],p.text);
    for(const key of Object.keys(opts.scales||{})){
      const path=['scales',key];
      setMany([...path,'ticks'],{color:p.muted,backdropColor:p.surface});
      setMany([...path,'title'],{color:p.text});
      const gridColor=opts.scales[key]?.grid?.color;
      setMany([...path,'grid'],{color:typeof gridColor==='function'?function(ctx){const original=gridColor.call(this,ctx);return original==='transparent'?original:ctx.tick?.value===0?p['border-strong']:p.border;}:p.border,tickColor:p['border-strong']});
      setMany([...path,'border'],{color:p['border-strong']});
    }
    setMany(['plugins','legend','labels'],{color:p.text});
    setMany(['plugins','legend','title'],{color:p.text});
    for(const name of ['title','subtitle'])set(['plugins',name,'color'],p.text);
    setMany(['plugins','tooltip'],{backgroundColor:p.surface,borderColor:p['border-strong'],borderWidth:1,titleColor:p.text,bodyColor:p.text,footerColor:p.muted});
    if(opts.plugins?.datalabels && opts.plugins.datalabels!==true)set(['plugins','datalabels','color'],p.text);
    const annotations=opts.plugins?.annotation?.annotations;
    if(plain(annotations))for(const [key,a] of Object.entries(annotations)){
      if(!plain(a))continue;
      const path=['plugins','annotation','annotations',key];
      if(a.borderColor)set([...path,'borderColor'],seriesInk(a.borderColor,p));
      if(a.label)setMany([...path,'label'],{color:p.text,backgroundColor:p.surface});
    }
    // A Selic guarda as referências semânticas máximo/mínimo/vigente em markers.
    const markers=opts.plugins?.selicMarkers?.markers;
    if(Array.isArray(markers)){
      const next=markers.map(m=>({...m,color:seriesInk(m.color,p)}));
      set(['plugins','selicMarkers','markers'],next);
    }
    for(const ds of chart.data.datasets||[]){
      const type=ds.type||chart.config.type;
      const keys=['borderColor','pointBackgroundColor','pointBorderColor','hoverBorderColor','pointHoverBackgroundColor','pointHoverBorderColor'];
      if(type==='bar'||type==='scatter'||type==='doughnut'||type==='pie'||(type==='line'&&!ds.fill))keys.push('backgroundColor','hoverBackgroundColor');
      for(const key of keys){
        if(!own(ds,key))continue;
        const old=ds[key];
        const barInk=v=>{if(Array.isArray(v))return v.map(barInk);const c=rgb(v);return c&&c[3]<.5&&c[3]>0?'rgba('+c.slice(0,3).join(',')+',0.75)':v;};
        const input=type==='bar'&&key==='backgroundColor'&&p.theme==='caixa-light'?barInk(old):old;
        const applied=seriesInk(input,p);
        if(applied!==old){rec.dataChanges.push({obj:ds,key,old,applied});ds[key]=applied;}
      }
    }
  }

  // O hook beforeInit atua antes do primeiro update. O wrapper é EXCLUSIVO
  // da instância temática, antes da reconstrução dos resolvers de Chart.js.
  // Removido ao voltar para o original; não toca em Chart.prototype.
  function attach(chart) {
    if(!palette || records.has(chart) || !chart.canvas)return;
    const rec={chart,update:chart.update,ownUpdate:own(chart,'update'),optionChanges:[],dataChanges:[]};
    records.set(chart,rec);
    chart.update=function(...args){
      if(palette && media.matches && root.getAttribute('data-desktop-theme')===palette.theme &&
         root.hasAttribute('data-d06-desktop') && !root.hasAttribute('data-mobile-foundation-v932860'))prepare(rec,palette);
      else restore(rec);
      return rec.update.apply(this,args);
    };
  }
  function detach(chart,redraw) {
    const rec=records.get(chart);if(!rec)return;
    restore(rec);
    if(rec.ownUpdate)chart.update=rec.update;else delete chart.update;
    records.delete(chart);
    if(redraw&&chart.canvas)chart.update('none');
  }
  const bridge={id:'radarDesktopThemeCharts',beforeInit(chart){attach(chart);},afterDestroy(chart){detach(chart,false);}};

  // CSS do widget real (SVG, não canvas). Corrige também atributos fixos
  // dos traços e as amostras cromáticas, sem tocar no DOM de dados.
  function widgetCSS(p) {
    const color=v=>seriesInk(v,p,4.5),line=v=>seriesInk(v,p,3);
    const hues=['#69b7ff','#7f8fa1','#95a5b8','#69d6e8','#9de266','#c4a7ff','#ffb86b'];
    return `
      :root{color-scheme:${p.theme==='caixa-light'?'light':'dark'};--bg:${p.surface};--panel:${p.surface};--panel2:${p.surface};--line:${p.border};--text:${p.text};--muted:${p.muted};--blue:${p.link};--orange:${color('#ffb86b')};--cyan:${color('#69d6e8')};--gray:${p.muted};--green:${p.positive}}
      .widget{background:var(--bg)!important;border-color:var(--line)!important}
      .insight,.move,.fundNote{background:var(--panel)!important;border-color:var(--line)!important}
      .legend strong{color:var(--text)!important}
      .axisText,.tenorText{fill:var(--muted)!important}
      .grid{stroke:${p.border}!important}.axis{stroke:${p['border-strong']}!important}
      footer{border-top-color:var(--line)!important}footer a{color:var(--blue)!important}
      .direction{background:var(--panel)!important;border-color:var(--line)!important}
      button{background:var(--panel)!important;color:var(--text)!important;border-color:${p['border-strong']}!important}
      button.active{background:${p.theme==='caixa-light'?p.link:p['border-strong']}!important;color:#fff!important}
      ${hues.map(h=>`svg [stroke="${h}"]{stroke:${line(h)}!important}svg [fill="${h}"]{fill:${line(h)}!important}.legend i[style*="${h}"]{background:${line(h)}!important}`).join('\n')}
    `;
  }
  function updateFrame(frame) {
    try {
      const url=new URL(frame.src,location.href);
      if(url.origin!==location.origin)return;
      const doc=frame.contentDocument;
      if(!doc || !doc.head || doc.URL==='about:blank' || new URL(doc.URL).origin!==location.origin)return;
      const old=doc.getElementById(styleId);
      frameWaiters.get(frame)?.disconnect();frameWaiters.delete(frame);
      if(!palette || !media.matches || root.getAttribute('data-desktop-theme')!==palette.theme ||
         !root.hasAttribute('data-d06-desktop') || root.hasAttribute('data-mobile-foundation-v932860')){
        old?.remove();return;
      }
      // R314: o mobile é dono exclusivo de radarClassicDiR306. Aguarde sua
      // própria limpeza no retorno ao desktop, sem remover a tag alheia.
      if(doc.getElementById(mobileStyleId)){
        old?.remove();
        const observer=new MutationObserver(()=>{if(!doc.getElementById(mobileStyleId))updateFrame(frame);});
        observer.observe(doc.head,{childList:true});
        frameWaiters.set(frame,observer);
        return;
      }
      const style=old||doc.createElement('style');
      style.id=styleId;style.textContent=widgetCSS(palette);
      if(!old)doc.head.append(style);
    } catch (_) { /* Sandbox/cross-origin/file://: sem acesso, sem erro. */ }
  }
  // O listener registrado no head precede os listeners mobile de mudança
  // de viewport. Retira apenas a própria tag antes da entrada do R306.
  window.__radarDesktopReleaseFrames = () => {
    for(const id of frameIds){
      const frame=document.getElementById(id);
      if(!frame)continue;
      frameWaiters.get(frame)?.disconnect();frameWaiters.delete(frame);
      try{frame.contentDocument?.getElementById(styleId)?.remove();}catch(_){}
    }
  };
  function sync() {
    clearTimeout(readyTimer);readyTimer=0;
    palette=readPalette();
    // A folha reconectada pode estar no CSSOM antes de a cascata refletir
    // seus tokens; Chromium nem sempre repete load quando a conexão é refeita.
    // Retente somente no desktop alternativo e por período limitado.
    const waiting=!palette && media.matches && root.hasAttribute('data-d06-desktop') &&
      !root.hasAttribute('data-mobile-foundation-v932860') &&
      ['caixa-dark','caixa-light'].includes(root.getAttribute('data-desktop-theme'));
    if(waiting){
      if(!readyUntil)readyUntil=performance.now()+5000;
      if(performance.now()<readyUntil)readyTimer=setTimeout(sync,60);
    }else readyUntil=0;
    const Chart=window.Chart;
    if(palette && typeof Chart?.register==='function'){
      if(registered!==Chart){Chart.register(bridge);registered=Chart;}
      for(const chart of Object.values(Chart.instances||{})){
        if(!chart.canvas)continue;
        attach(chart);chart.update('none');
      }
    }else{
      for(const chart of [...records.keys()])detach(chart,true);
      if(registered){registered.unregister(bridge);registered=null;}
    }
    for(const id of frameIds){const frame=document.getElementById(id);if(frame)updateFrame(frame);}
  }
  window.addEventListener('radar:desktop-theme-change',sync);
  window.addEventListener('radar:desktop-theme-styles-ready',sync);
  // O evento da Etapa 2 acompanha os breakpoints. Observa apenas a
  // prontidão dos guardas desktop (ordem de listeners no redimensionamento).
  new MutationObserver(()=>{const next=readPalette();if(next?.theme!==palette?.theme)sync();}).observe(root,{attributes:true,attributeFilter:['data-d06-desktop','data-mobile-foundation-v932860']});
  for(const id of frameIds){const frame=document.getElementById(id);if(frame)frame.addEventListener('load',()=>updateFrame(frame));}
  sync();
})();
