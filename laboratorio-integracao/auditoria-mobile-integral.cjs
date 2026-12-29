'use strict';
/* Full-app mobile audit; no synthetic component fixtures, no production writes.
   All routes are the actual public application, in fresh isolated contexts. */
const {chromium}=require('playwright'), fs=require('node:fs');
const width=Number(process.env.RADAR_WIDTH||390), height=width===320?640:844;
const base=process.env.RADAR_BASE||'https://eltonprivatebanker.github.io/catalogo-fundos-caixa/';
const revision=process.env.RADAR_REVISION||fs.readFileSync('index.html','utf8').match(/name="radar-app-release"[^>]*data-revision="([^"]+)"/)?.[1];
const presets=[
 ['original',{base:'original',surface:'original',accent:'radar'}],
 ['modern',{base:'sapphire',surface:'sapphire',accent:'sapphire'}],
 ['private',{base:'private',surface:'private',accent:'privateGold'}],
 ['caixa',{base:'caixa',surface:'caixa',accent:'caixaBlue'}],
 ['classic',{base:'classic',surface:'classic',accent:'classicBlue'}],
 ['custom-dark',{base:'petrol',surface:'slate',accent:'copper'}],
 ['custom-light',{base:'classic',surface:'classic',accent:'emerald'}]
];
const routes=[
 ['catalogo','catalogo',null],['comparador','comparador',null],['rankings','rankings',null],
 ['indicadores','mercado','indicadores'],['comparar-indices','mercado','comparar'],
 ['selic-cdi','mercado','selic'],['poupanca','mercado','poupanca'],['curva-de-juros','mercado','curva'],
 ['cambio-e-ouro','mercado','dolar'],['inflacao','mercado','juros'],['focus','mercado','focus'],['fontes','fontes',null]
];
const dir='audit-mobile/'+width;fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const reports=[];
 try{
 for(const [theme,pref] of presets){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.addInitScript(pref=>{if(window.top!==window)return;localStorage.setItem('radar-mobile-appearance-v1',JSON.stringify({...pref,density:'balanced'}));},pref);
  const p=await ctx.newPage();const errors=[];p.on('pageerror',err=>errors.push(String(err).slice(0,240)));
  try{
   await p.goto(base+'#catalogo',{waitUntil:'domcontentloaded',timeout:45000});
   await p.waitForFunction(()=>document.documentElement.hasAttribute('data-mobile-foundation-v932860')&&!document.documentElement.classList.contains('v93286-boot'),{},{timeout:40000});
   const installed=await p.locator('meta[name=radar-app-release]').getAttribute('data-revision');
   if(installed!==revision)throw Error('Revisão publicada diferente: '+installed);
   for(const [path,view,sub] of routes){
    const report={width,theme,path};
    try{
     await p.goto(base+'#'+path,{waitUntil:'domcontentloaded',timeout:30000});
     await p.waitForFunction(({view,sub})=>{const d=document.documentElement.dataset;return d.v875View===view&&(!sub||d.v875Market===sub)&&!document.documentElement.classList.contains('v93286-boot');},{view,sub},{timeout:12000});
     if(view==='catalogo'){
       await p.waitForFunction(()=>document.querySelector('#mc862Toolbar')&&document.documentElement.dataset.r332CatalogData==='ready',{},{timeout:30000});
       const list=p.locator('#mc120View button').filter({has:p.locator('svg')});
       const listButton=p.locator('#mc120View button[aria-label*="Lista"]');
       if(await listButton.count()&&!((await listButton.getAttribute('aria-pressed'))==='true')) await listButton.click({timeout:5000});
      }
     if(view==='rankings') await p.waitForFunction(()=>document.querySelector('#mr887')||document.querySelector('#mr128Loading'),{},{timeout:12000});
     const dismiss=p.locator('#radarInstallInviteR214 .ri214-dismiss');if(await dismiss.isVisible())await dismiss.click({timeout:3000});
     await p.evaluate(()=>window.scrollTo(0,0));
     await p.waitForTimeout(400);
     Object.assign(report,await p.evaluate(()=>{
      const root=document.documentElement, r=e=>e.getBoundingClientRect(),c=e=>getComputedStyle(e),vis=e=>{const b=r(e);return b.width>0&&b.height>0&&c(e).visibility!=='hidden'&&c(e).display!=='none'&&!e.closest('[inert],[hidden],[aria-hidden=true]')};
      const stage=document.querySelector('#v877-stage')||document.body, t=e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ').slice(0,65), key=e=>e.id||((typeof e.className==='string'?e.className:'').split(/\s+/).slice(0,3).join('.'))||e.tagName;
      const elements=[...stage.querySelectorAll('button,select,input,summary,a[role=button]')].filter(vis);
      const controls=elements.slice(0,300).map(e=>{const b=r(e),s=c(e),ps=getComputedStyle(e,'::before');return {key:key(e),text:t(e),x:Math.round(b.x),w:Math.round(b.width),touch:Math.round(b.height),face:ps.content!=='none'&&ps.position==='absolute'&&ps.backgroundColor!=='rgba(0, 0, 0, 0)'?Math.round(b.height-(parseFloat(ps.top)||0)-(parseFloat(ps.bottom)||0)):Math.round(b.height),radius:ps.content!=='none'&&ps.position==='absolute'?ps.borderRadius:s.borderRadius,font:s.fontSize,weight:s.fontWeight,color:s.color,background:s.backgroundColor,disabled:e.disabled===true,pressed:e.getAttribute('aria-pressed')};});
      const groups=[...stage.querySelectorAll('#mc335Periods,#v875-market-menu .v875-market-bar,#v932812RateNav .v932812-subtabs,#copom109Panel .cp180-year,#r144Periods .r144-period-grid,#mr887 .mr-seg,#monthlyIndicatorsV445 .monthly-indicators-tabs-v445,.econ-dash-range-v378,.fx-controls')].filter(vis).map(e=>({key:key(e),controls:[...e.querySelectorAll(':scope>button')].filter(vis).map(b=>controls.find(x=>x.text===t(b)&&x.x===Math.round(r(b).x))||{text:t(b),touch:Math.round(r(b).height)})}));
      const headings=[...stage.querySelectorAll('h2,h3,h4,[role=heading]')].filter(vis).slice(0,100).map(e=>({key:key(e),text:t(e),font:c(e).fontSize,weight:c(e).fontWeight,color:c(e).color}));
      const cards=[...stage.querySelectorAll('article,.rates-reference-v167,.savings-reference-v167,.monthly-comparison-chart-v580,#mr887,.fund-card-mobile,#focus115Panel,.fx-block')].filter(vis).slice(0,100).map(e=>({key:key(e),w:Math.round(r(e).width),radius:c(e).borderRadius,padding:c(e).padding,background:c(e).backgroundColor,border:c(e).borderTopWidth}));
      const status={catalog:root.dataset.r332CatalogData||null,ranking:!!document.querySelector('#rankingsSection[data-mr887]'),loading:[...document.querySelectorAll('#v93286Loading,#mr128Loading,#radarDesktopBootR11')].some(vis)};
      const frames=[...stage.querySelectorAll('iframe')].filter(vis).map(e=>{try{const d=e.contentDocument;return {id:e.id,ready:!!d?.querySelector('#widget'),legend:[...d?.querySelectorAll('.legend strong')||[]].map(x=>({text:x.textContent,color:d.defaultView.getComputedStyle(x).color}))};}catch(_){return{id:e.id,ready:false}}});
      const rgb=x=>x.match(/[\d.]+/g)?.slice(0,3).map(Number);
      const lum=x=>rgb(x)?.map(v=>{const a=v/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
      const meetingContrast=[...stage.querySelectorAll('#copom109Panel .r109-copom-card')].filter(vis).flatMap(card=>[...card.querySelectorAll('.r282-copom-date,.cp138-move,.cp138-kind,.cp138-rate')].filter(vis).map(e=>{const a=lum(c(e).color),b=lum(c(card).backgroundColor);return {text:t(e),ratio:Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*100)/100};}));
      const criticalContrast=[...stage.querySelectorAll('#mc105Count,#mc106CurrencySlot>span,#mobileCompareChoicesV9328105 button[data-mc105-key]:not(:disabled)>span,#focus115Panel tbody th button,#focus115Panel tbody tr>td:first-child button,#focus146Summary .f146-years,#iv57HistoryHeading h3,.econ-dash-card-head-v378 p,#copomCompactTitleV167')].filter(vis).map(e=>{
       let b=e,background='';while(b){const v=c(b).backgroundColor;if(v!=='rgba(0, 0, 0, 0)'&&v!=='transparent'){background=v;break;}b=b.parentElement;}
       const f=lum(c(e).color),bg=lum(background);return {text:t(e),ratio:Math.round((Math.max(f,bg)+.05)/(Math.min(f,bg)+.05)*100)/100,opacity:c(e).opacity};
      });
      const compareWrapper=document.querySelector('#monthlyIndicatorsV445');const compareSurface=compareWrapper&&root.dataset.v875Market==='comparar'&&vis(compareWrapper)?{color:c(compareWrapper).backgroundColor,image:c(compareWrapper).backgroundImage}:null;
      return {criticalContrast,compareSurface,meetingContrast,route:root.dataset.v875View,sub:root.dataset.v875Market,preset:root.dataset.radarPreset,viewport:innerWidth,overflow:root.scrollWidth-innerWidth,controls,groups,headings,cards,status,frames};
     }));
     await p.screenshot({path:dir+'/'+theme+'-'+path+'.png',fullPage:width===390&&theme==='classic',timeout:15000,animations:'disabled'});
     console.log('AUDIT '+JSON.stringify({width,theme,path,viewport:report.viewport,overflow:report.overflow,controls:report.controls.length,smallTargets:report.controls.filter(x=>!x.disabled&&x.touch<44).length,groups:report.groups.map(g=>({key:g.key,face:[...new Set(g.controls.map(x=>x.face))],font:[...new Set(g.controls.map(x=>x.font))]})),status:report.status,frames:report.frames}));
    }catch(err){report.error=String(err).slice(0,400);console.log('AUDIT_ERROR '+JSON.stringify(report));}
    if(!report.error){
      report.violations=[];
      if(report.overflow>1)report.violations.push('overflow '+report.overflow);
      for(const x of report.criticalContrast||[])if(!Number.isFinite(x.ratio)||x.ratio<4.5||Number(x.opacity)<.95)report.violations.push("market contrast "+x.text+" "+x.ratio+" "+x.opacity);
      if(report.compareSurface&&(report.compareSurface.color!=="rgba(0, 0, 0, 0)"||report.compareSurface.image!=="none"))report.violations.push("compare wrapper "+JSON.stringify(report.compareSurface));
      for(const x of report.meetingContrast||[])if(!Number.isFinite(x.ratio)||x.ratio<4.5)report.violations.push('meeting contrast '+x.text+' '+x.ratio);
      for(const group of report.groups){
       if(group.key==='mc335Periods')continue; // span face; audited separately via CSS
       for(const control of group.controls){
        if(control.touch!==44||control.face!==34||control.font!=='12px')
         report.violations.push(group.key+' '+control.text+' '+JSON.stringify({touch:control.touch,face:control.face,font:control.font}));
       }
      }
      for(const control of report.controls)if(!control.disabled&&control.touch<44&&(/fx-return-btn|r283-audit-link|fx165HistoryMore|iv59Help|r195-eligibility-btn|monthlyIndicatorsMoreV445/.test(control.key)))report.violations.push('target '+control.key+' '+control.touch);
      if(report.violations.length)console.log('AUDIT_VIOLATION '+JSON.stringify({theme,path,violations:report.violations}));
     }
     reports.push(report);
   }
  }catch(err){reports.push({width,theme,error:String(err).slice(0,500)});console.log('AUDIT_BOOT_ERROR '+theme+' '+err);}
  finally{fs.writeFileSync(dir+'/'+theme+'-page-errors.json',JSON.stringify([...new Set(errors)],null,2));await ctx.close();}
 }
 }finally{await browser.close();fs.writeFileSync(dir+'/report.json',JSON.stringify(reports,null,2));}
 const complete=reports.filter(r=>!r.error);console.log('AUDIT_TOTAL '+JSON.stringify({width,expected:presets.length*routes.length,complete:complete.length,failed:reports.length-complete.length,overflow:complete.filter(x=>x.overflow>1).length,loading:complete.filter(x=>x.status?.loading).length}));
 const violated=complete.filter(r=>r.violations?.length);
 console.log('AUDIT_GATE '+JSON.stringify({width,complete:complete.length,expected:presets.length*routes.length,violated:violated.length}));
 if(complete.length!==presets.length*routes.length||violated.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
