/* ============================================================
   V842 — COMPARADOR · ROLAGEM HORIZONTAL ESTÁVEL
   Base funcional V826 preservada.
   - reset horizontal somente na abertura efetiva do comparador
   - mudanças internas/MutationObserver não devolvem scrollLeft para 0
   - resize preserva a posição horizontal escolhida pelo usuário

   V826 — COMPARADOR · TROFÉU ÚNICO EM IMAGEM
   - move o overlay diretamente para <body> e reforça o portal ao abrir
   - Esc fecha o comparador (ou fecha primeiro a busca rápida)
   - PDF usa uma janela de impressão dedicada, independente do CSS da página
   - Excel usa ExcelJS: abas Resumo e Comparação, estilos e impressão paisagem
   - fallback para XLSX simples/CSV se a biblioteca externa não estiver disponível
   ============================================================ */
(function comparadorV826(){
  'use strict';

  var TROPHY_V826_DATA='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAACUElEQVR42u2awUoDMRCG02HfordCxSo+iuDdZ/Hks/Qu+CjFKgrefA49FZbFbrPZyc4k+T7oqaWZmX/+ZDdJCAAAAAAAAAAAAAAAUDsrD0G8PN3+Wo398Py2alYAy8J7EUIovm08q6US6nfY8Lur641Z4T8/vkNsnDlcIjkKP9ZNnor/3/iXYtd2SmdpYevi9+MYOiEmVw1HyJLF7//uXPHX293h9LFyQko+ZgJoWnJY9KVFsMi/yzn4FIueK/Z6uzv8fL3fWT+aXlobUqejLnfgtXDKSXsRFu3ur7H4MfmlCiN0vm2eotn9rZNSF6H7bfMV+tYW0bBZa90/lvfUaQgHlOYAQAAEgAoFOLffY7UP1KQDhsWuvfghZNqMy+EEHKD47FsLGu9ELMK1rAExLuh3x5Qz2CXoxxPTxVquTxJAa+vBiwhacaTURXUKmuoCDyKM3QvK3f0hzLyYNedULDWJmKssqaLOiTt1VsiyCMdcYPK2g3opnhyXsmY7YEonjyUY+x9TLnLFukAjrjnN1Gl0ztzOiE3guN/8av+nxcKrPgVxIONgKyLXvZlaC68uQAtC5HB6UVPHcX8fLerN42sRubEXhAAIAAiAAIAACAAIgACAAAgACIAAgAAI4I7YLeZStqJDcHQeYHGA4+EoVVotvuW4rgSwLoL1+NJy8h7i4CmINQABoFUBvNyos4xDWk7ew/iLDj7lYlUpb93FOKCk4i8Zr1B827iF4tvGz2Mo7wEIADULUNLhiEX8UkMSJcctNSVD0wAAAAAAAAB45w/kcjTdpu9w+AAAAABJRU5ErkJggg==';

  var processedHeader=null, differencesOnly=false;
  function ux2Selected(){return typeof comparSet!=='undefined'?Array.from(comparSet.values()):[];}
  function ux2Doc(row){try{var d=v9276DocumentInfo(row).list;return d.find(x=>x.curto==='BC'&&['verified','registered'].includes(x.state))||d.find(x=>x.curto==='L'&&['verified','registered'].includes(x.state))||d.find(x=>x.curto==='BC'&&x.state==='candidate')||d.find(x=>x.curto==='L'&&x.state==='candidate')||null}catch(e){return null}}
  function ux2Meta(row){return {date:String(row?.['Data Rentabilidade Ref']||'—'),source:String(row?.['Fonte Financeira']||'Não informada'),doc:ux2Doc(row)}}
  var overlay = null;
  var table = null;
  var insights = null;
  var lastFocused = null;
  var overlayObserver = null;
  var tableObserver = null;
  var excelPromise = null;
  var xlsxPromise = null;
  var pdfPromise = null;
  var autoTablePromise = null;
  var refreshQueued = false;
  var portalObserver = null;
  var lastFundCountV822 = -1;
  var viewportResizeBoundV823 = false;
  var lastOpenStateV842 = null;

  function cleanText(value){
    return String(value == null ? '' : value)
      .replace(/[ⓘ↗↘]/g,'')
      .replace(/\s*×\s*$/g,'')
      .replace(/\s+/g,' ')
      .trim();
  }

  function stripDecorative(value){
    return cleanText(value)
      .replace(/[🏆🏅🥇]/g,'')
      .replace(/\s*↓\s*/g,' ')
      .replace(/\s+/g,' ')
      .trim();
  }

  function esc(value){
    return String(value == null ? '' : value)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#039;');
  }

  function isOpen(){
    return !!(overlay && overlay.classList.contains('open'));
  }

  function portalOverlay(){
    if(!overlay) return;
    if(overlay.parentElement !== document.body) document.body.appendChild(overlay);
  }

  function enforceViewportV823(){
    if(!overlay || !isOpen()) return;
    portalOverlay();

    var vw=Math.max(320,window.innerWidth||document.documentElement.clientWidth||0);
    var vh=Math.max(320,window.innerHeight||document.documentElement.clientHeight||0);
    var low=vh<=820;
    var padX=low?7:10;
    var padY=low?5:8;

    var os=overlay.style;
    os.setProperty('position','fixed','important');
    os.setProperty('top','0px','important');
    os.setProperty('right','auto','important');
    os.setProperty('bottom','auto','important');
    os.setProperty('left','0px','important');
    os.setProperty('width',vw+'px','important');
    os.setProperty('min-width',vw+'px','important');
    os.setProperty('max-width',vw+'px','important');
    os.setProperty('height',vh+'px','important');
    os.setProperty('min-height',vh+'px','important');
    os.setProperty('max-height',vh+'px','important');
    os.setProperty('margin','0','important');
    os.setProperty('padding',padY+'px '+padX+'px','important');
    os.setProperty('box-sizing','border-box','important');
    os.setProperty('display','flex','important');
    os.setProperty('align-items','flex-start','important');
    os.setProperty('justify-content','center','important');
    os.setProperty('transform','none','important');
    os.setProperty('translate','none','important');

    var panel=overlay.querySelector('.compar-panel');
    if(panel){
      var ps=panel.style;
      ps.setProperty('position','relative','important');
      ps.setProperty('top','auto','important');
      ps.setProperty('right','auto','important');
      ps.setProperty('bottom','auto','important');
      ps.setProperty('left','auto','important');
      ps.setProperty('width',(vw-(padX*2))+'px','important');
      ps.setProperty('min-width','0','important');
      ps.setProperty('max-width',(vw-(padX*2))+'px','important');
      ps.setProperty('height','auto','important');
      ps.setProperty('min-height','0','important');
      ps.setProperty('max-height',(vh-(padY*2))+'px','important');
      ps.setProperty('margin','0','important');
      ps.setProperty('transform','none','important');
      ps.setProperty('translate','none','important');
      ps.setProperty('box-sizing','border-box','important');
    }

    /*
      Se algum ancestral/engine ainda criar containing block deslocado,
      mede o retângulo real e compensa exatamente em pixels de viewport.
    */
    requestAnimationFrame(function(){
      if(!overlay || !isOpen()) return;
      os.setProperty('transform','none','important');
      var r=overlay.getBoundingClientRect();
      var dx=Math.abs(r.left)>0.5 ? -r.left : 0;
      var dy=Math.abs(r.top)>0.5 ? -r.top : 0;
      if(dx || dy){
        os.setProperty('transform','translate3d('+dx+'px,'+dy+'px,0)','important');
      }
    });
  }

  function bindViewportResizeV823(){
    if(viewportResizeBoundV823) return;
    viewportResizeBoundV823=true;
    window.addEventListener('resize',function(){
      if(isOpen()){
        /* V842: redimensionar a janela não deve devolver o usuário
           para o início horizontal da comparação. */
        enforceViewportV823();
      }
    },{passive:true});
  }

  function resetHorizontalScrollV822(force){
    if(!overlay) return;
    var scroller=overlay.querySelector('.compar-scroll');
    if(!scroller) return;
    var run=function(){
      if(force || scroller.scrollLeft!==0) scroller.scrollLeft=0;
    };
    run();
    requestAnimationFrame(run);
    setTimeout(run,20);
  }

  function fundCount(){
    if(!table)return 0;
    var row=table.querySelector('thead tr');
    return row?Array.from(row.children).filter(function(c){return c.classList.contains('ct-fundo');}).length:0;
  }

  function syncFundCount(){
    if(!overlay) return;
    var count = fundCount();
    if(!count){
      var el = document.getElementById('comparModalCountV724');
      count = el ? Number(cleanText(el.textContent)) || 0 : 0;
    }
    count=Math.max(0,Math.min(6,count));
    overlay.setAttribute('data-fund-count',String(count));

    /* V842: atualizar/adicionar/remover colunas não força scrollLeft=0.
       O reset horizontal acontece somente quando o comparador é aberto. */
    if(lastFundCountV822!==count){
      lastFundCountV822=count;
    }
  }

  function setBodyState(open){
    document.documentElement.classList.toggle('compar-v820-open',open);
    document.body.classList.toggle('compar-v820-open',open);
    document.documentElement.classList.remove('compar-v818-open');
    document.body.classList.remove('compar-v818-open');
  }

  function closeComparator(){
    if(typeof window.fecharComparador === 'function') window.fecharComparador();
    else if(overlay){
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden','true');
      setBodyState(false);
    }
  }

  function syncOpenState(){
    if(!overlay) return;

    var open=isOpen();
    var justOpened=(open && lastOpenStateV842!==true);

    if(open){
      portalOverlay();
      setBodyState(true);
      enforceViewportV823();
      syncFundCount();

      /* V842: uma nova comparação começa à esquerda uma única vez.
         Depois disso, a rolagem horizontal pertence ao usuário. */
      if(justOpened) resetHorizontalScrollV822(true);

      if(document.activeElement && !overlay.contains(document.activeElement)) lastFocused=document.activeElement;
    }else{
      setBodyState(false);
      if(lastFocused && lastFocused.isConnected){
        try{ lastFocused.focus({preventScroll:true}); }catch(_e){}
      }
      lastFocused=null;
    }

    lastOpenStateV842=open;
  }

  function removeOldExportUI(){
    if(!overlay) return;
    overlay.querySelectorAll('.compar-export-actions-v818,.compar-export-note-v818').forEach(function(el){ el.remove(); });
  }

  function injectExportButtons(){
    if(!overlay) return;
    var actions=overlay.querySelector('.compar-header-actions-v724');
    var close=document.getElementById('comparClose');
    if(!actions || !close || actions.querySelector('.compar-export-actions-v820')) return;

    var group=document.createElement('div');
    group.className='compar-export-actions-v820';
    group.setAttribute('role','group');
    group.setAttribute('aria-label','Exportar comparação');

    var pdf=document.createElement('button');
    pdf.type='button';
    pdf.className='compar-export-btn-v820';
    pdf.title='Imprimir ou salvar a comparação em PDF';
    pdf.setAttribute('aria-label','Gerar PDF da comparação');
    pdf.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20" width="13" height="13"><path fill="currentColor" d="M5 2h7l4 4v12H5z" opacity=".32"/><path fill="none" stroke="currentColor" stroke-width="1.5" d="M12 2v5h4M8 11h5M8 14h5"/></svg><span>PDF</span>';
    pdf.addEventListener('click',exportPDF);

    var excel=document.createElement('button');
    excel.type='button';
    excel.className='compar-export-btn-v820';
    excel.title='Baixar a comparação em Excel';
    excel.setAttribute('aria-label','Gerar Excel da comparação');
    excel.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 9v12M15 9v12"/></svg><span>Excel</span>';
    excel.addEventListener('click',function(){ exportExcel(excel); });

    group.appendChild(pdf); group.appendChild(excel);
    var clear=document.getElementById('comparClearUx');if(clear)clear.addEventListener('click',function(){if(typeof limparComparador==='function')limparComparador();closeComparator();});
    actions.insertBefore(group,document.getElementById('comparClearUx')||close);
  }

  function getSection(raw){
    var txt=String(raw||'').toUpperCase();
    var sections=['CUSTOS E ACESSO','RENTABILIDADE','LIQUIDEZ','FUNDO'];
    for(var i=0;i<sections.length;i++) if(txt.indexOf(sections[i])!==-1) return sections[i];
    return '';
  }

  function cleanIndicator(raw){
    var txt=stripDecorative(raw);
    ['CUSTOS E ACESSO','RENTABILIDADE','LIQUIDEZ','FUNDO'].forEach(function(s){
      txt=txt.replace(new RegExp('^'+s.replace(/ /g,'\\s*'),'i'),'');
    });
    return txt.replace(/\s+/g,' ').trim();
  }

  function fundNameFromCell(cell,index){
    if(!cell) return 'Fundo '+index;
    var preferred=cell.querySelector('.ct-fundo-doc-label-v755,.ct-fundo-nome,.compar-fund-name,.fund-name,h3,h4,strong');
    var txt=preferred ? stripDecorative(preferred.textContent) : stripDecorative(cell.innerText || cell.textContent);
    txt=txt.replace(/\s+(RF\s*REF\.|RF|MM)\s+C[ÓO]D\.\s*\d+.*$/i,'').trim();
    txt=txt.replace(/\s+C[ÓO]D\.\s*\d+.*$/i,'').trim();
    return txt || ('Fundo '+index);
  }

  function cellValue(cell){
    if(!cell) return '';
    var clone=cell.cloneNode(true);
    clone.querySelectorAll('button,svg,sup,.tooltip,.compar-remove,[data-remove],.ct-best-mark-v731,.comp-ux-best,.ct-help-v757,.ct-fundo-doc-open-v755').forEach(function(el){el.remove();});
    return stripDecorative(clone.innerText || clone.textContent);
  }

  function parseMetricNumber(value){
    var raw=String(value??'').trim().replace(/\u00a0/g,' ');
    var prazo=raw.match(/^D\+\s*0*(\d+)(?:\s*\([^)]*\))?$/i);
    if(prazo)return Number(prazo[1]);
    raw=raw.replace(/^R\$\s*/i,'').replace(/\s*%$/,'').trim();
    if(!/^[+-]?\d[\d.]*(?:,\d+)?$/.test(raw))return null;
    var n=Number(raw.replace(/\./g,'').replace(',','.'));
    return Number.isFinite(n)?n:null;
  }

  function normalizeMetricDisplay(value){
    return stripDecorative(value).replace(/\s+%/g,'%').replace(/\+\s+/g,'+').replace(/-\s+/g,'-').trim();
  }

  // D29.1: apresentação desktop do comparador após o render legado.
  // A identidade vem dos objetos selecionados; não se infere origem cadastral pelo número.
  function desktopD291Ux(){return desktopD29Ux()&&typeof d291DesktopPresentation==='function'&&d291DesktopPresentation()&&typeof d291ComparName==='function';}
  function d291CurrencyDisplay(value){
    var raw=String(value??'').trim().replace(/\u00a0/g,' ');
    if(!/^R\$\s*(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/.test(raw))return value;
    var n=Number(raw.replace(/^R\$\s*/,'').replace(/\./g,'').replace(',','.'));
    return Number.isFinite(n)?'R$ '+n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):value;
  }
  function syncD291Presentation(header){
    if(!desktopD291Ux()||!header)return false;
    var changed=false,selected=ux2Selected();
    function set(node,value){if(node&&value&&node.textContent!==value){node.textContent=value;changed=true;}}
    Array.from(header.querySelectorAll('th.ct-fundo')).forEach(function(th,i){
      var row=selected[i];if(!row)return;
      var name=th.querySelector('.ct-fundo-doc-label-v755')||th.querySelector('.ct-fundo-nome');
      if(name)set(name,d291ComparName(row['Fundo']));
      if(typeof comparCodeInfoV725==='function'){
        var code=comparCodeInfoV725(row);
        if(code?.value&&['SIART','SIICO'].includes(code.label)){
          var node=th.querySelector('.ct-fundo-code-v756');
          if(node){var prefix=th.hasAttribute('data-ct-clean-header')?'Cód.':code.label;set(node,prefix+' '+code.value);if(node.title!==code.label+' '+code.value)node.title=code.label+' '+code.value;}
        }
      }
    });
    table.querySelectorAll('tbody .ct-indicator-label-v757').forEach(function(label){
      Array.from(label.childNodes).forEach(function(node){if(node.nodeType!==3)return;var clean=node.nodeValue.replace(/\s*↓\s*/g,' ').trimEnd();if(clean!==node.nodeValue){node.nodeValue=clean;changed=true;}});
    });
    table.querySelectorAll('tbody .ct-cell-text-v728').forEach(function(node){
      if(!node.children.length)set(node,d291CurrencyDisplay(node.textContent));
    });
    return changed;
  }

  function findModelRow(model,rx){
    return model.rows.find(function(row){return rx.test(String(row.label||''));}) || null;
  }

  function metricWinner(model,row,mode,label){
    var values=row?row.values.map(parseMetricNumber):[];
    var valid=values.filter(function(v){return v!==null;});
    if(valid.length<2)return {label:label,value:'—',fund:'Dados insuficientes',fundIndex:-1,rowLabel:row?row.label:''};
    var best=mode==='min'?Math.min.apply(null,valid):Math.max.apply(null,valid);
    var indices=values.map(function(n,i){return n!==null&&n===best?i:-1;}).filter(function(i){return i>=0;});
    return {label:label,value:normalizeMetricDisplay(row.values[indices[0]]),fund:indices.length>1?'Empate entre '+indices.length+' fundos':model.funds[indices[0]],fundIndex:indices.length===1?indices[0]:-1,rowLabel:row.label};
  }

  function desktopD29Ux(){return typeof window.__rankingD29CdiRef==='function'&&matchMedia('(min-width:821px)').matches&&!matchMedia('(pointer:coarse) and (orientation:landscape) and (max-width:1024px) and (max-height:600px)').matches&&!document.documentElement.hasAttribute('data-mobile-foundation-v932860');}
  function fixedSummary(model){
    return [
      metricWinner(model,findModelRow(model,/^retorno em 12 meses$/i),'max','MAIOR RETORNO · 12M'),
      metricWinner(model,findModelRow(model,/^taxa de administra[cç][aã]o$/i),'min','MENOR TAXA ADM.'),
      desktopD29Ux()?metricWinner(model,findModelRow(model,/^aplica[cç][aã]o m[ií]nima$/i),'min','MENOR APLICAÇÃO MÍNIMA'):metricWinner(model,findModelRow(model,/^% do CDI em 12 meses$/i),'max','MAIOR % DO CDI · 12M')
    ];
  }

  function premiumSignature(model){
    return JSON.stringify({funds:model.funds,summary:model.summary,rows:model.rows.map(function(r){return [r.label].concat(r.values);})});
  }

  function renderPremiumInsights(model){
    if(!insights)return;
    var sig=premiumSignature(model);
    if(insights.dataset.v820Signature===sig&&insights.querySelector('.comp-ux-insights'))return;
    insights.dataset.v820Signature=sig;insights.hidden=false;insights.replaceChildren();
    var wrap=document.createElement('div');wrap.className='compar-insights-v731 comp-ux-insights';
    var top=document.createElement('div');top.className='comp-ux-insights-top';
    var title=document.createElement('strong');title.textContent='Destaques do comparativo';top.append(title);
    var label=document.createElement('label');label.className='comp-ux-toggle';
    var input=document.createElement('input');input.type='checkbox';input.checked=differencesOnly;input.id='comparDiffUx';input.addEventListener('change',function(){differencesOnly=input.checked;table.classList.toggle('comp-ux-differences',differencesOnly);});
    label.append(input,document.createTextNode('Mostrar apenas diferenças'));top.append(label);
    var grid=document.createElement('div');grid.className='compar-kpi-grid-v731 compar-kpi-grid-v820 comp-ux-grid';
    model.summary.forEach(function(item,i){
      var card=document.createElement('article');card.className='comp-ux-card '+(i===1||(i===2&&desktopD29Ux())?'comp-ux-fee':'comp-ux-return');
      var name=document.createElement('span');name.className='comp-ux-card-label';name.textContent=item.label;
      var val=document.createElement('strong');val.textContent=item.value;if(item.value.startsWith('-')&&i!==1)val.className='comp-ux-negative';
      var detail=document.createElement('div');detail.className='comp-ux-card-detail';var f=document.createElement('span');f.textContent=item.fund;detail.append(f);
      var cat=model.categories[item.fundIndex];if(cat){var badge=document.createElement('span');badge.className='comp-ux-cat';badge.textContent=cat;detail.append(badge);}
      card.append(name,val,detail);grid.append(card);
    });
    wrap.append(top,grid);insights.append(wrap);
  }

  function stripLegacyWinnerDecorations(){
    if(!table) return;
    Array.from(table.querySelectorAll('td,th')).forEach(function(cell){
      cell.classList.remove('compar-winner-soft-v820','compar-winner-valid-v821','compar-winner-trophy-v824','compar-winner-trophy-v825');
      cell.removeAttribute('data-trophy-v825');
      cell.removeAttribute('data-winner-v826');
      cell.removeAttribute('data-winner-tie-v826');
      if(cell.title==='Melhor valor entre os fundos selecionados') cell.removeAttribute('title');

      Array.from(cell.querySelectorAll('.compar-trophy-v824,.compar-trophy-v825')).forEach(function(el){el.remove();});
      Array.from(cell.querySelectorAll('*')).forEach(function(el){
        var before=String(el.textContent||'');
        if(/[🏆🏅🥇]/.test(before) && stripDecorative(before)==='') el.remove();
      });

      var walker=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
      var nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function(node){
        if(/[🏆🏅🥇]/.test(node.nodeValue||'')){
          node.nodeValue=(node.nodeValue||'').replace(/[🏆🏅🥇]/g,'').replace(/^\s+/, '');
        }
      });
    });
  }

  function comparableWinnerMap(model){
    var specs=[[/^taxa de administra[cç][aã]o$/i,'min'],[/^aplica[cç][aã]o m[ií]nima$/i,'min'],[/^retorno no m[eê]s$/i,'max'],[/^retorno no ano$/i,'max'],[/^retorno em 12 meses$/i,'max'],[/^% do CDI em 12 meses$/i,'max'],[/^convers[aã]o da cota$/i,'min'],[/^pagamento do resgate$/i,'min']];
    var map={};
    specs.forEach(function(spec){
      var row=findModelRow(model,spec[0]);if(!row)return;
      if(/convers|pagamento/i.test(row.label)){
        var units=row.values.filter(function(v){return parseMetricNumber(v)!==null;}).map(function(v){return String(v).match(/\(([^)]+)\)/)?.[1]?.toLowerCase().trim()||'';});
        if(new Set(units).size!==1||units[0]==='')return;
      }
      var nums=row.values.map(parseMetricNumber),valid=nums.filter(function(v){return v!==null;});
      if(valid.length<2||Math.max.apply(null,valid)===Math.min.apply(null,valid))return;
      var best=spec[1]==='min'?Math.min.apply(null,valid):Math.max.apply(null,valid);
      var indices=nums.map(function(v,i){return v!==null&&v===best?i:-1;}).filter(function(i){return i>=0;});
      map[row.label.toLowerCase()]={fundIndex:indices[0],fundIndices:indices,isTie:indices.length>1,rowLabel:row.label,mode:spec[1],bestNumber:best};
    });
    return map;
  }

  function applyComparableWinners(model){
    var winners=comparableWinnerMap(model);
    Array.from(table.querySelectorAll('tbody tr[data-comp-ux-label]')).forEach(function(tr){
      var w=winners[tr.dataset.compUxLabel.toLowerCase()];if(!w)return;
      w.fundIndices.forEach(function(i){var cell=tr.children[i+1];if(!cell)return;
        cell.classList.add('comp-ux-winning');
        var badge=document.createElement('span');badge.className='comp-ux-best';badge.textContent=w.isTie?'Melhor · empate':'Melhor';
        badge.title='Melhor valor neste critério entre os fundos comparados';
        var wrap=cell.querySelector('.ct-value-wrap-v757')||cell;wrap.append(badge);
      });
    });
  }

  function markSectionRows(){
    if(!table) return;
    Array.from(table.querySelectorAll('tr')).forEach(function(tr){
      var first=tr.children && tr.children[0];
      if(!first) return;
      var sec=getSection(cellValue(first));
      tr.classList.toggle('compar-section-row-v820',!!sec && cleanIndicator(cellValue(first))==='');
    });
  }

  function refreshPremiumPresentation(){
    if(!table||!isOpen())return;
    var header=table.querySelector('thead tr');
    if(!header)return;
    var presentationChanged=syncD291Presentation(header);
    if(header===processedHeader){if(presentationChanged&&desktopD291Ux())renderPremiumInsights(exportModel());return;}
    processedHeader=header;
    var model=exportModel(),n=model.funds.length;if(n<2)return;
    var hasAddColumn=n<6&&!desktopD29Ux();
    stripLegacyWinnerDecorations();
    table.querySelectorAll('.ct-best-mark-v731,.ct-best-trophy-v752,.ct-best-trophy-v757').forEach(function(x){x.remove()});
    table.querySelectorAll('.ct-best-v731').forEach(function(x){x.classList.remove('ct-best-v731')});
    var headers=Array.from(header.querySelectorAll('th.ct-fundo'));
    var selected=ux2Selected();
    function doc(row){if(!row||typeof v9276DocumentInfo!=='function')return null;try{var d=v9276DocumentInfo(row).list;return d.find(x=>x.curto==='BC'&&['verified','registered'].includes(x.state))||d.find(x=>x.curto==='L'&&['verified','registered'].includes(x.state))||d.find(x=>x.curto==='BC'&&x.state==='candidate')||d.find(x=>x.curto==='L'&&x.state==='candidate')||null}catch(e){return null}}
    // D50 — metadados sem duplicação no cabeçalho executivo desktop.
    var desktopHeader=desktopD29Ux()&&!overlay.hasAttribute('data-mc866-mobile')&&new URLSearchParams(location.search).get('financeiro')!=='anterior';
    var docs=headers.map(function(th,i){
      var remove=th.querySelector('.ct-remove');
      if(remove){
        if(!th.hasAttribute('data-ct-clean-header'))th.append(remove);
        if(desktopHeader)remove.type='button';
        remove.title='Remover fundo';
      }
      var a=th.querySelector('a.ct-fundo-doc-v755'),d=doc(selected[i]);
      if(a&&d){a.href=d.url;a.title=d.label+(d.state==='candidate'?' · link ainda não conferido':'');}
      if(a&&!d&&selected[i]){var span=document.createElement('span');span.className='ct-fundo-nome';span.textContent=model.funds[i];a.replaceWith(span);}
      if(selected[i]){
        var meta=ux2Meta(selected[i]),ref='Cota: '+meta.date+' · '+meta.source;
        th.dataset.ctFullName=selected[i]['Fundo']||model.funds[i];
        th.dataset.ctRef=ref;
        if(!desktopHeader&&!th.querySelector('.comp-ux-ref')){
          var line=document.createElement('small');line.className='comp-ux-ref';line.textContent=ref;th.append(line);
        }
      }
      return d||(!selected[i]&&a?{url:a.href,label:'Lâmina'}:null);
    });
    var body=table.tBodies[0],rows=Array.from(body.rows);
    rows.forEach(function(tr,idx){
      var item=model.rows[idx];if(!item)return;
      var group=tr.querySelector('.ct-group-label-v757');
      if(group){var sec=document.createElement('tr');sec.className='comp-ux-section';sec.dataset.compUxSection=group.textContent.trim();var cell=document.createElement('th');cell.scope='rowgroup';cell.colSpan=n+1+(hasAddColumn?1:0);cell.textContent=group.textContent;sec.append(cell);body.insertBefore(sec,tr);group.remove();}
      tr.dataset.compUxLabel=item.label;
      var norm=item.values.map(function(v){return normalizeMetricDisplay(v).replace(/D\+\s*0+(\d+)/gi,'D+$1').toLowerCase().trim();});
      tr.classList.toggle('comp-ux-equal',norm.length===n&&norm.every(v=>v===norm[0]));
      Array.from(tr.cells).slice(1).forEach(function(td,i){
        var value=td.querySelector('.ct-cell-text-v728');
        if(value&&!value.children.length)value.textContent=normalizeMetricDisplay(value.textContent).replace(/D\+\s*0+(\d+)/gi,'D+$1');
        if(item.label==='CNPJ'&&/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(item.values[i])){
          var copy=document.createElement('button');copy.type='button';copy.className='comp-ux-copy';copy.title='Copiar CNPJ';copy.setAttribute('aria-label','Copiar CNPJ '+item.values[i]);copy.innerHTML='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
          copy.addEventListener('click',async function(){try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(item.values[i]);else{var area=document.createElement('textarea');area.value=item.values[i];overlay.append(area);area.select();var ok=document.execCommand('copy');area.remove();if(!ok)throw Error('copy');}var old=copy.innerHTML;copy.textContent='Copiado!';setTimeout(()=>{copy.innerHTML=old},1100);}catch(e){copy.title='Não foi possível copiar';}});
          (td.querySelector('.ct-value-wrap-v757')||td).append(copy);
        }
      });
      if(hasAddColumn){var extra=document.createElement('td');extra.className='comp-ux-add-cell';extra.setAttribute('aria-hidden','true');tr.append(extra);}
    });
    if(hasAddColumn){
      var th=document.createElement('th');th.className='comp-ux-add-cell comp-ux-add-header';var btn=document.createElement('button');btn.type='button';btn.className='comp-ux-add-col';btn.innerHTML='<span aria-hidden="true">+</span><small>Adicionar</small>';btn.setAttribute('aria-label','Adicionar fundo');btn.addEventListener('click',function(){if(typeof comparQuickAddOpenV724==='function')comparQuickAddOpenV724();else document.getElementById('comparAddFundBtnV724')?.click();});th.append(btn);header.append(th);
    }
    var footer=table.createTFoot(),tr=footer.insertRow(),label=tr.insertCell();label.className='ct-campo';label.textContent='Documentos';
    docs.forEach(function(d){var cell=tr.insertCell();if(d){var a=document.createElement('a');a.className='comp-ux-doc';a.href=d.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir lâmina'+(!desktopHeader&&d.state==='candidate'?'*':'');a.title=d.state==='candidate'?'Link ainda não conferido automaticamente':d.label;cell.append(a)}else{cell.textContent='—';}});
    if(hasAddColumn){var empty=tr.insertCell();empty.className='comp-ux-add-cell';}
    var cols=document.createElement('colgroup');var indicator=document.createElement('col');indicator.style.width='220px';cols.append(indicator);for(var ci=0;ci<n;ci++)cols.append(document.createElement('col'));if(hasAddColumn){var addCol=document.createElement('col');addCol.style.width='108px';cols.append(addCol);}table.prepend(cols);
    table.classList.toggle('comp-ux-differences',differencesOnly);
    table.style.setProperty('width','100%','important');table.style.setProperty('max-width','none','important');table.style.setProperty('min-width',Math.max(720,220+n*205+(hasAddColumn?108:0))+'px','important');table.style.setProperty('table-layout','fixed','important');
    renderPremiumInsights(model);applyComparableWinners(model);
    syncFundCount();
  }

  function queueRefresh(){
    if(refreshQueued) return;
    refreshQueued=true;
    requestAnimationFrame(function(){refreshQueued=false;refreshPremiumPresentation();});
  }

  function exportModel(){
    var model={generated:new Date(),funds:[],categories:[],metadata:[],summary:[],rows:[]};
    if(!table)return model;
    var header=table.querySelector('thead tr');
    var selected=desktopD291Ux()?ux2Selected():[];
    if(header)Array.from(header.querySelectorAll('th.ct-fundo')).forEach(function(cell,i){var name=selected[i]?d291ComparName(selected[i]['Fundo']):fundNameFromCell(cell,i+1);model.funds.push(name||fundNameFromCell(cell,i+1));model.categories.push(cell.querySelector('.ct-fundo-cat')?.textContent.trim()||'');});
    var section='';
    Array.from(table.querySelectorAll('tbody tr')).forEach(function(tr){
      if(tr.dataset.compUxSection){section=tr.dataset.compUxSection;return;}
      var cells=Array.from(tr.children);if(!cells.length)return;
      var group=cells[0].querySelector('.ct-group-label-v757');if(group)section=group.textContent.trim();
      var label=tr.dataset.compUxLabel||cleanIndicator(cellValue(cells[0]));if(!label)return;
      model.rows.push({section:section,label:label,values:cells.slice(1,model.funds.length+1).map(function(c){var value=normalizeMetricDisplay(cellValue(c)).replace(/D\+\s*0+(\d+)/gi,'D+$1');return desktopD291Ux()?d291CurrencyDisplay(value):value;})});
    });
    model.metadata=ux2Selected().slice(0,model.funds.length).map(ux2Meta);model.summary=fixedSummary(model);return model;
  }

  function printableValueClass(value){
    var t=String(value||'').trim();
    if(/^\+/.test(t)) return 'pos';
    if(/^-/.test(t)) return 'neg';
    return '';
  }

  function buildPrintHTML(model){
    var printWinners=comparableWinnerMap(model);
    var sections='';
    var current='';
    model.rows.forEach(function(row){
      if(row.section && row.section!==current){
        current=row.section;
        sections+='<tr class="section"><td colspan="'+(model.funds.length+1)+'">'+esc(current)+'</td></tr>';
      }
      var win=printWinners[String(row.label||'').toLowerCase()];
      sections+='<tr><th>'+esc(row.label)+'</th>'+row.values.map(function(v,i){
        var trophy=win && (win.fundIndices||[win.fundIndex]).indexOf(i)>=0 ? 'winner' : '';
        return '<td class="'+printableValueClass(v)+(trophy?' winner':'')+'">'+esc(v)+'</td>';
      }).join('')+'</tr>';
    });
    sections+='<tr><th>Referência da cota</th>'+model.funds.map((_,i)=>'<td>'+esc(model.metadata[i]?.date||'—')+'</td>').join('')+'</tr><tr><th>Fonte financeira</th>'+model.funds.map((_,i)=>'<td>'+esc(model.metadata[i]?.source||'—')+'</td>').join('')+'</tr><tr><th>Documentos</th>'+model.funds.map((_,i)=>{var d=model.metadata[i]?.doc;return '<td>'+(d?'<a href="'+esc(d.url)+'">Abrir lâmina'+(d.state==='candidate'?'*':'')+'</a>':'—')+'</td>'}).join('')+'</tr>';
    var cards=model.summary.map(function(x){
      return '<div class="card"><span>'+esc(x.label)+'</span><strong>'+esc(x.value)+'</strong><small>'+esc(x.fund)+'</small></div>';
    }).join('');
    var generated=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(model.generated);
    return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comparativo de fundos</title><style>'+ 
      '@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{margin:0;color:#172033;font:9pt Arial,sans-serif;background:#fff}'+
      'header{display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:4mm;border-bottom:1.4px solid #b9c1cf}h1{margin:0;font-size:18pt;color:#111827}header p{margin:1mm 0 0;color:#667085}'+
      '.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:4mm 0}.card{border:1px solid #d7dce5;border-radius:2mm;padding:3mm;background:#f8fafc;break-inside:avoid}.card span{display:block;color:#667085;font-size:7.5pt;font-weight:700;text-transform:uppercase}.card strong{display:inline-block;margin-top:1mm;font-size:13pt;color:#111827}.card small{margin-left:2mm;color:#475467}'+
      'table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7.6pt}thead{display:table-header-group}tr{break-inside:avoid}th,td{border:1px solid #d7dce5;padding:1.8mm 1.7mm;vertical-align:middle;overflow-wrap:anywhere}thead th{background:#172033;color:#fff;font-weight:700}thead th:first-child{width:20%}tbody th{text-align:left;background:#f6f7f9;color:#344054}.section td{padding:1.2mm 1.7mm;background:#ece8df;color:#8a641c;font-weight:700;font-size:7pt;letter-spacing:.06em} .winner{background:#fcf9f2;font-weight:700}.pos{color:#047857;font-weight:700}.neg{color:#be123c;font-weight:700}'+
      'footer{margin-top:4mm;padding-top:2.5mm;border-top:1px solid #d7dce5;color:#667085;font-size:7pt;line-height:1.35}'+
      '</style></head><body><header><div><h1>Comparativo de fundos</h1><p>Catálogo de Fundos CAIXA</p></div><div>Gerado em '+esc(generated)+'</div></header>'+
      (cards?'<section class="summary">'+cards+'</section>':'')+
      '<table><thead><tr><th>Indicador</th>'+model.funds.map(function(f){return '<th>'+esc(f)+'</th>';}).join('')+'</tr></thead><tbody>'+sections+'</tbody></table>'+
      '<footer>LABORATÓRIO · Dados experimentais não homologados; não utilizar para contratação. Datas de referência podem diferir. Realce dourado: melhor valor no critério. * Lâmina ainda não conferida automaticamente.</footer></body></html>';
  }

  function loadJsPDF(){
    if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if(pdfPromise) return pdfPromise;
    pdfPromise=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
      s.async=true;
      s.onload=function(){window.jspdf&&window.jspdf.jsPDF?resolve(window.jspdf.jsPDF):reject(new Error('jsPDF indisponível'));};
      s.onerror=reject;document.head.appendChild(s);
    });
    return pdfPromise;
  }

  function loadAutoTable(){
    if(window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable) return Promise.resolve(true);
    if(autoTablePromise) return autoTablePromise;
    autoTablePromise=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js';
      s.async=true;
      s.onload=function(){resolve(true);};s.onerror=reject;document.head.appendChild(s);
    });
    return autoTablePromise;
  }

  function directPDF(model,JsPDF){
    var pdfWinners=comparableWinnerMap(model);
    var doc=new JsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
    doc.setProperties({title:'Comparativo de fundos',subject:'Comparação de fundos selecionados',creator:'Catálogo de Fundos CAIXA'});
    var W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),margin=10;
    var generated=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(model.generated);
    doc.setTextColor(23,32,51);doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text('Comparativo de fundos',margin,13);
    doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(102,112,133);doc.text('Catálogo de Fundos CAIXA',margin,18);doc.text('Gerado em '+generated,W-margin,18,{align:'right'});
    doc.setDrawColor(201,151,58);doc.line(margin,21,W-margin,21);

    var cardGap=4,cardY=25,cardH=23,cardW=(W-margin*2-cardGap*2)/3;
    model.summary.forEach(function(item,i){
      var x=margin+i*(cardW+cardGap);doc.setFillColor(248,250,252);doc.setDrawColor(215,220,229);doc.roundedRect(x,cardY,cardW,cardH,2,2,'FD');
      doc.setFont('helvetica','bold');doc.setFontSize(7);doc.setTextColor(102,112,133);doc.text(item.label,x+3,cardY+4.5);
      doc.setFontSize(15);doc.setTextColor(i===1?145:4,i===1?99:120,i===1?20:87);if(String(item.value).startsWith('-'))doc.setTextColor(190,18,60);doc.text(item.value,x+3,cardY+11.5);
      doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(71,84,103);var fund=doc.splitTextToSize(item.fund,cardW-6);doc.text(fund.slice(0,2),x+3,cardY+16.4);
    });

    var body=[],sectionRows={};
    var current='';
    model.rows.forEach(function(row){
      if(row.section && row.section!==current){current=row.section;sectionRows[body.length]=true;body.push([current].concat(model.funds.map(function(){return '';})));}
      body.push([row.label].concat(row.values.map(normalizeMetricDisplay)));
    });
    body.push(['Referência da cota'].concat(model.funds.map((_,i)=>model.metadata[i]?.date||'—')));body.push(['Fonte financeira'].concat(model.funds.map((_,i)=>model.metadata[i]?.source||'—')));body.push(['Documentos'].concat(model.funds.map((_,i)=>model.metadata[i]?.doc?'Abrir lâmina'+(model.metadata[i].doc.state==='candidate'?'*':''):'—')));
    var usable=W-margin*2,indicatorW=42,fundW=Math.max(27,(usable-indicatorW)/Math.max(1,model.funds.length));
    var colStyles={0:{cellWidth:indicatorW}};for(var c=1;c<=model.funds.length;c++) colStyles[c]={cellWidth:fundW};
    var fontSize=model.funds.length>=5?7.7:(model.funds.length===4?8.2:9);
    doc.autoTable({
      startY:52,margin:{left:margin,right:margin,top:10,bottom:19},
      head:[['Indicador'].concat(model.funds)],body:body,
      theme:'grid',styles:{font:'helvetica',fontSize:fontSize,cellPadding:1.85,valign:'middle',lineColor:[222,226,234],lineWidth:.18,textColor:[52,64,84],overflow:'linebreak'},
      headStyles:{fillColor:[15,23,42],textColor:[255,255,255],fontStyle:'bold',halign:'center',cellPadding:2.2},
      columnStyles:colStyles,
      didParseCell:function(data){
        if(data.section!=='body') return;
        if(sectionRows[data.row.index]){
          data.cell.styles.fillColor=[245,239,226];data.cell.styles.textColor=[126,91,25];data.cell.styles.fontStyle='bold';
          if(data.column.index>0) data.cell.text=[''];
          return;
        }
        if(data.column.index===0){data.cell.styles.fillColor=[248,250,252];data.cell.styles.fontStyle='bold';}
        if(String(data.row.raw?.[0])==='Documentos'&&data.column.index>0){data.cell.styles.textColor=[126,91,25];data.cell.styles.fontStyle='bold';}
        var txt=String(data.cell.raw||'').trim();if(/^\+/.test(txt)) data.cell.styles.textColor=[4,120,87];if(/^-/.test(txt)) data.cell.styles.textColor=[190,18,60];
        if(data.column.index>0){
          var rowLabel=String(data.row.raw && data.row.raw[0] || '').trim().toLowerCase();
          var win=pdfWinners[rowLabel];
          if(win && (win.fundIndices||[win.fundIndex]).indexOf(data.column.index-1)>=0){
            data.cell.styles.fillColor=[252,249,242];
            data.cell.styles.fontStyle='bold';
            data.cell.styles.cellPadding=1.85;
          }
        }
      },
      didDrawCell:function(data){
        if(data.section!=='body'||data.column.index<=0)return;
        if(String(data.row.raw?.[0])==='Documentos'){
          var link=model.metadata[data.column.index-1]?.doc;
          if(link){doc.setTextColor(126,91,25);doc.link(data.cell.x,data.cell.y,data.cell.width,data.cell.height,{url:link.url});}
        }
      },
      didDrawPage:function(data){
        doc.setDrawColor(220,224,232);doc.line(margin,H-15,W-margin,H-15);doc.setFont('helvetica','normal');doc.setFontSize(6.3);doc.setTextColor(102,112,133);
        doc.text('LABORATÓRIO · dados experimentais não homologados; não utilizar para contratação. Datas de referência podem diferir.',margin,H-12);
        doc.text('Realce dourado: melhor valor no critério (pode haver empate parcial). * Lâmina ainda não conferida automaticamente.',margin,H-6);
        doc.text('Gerado pelo Catálogo de Fundos CAIXA · Página '+doc.internal.getNumberOfPages(),W-margin,H-3,{align:'right'});
      }
    });
    doc.save('comparativo-fundos-'+fileStamp()+'.pdf');
  }

  function fallbackPrint(model){
    var win=window.open('','_blank','width=1280,height=800');
    if(!win){alert('O navegador bloqueou a janela de impressão. Permita pop-ups para gerar o PDF.');return;}
    win.document.open();win.document.write(buildPrintHTML(model));win.document.close();win.focus();setTimeout(function(){try{win.print();}catch(_e){}},250);
  }

  function exportPDF(ev){
    if(!table) return;
    var button=ev && ev.currentTarget,original=button?button.innerHTML:'';
    if(button){button.disabled=true;button.textContent='Gerando…';}
    var model=exportModel();
    loadJsPDF().then(function(JsPDF){return loadAutoTable().then(function(){directPDF(model,JsPDF);});})
      .catch(function(){fallbackPrint(model);})
      .finally(function(){if(button){button.disabled=false;button.innerHTML=original;}});
  }

  function fileStamp(){
    var d=new Date(); function p(n){return String(n).padStart(2,'0');}
    return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes());
  }

  function loadExcelJS(){
    if(window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if(excelPromise) return excelPromise;
    excelPromise=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
      s.async=true;
      s.onload=function(){window.ExcelJS?resolve(window.ExcelJS):reject(new Error('ExcelJS indisponível'));};
      s.onerror=reject;
      document.head.appendChild(s);
    });
    return excelPromise;
  }

  function loadSheetJS(){
    if(window.XLSX) return Promise.resolve(window.XLSX);
    if(xlsxPromise) return xlsxPromise;
    xlsxPromise=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
      s.async=true;
      s.onload=function(){window.XLSX?resolve(window.XLSX):reject(new Error('XLSX indisponível'));};
      s.onerror=reject;
      document.head.appendChild(s);
    });
    return xlsxPromise;
  }

  function parsePercent(value){
    var t=String(value||'').replace(/\s/g,'');
    if(!/%$/.test(t)) return null;
    var n=Number(t.replace('%','').replace(/\./g,'').replace(',','.'));
    return Number.isFinite(n)?n/100:null;
  }

  function parseBRL(value){
    var t=String(value||'').trim();
    if(!/^R\$/.test(t)) return null;
    var n=Number(t.replace(/^R\$\s*/,'').replace(/\./g,'').replace(',','.'));
    return Number.isFinite(n)?n:null;
  }

  function excelCellValue(label,value){
    var pct=parsePercent(value);
    if(pct!=null && /(retorno|taxa|% do cdi)/i.test(label)) return {value:pct,numFmt:/% do cdi/i.test(label)?'0%':'+0.00%;-0.00%;0.00%'};
    var brl=parseBRL(value);
    if(brl!=null) return {value:brl,numFmt:'"R$" #,##0.00'};
    return {value:String(value||'')};
  }

  function downloadBlob(blob,name){
    var url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},1500);
  }

  function buildExcelProfessional(ExcelJS,model){
    var wb=new ExcelJS.Workbook();
    wb.creator='Catálogo de Fundos CAIXA';wb.created=model.generated;wb.subject='Comparativo de fundos';
    var trophyImageV826=null;
    try{trophyImageV826=wb.addImage({base64:TROPHY_V826_DATA,extension:'png'});}catch(e){}
    var navy='172033',navy2='0F172A',gold='C9973A',goldLight='F5EDDC',light='F7F9FC',grid='D6DBE5',green='047857',red='BE123C',gray='667085',white='FFFFFF';

    var sum=wb.addWorksheet('Resumo',{views:[{showGridLines:false}]});
    ['A','B','C','D','E','F'].forEach(function(col){sum.getColumn(col).width=20;});
    sum.mergeCells('A1:F1');sum.getCell('A1').value='Comparativo de fundos';sum.getCell('A1').font={bold:true,size:18,color:{argb:'FF'+white}};sum.getCell('A1').fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+navy}};sum.getCell('A1').alignment={vertical:'middle'};sum.getRow(1).height=29;
    sum.mergeCells('A2:F2');sum.getCell('A2').value='Catálogo de Fundos CAIXA  ·  Gerado em '+new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(model.generated);sum.getCell('A2').font={color:{argb:'FF'+gray},size:9};sum.getRow(2).height=18;
    var cardPairs=[[1,2],[3,4],[5,6]];
    model.summary.forEach(function(item,i){
      var a=cardPairs[i][0],b=cardPairs[i][1];sum.mergeCells(4,a,4,b);sum.mergeCells(5,a,5,b);sum.mergeCells(6,a,6,b);
      var c1=sum.getCell(4,a),c2=sum.getCell(5,a),c3=sum.getCell(6,a);
      c1.value=item.label;c2.value=item.value;c3.value=item.fund;
      [c1,c2,c3].forEach(function(c){c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+light}};c.border={left:{style:'thin',color:{argb:'FF'+grid}},right:{style:'thin',color:{argb:'FF'+grid}}};});
      c1.border.top={style:'thin',color:{argb:'FF'+grid}};c3.border.bottom={style:'thin',color:{argb:'FF'+grid}};
      c1.font={bold:true,size:8,color:{argb:'FF'+gray}};c2.font={bold:true,size:14,color:{argb:'FF'+navy2}};c3.font={bold:true,size:8,color:{argb:'FF475467'}};
      c1.alignment={vertical:'middle'};c2.alignment={vertical:'middle'};c3.alignment={vertical:'top',wrapText:true};
    });
    sum.getRow(4).height=18;sum.getRow(5).height=24;sum.getRow(6).height=26;
    sum.mergeCells('A8:F8');sum.getCell('A8').value='Gerado pelo Catálogo de Fundos CAIXA · Dados para fins informativos e comparativos. Consulte os documentos oficiais do fundo antes da contratação.';sum.getCell('A8').font={italic:true,color:{argb:'FF'+gray},size:9};sum.getCell('A8').alignment={wrapText:true};
    sum.mergeCells('A10:F10');sum.getCell('A10').value='Observações do atendimento';sum.getCell('A10').font={bold:true,color:{argb:'FF'+navy2}};
    sum.mergeCells('A11:F14');sum.getCell('A11').value='';sum.getCell('A11').alignment={vertical:'top',wrapText:true};sum.getCell('A11').border={top:{style:'thin',color:{argb:'FF'+grid}},bottom:{style:'thin',color:{argb:'FF'+grid}},left:{style:'thin',color:{argb:'FF'+grid}},right:{style:'thin',color:{argb:'FF'+grid}}};
    sum.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:1,margins:{left:.3,right:.3,top:.45,bottom:.45,header:.2,footer:.2}};
    sum.headerFooter={oddFooter:'&LComparativo de fundos&C&P de &N&R'+new Intl.DateTimeFormat('pt-BR').format(model.generated)};

    var ws=wb.addWorksheet('Comparação',{views:[{state:'frozen',xSplit:1,ySplit:4,showGridLines:false}]});
    var comparableWinners=comparableWinnerMap(model);
    ws.mergeCells(1,1,1,model.funds.length+1);ws.getCell(1,1).value='Comparativo de fundos';ws.getCell(1,1).font={bold:true,size:16,color:{argb:'FF'+white}};ws.getCell(1,1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+navy}};ws.getCell(1,1).alignment={vertical:'middle'};ws.getRow(1).height=27;
    ws.mergeCells(2,1,2,model.funds.length+1);ws.getCell(2,1).value='Gerado em '+new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(model.generated);ws.getCell(2,1).font={color:{argb:'FF'+gray},size:9};
    var head=ws.addRow([]); // row 3 spacer
    var headerRow=ws.addRow(['Indicador'].concat(model.funds));headerRow.height=27;
    headerRow.eachCell(function(cell){cell.font={bold:true,color:{argb:'FF'+white}};cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+navy2}};cell.alignment={vertical:'middle',wrapText:true};cell.border={bottom:{style:'medium',color:{argb:'FF'+gold}}};});
    var current='';
    model.rows.forEach(function(row){
      if(row.section && row.section!==current){current=row.section;var sr=ws.addRow([current]);ws.mergeCells(sr.number,1,sr.number,model.funds.length+1);sr.getCell(1).font={bold:true,color:{argb:'FF8A641C'},size:9};sr.getCell(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+goldLight}};sr.height=18;}
      var values=[row.label],formats=[null];row.values.forEach(function(v){var x=excelCellValue(row.label,v);values.push(x.value);formats.push(x.numFmt||null);});
      var er=ws.addRow(values);er.getCell(1).font={bold:true,color:{argb:'FF344054'}};er.getCell(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF'+light}};
      er.eachCell(function(cell,c){cell.border={bottom:{style:'thin',color:{argb:'FF'+grid}}};cell.alignment={vertical:'middle',wrapText:true};if(formats[c-1])cell.numFmt=formats[c-1];if(c>1&&typeof cell.value==='number')cell.font={bold:true,color:{argb:'FF'+(cell.value<0?red:(cell.value>0?green:'344054'))}};});
      var win=comparableWinners[String(row.label||'').toLowerCase()];
      if(win && win.fundIndex>=0){
        (win.fundIndices||[win.fundIndex]).forEach(function(idx){
          var wc=er.getCell(idx+2);
          wc.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF9F5EC'}};
          wc.border={left:{style:'medium',color:{argb:'FF'+gold}},bottom:{style:'thin',color:{argb:'FF'+grid}}};
          wc.font=Object.assign({},wc.font||{},{bold:true});
          wc.note=win.isTie?'Melhor valor nesta métrica · empate entre os fundos selecionados':'Melhor valor nesta métrica entre os fundos selecionados';
          // Mantém o valor original e seu formato numérico. O troféu é uma imagem ancorada.
          wc.alignment=Object.assign({},wc.alignment||{},{vertical:'middle',wrapText:true,indent:2});
          if(trophyImageV826!=null){
            try{
              ws.addImage(trophyImageV826,{
                tl:{col:idx+1.08,row:er.number-1+0.17},
                ext:{width:12,height:12},
                editAs:'oneCell'
              });
            }catch(e){}
          }
        });
      }
    });
    ws.getColumn(1).width=27;for(var c=2;c<=model.funds.length+1;c++)ws.getColumn(c).width=Math.max(23,Math.min(35,(model.funds[c-2]||'').length+7));
    ws.autoFilter={from:{row:4,column:1},to:{row:4,column:model.funds.length+1}};ws.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.25,right:.25,top:.4,bottom:.4,header:.2,footer:.2},printTitlesRow:'1:4'};
    ws.headerFooter={oddFooter:'&LComparativo de fundos&C&P de &N&R'+new Intl.DateTimeFormat('pt-BR').format(model.generated)};ws.properties.defaultRowHeight=19;
    return wb.xlsx.writeBuffer().then(function(buf){downloadBlob(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'comparativo-fundos-'+fileStamp()+'.xlsx');});
  }

  function fallbackSimpleExcel(model){
    return loadSheetJS().then(function(XLSX){
      var winners=comparableWinnerMap(model);
      var rows=[['Indicador'].concat(model.funds)];
      var current='';
      model.rows.forEach(function(r){
        if(r.section && r.section!==current){current=r.section;rows.push([current]);}
        var win=winners[String(r.label||'').toLowerCase()];
        var vals=r.values.map(function(v,i){
          return win && (win.fundIndices||[win.fundIndex]).indexOf(i)>=0 ? '🏆 '+normalizeMetricDisplay(v) : v;
        });
        rows.push([r.label].concat(vals));
      });
      var ws=XLSX.utils.aoa_to_sheet(rows); ws['!cols']=[{wch:30}].concat(model.funds.map(function(){return {wch:28};}));
      var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Comparação'); XLSX.writeFile(wb,'comparativo-fundos-'+fileStamp()+'.xlsx');
    });
  }

  function fallbackCSV(model){
    var rows=[['Indicador'].concat(model.funds)];
    model.rows.forEach(function(r){rows.push([r.label].concat(r.values));});
    var csv='\ufeff'+rows.map(function(row){return row.map(function(v){return '"'+String(v||'').replace(/"/g,'""')+'"';}).join(';');}).join('\r\n');
    downloadBlob(new Blob([csv],{type:'text/csv;charset=utf-8;'}),'comparativo-fundos-'+fileStamp()+'.csv');
  }

  function exportExcel(button){
    if(!table) return;
    var model=exportModel(),original=button.innerHTML;
    button.disabled=true; button.textContent='Gerando…';
    loadExcelJS().then(function(ExcelJS){return buildExcelProfessional(ExcelJS,model);})
      .catch(function(){return fallbackSimpleExcel(model).catch(function(){fallbackCSV(model);});})
      .finally(function(){button.disabled=false;button.innerHTML=original;});
  }

  function onKeydown(ev){
    if(ev.key!=='Escape' || !isOpen()) return;
    var quick=document.getElementById('comparQuickAddV724');
    if(quick && !quick.hidden){
      var b=document.getElementById('comparQuickAddCloseV724');
      if(b){ev.preventDefault();b.click();return;}
    }
    ev.preventDefault(); closeComparator();
  }

  function bindObservers(){
    if(!overlay) return;
    overlayObserver=new MutationObserver(function(mutations){
      /* V842: com subtree:true, mudanças de classe nos filhos também chegavam
         aqui e chamavam syncOpenState(), que zerava a rolagem horizontal.
         Agora somente uma mudança de classe do próprio overlay sincroniza
         o estado de abertura/fechamento. */
      var overlayClassChanged=mutations.some(function(m){
        return m.type==='attributes' &&
               m.attributeName==='class' &&
               m.target===overlay;
      });
      if(overlayClassChanged) syncOpenState();
      syncFundCount();
      queueRefresh();
    });
    overlayObserver.observe(overlay,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
    if(table){tableObserver=new MutationObserver(function(){syncFundCount();queueRefresh();});tableObserver.observe(table,{childList:true,subtree:true,characterData:true});}
  }

  function wrapLegacyOpen(){
    if(typeof window.abrirComparador==='function' && !window.abrirComparador.__v820Wrapped){
      var originalOpen=window.abrirComparador;
      var wrapped=function(){
        portalOverlay();
        var previous=fundCount();var quick=document.getElementById('comparQuickAddV724');var wasQuick=quick&&!quick.hidden;var result=originalOpen.apply(this,arguments);if(wasQuick&&fundCount()>previous&&typeof comparQuickAddCloseV724==='function'){comparQuickAddCloseV724();document.getElementById('comparAddFundBtnV724')?.focus({preventScroll:true});}
        portalOverlay();
        requestAnimationFrame(function(){portalOverlay();enforceViewportV823();syncOpenState();queueRefresh();});
        setTimeout(function(){portalOverlay();enforceViewportV823();syncOpenState();queueRefresh();},30);
        setTimeout(function(){enforceViewportV823();},120);
        return result;
      };
      wrapped.__v820Wrapped=true;window.abrirComparador=wrapped;
    }
  }

  function bindPortalObserver(){
    if(portalObserver || !document.body) return;
    portalObserver=new MutationObserver(function(){
      if(overlay && overlay.parentElement!==document.body) portalOverlay();
      if(isOpen()) enforceViewportV823();
    });
    portalObserver.observe(document.body,{childList:true,subtree:true});
  }

  function init(){
    if(window.matchMedia && window.matchMedia('(max-width:768px)').matches) return;
    overlay=document.getElementById('comparOverlay'); table=document.getElementById('comparTable'); insights=document.getElementById('comparInsightsV728');
    if(!overlay) return;
    portalOverlay();
    requestAnimationFrame(portalOverlay);
    setTimeout(portalOverlay,30);
    setTimeout(portalOverlay,120);
    if(overlay.dataset.v826Bound==='1') return;
    overlay.dataset.v826Bound='1';
    removeOldExportUI(); injectExportButtons(); wrapLegacyOpen(); bindPortalObserver(); bindViewportResizeV823(); syncFundCount(); syncOpenState(); bindObservers(); queueRefresh();
    if(isOpen()) enforceViewportV823();
    document.addEventListener('keydown',onKeydown,true);
  }

  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
