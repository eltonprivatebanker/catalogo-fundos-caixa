// Exporta a seleção visível, preservando data, estado e precisão decimal.
const P=['dia','mes','ano','12m'];
const labels={dia:'No dia',mes:'No mês',ano:'No ano','12m':'12 meses'};
export const WARNING='PUBLICAÇÃO PARCIAL — DADOS EM CONFERÊNCIA; NÃO UTILIZAR PARA CONTRATAÇÃO';
export const HEAD=['Uso','Ciclo conferido','Tela','SIART','CNPJ','Fundo','Categoria','Risco','Benchmark','Estratégia','Público','Investidor','Captação','Aplicação mínima (R$)','Taxa adm. (% a.a.)','Pagamento resgate','Período','Base','Referência','Estado','Comparável','Posição','Rentabilidade (%)','CDI intervalo (%)','% do CDI','Dias CDI','Cota publicada','Data cota publicada','Cota observada CVM','Data cota observada','Documentos oficiais (cadastro/conferência)'];
export function exportRows(view,commercial,{mode,ids,period,group,cycle}){
 if(!['Catálogo','Comparador','Rankings'].includes(mode)||!Array.isArray(ids))throw Error('Seleção inválida');
 const comps=mode==='Comparador'?Object.fromEntries(P.map(p=>[p,view.compare(ids,p)])):null;
 const ranks=mode==='Rankings'?new Map(view.ranking(period,group).fundos.map(r=>[r.siico,r])):null;
 if(ranks&&ids.some(id=>!ranks.has(id)))throw Error('Grupo de ranking divergente');
 const result=[];
 for(const [i,id] of ids.entries()){
  const f=view.getFund(id),m=commercial.get(id);if(!f||!m)throw Error('Fundo inválido');
  for(const p of mode==='Rankings'?[period]:P){
   const t=f.periodos[p],ok=comps?comps[p].comparavel:null,available=t.estado!=='indisponivel'&&ok!==false;
   const v=t.valor;
   result.push([WARNING,cycle,mode,f.siico,f.cnpj,f.nome,f.categoria,m.risco,m.benchmark,m.estrategia,m.publico.join(' | '),m.investidor,m.captacao,m.minimo,m.taxa,m.pagamento,labels[p],v.base||'',t.referencia||'',(t.retificacao_historica?'atualizado (retificação histórica)':t.estado==='simulado'?'atualizado (conferido)':t.estado),ok===null?'':ok?'Sim':'Não',ranks?i+1:null,available?v.retorno_pct:null,available?v.cdi_pct:null,available?v.percentual_cdi:null,available?v.dias_cdi:null,f.cota_publicada.valor,f.cota_publicada.data,f.cota_cvm_observada?.valor,f.cota_cvm_observada?.data,m.docs.filter(d=>d.url).map(d=>d.label+' ['+d.state+']: '+d.url).join(' | ')]);
  }
 }
 return [HEAD,...result];
}
// Strings de origem externa não podem ser interpretadas como fórmula.
// Campos financeiros preservam a precisão original no XLSX como texto decimal.
const decimals=new Set([13,14,22,23,24,26,28]);
const numeric=(v,i)=>typeof v==='number'&&Number.isFinite(v)||decimals.has(i)&&typeof v==='string'&&/^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v);
function csvCell(v,i,header){
 if(v==null)return '""';
 let s=String(v);
 if(!header&&numeric(v,i))s=s.replace('.',',');
 else if(/^[\s\u0000-\u001f]*[=+\-@]/.test(s)||(!header&&[3,4].includes(i)))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function csv(rows){return '\ufeff'+rows.map((r,j)=>r.map((v,i)=>csvCell(v,i,j===0)).join(';')).join('\r\n')+'\r\n';}
const esc=x=>String(x??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const enc=new TextEncoder(), xml=s=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s;
const table=Uint32Array.from({length:256},(_,i)=>{let x=i;for(let j=0;j<8;j++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x>>>0;});
const crc=b=>{let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
function zip(files){
 const chunks=[],central=[];let offset=0,size=0;
 for(const [name,content] of Object.entries(files)){
  const n=enc.encode(name),b=enc.encode(content),c=crc(b),a=new Uint8Array(30+n.length),v=new DataView(a.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);a.set(n,30);
  const h=new Uint8Array(46+n.length),w=new DataView(h.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint32(16,c,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);h.set(n,46);
  chunks.push(a,b);central.push(h);offset+=a.length+b.length;size+=h.length;
 }
 const e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);
 const all=new Uint8Array(offset+size+22);let p=0;for(const b of [...chunks,...central,e]){all.set(b,p);p+=b.length;}return all;
}
const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
export function xlsx(rows){
 const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/package/2006/relationships',od='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const cells=rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,i)=>{if(v==null)return '';const at=' r="'+col(i)+(j+1)+'"';return j&&typeof v==='number'&&Number.isFinite(v)?'<c'+at+'><v>'+v+'</v></c>':'<c'+at+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';}).join('')+'</row>').join('');
 return zip({
 '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
 '_rels/.rels':xml('<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+od+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
 'xl/workbook.xml':xml('<workbook xmlns="'+ns+'" xmlns:r="'+od+'"><sheets><sheet name="Homologação" sheetId="1" r:id="rId1"/></sheets></workbook>'),
 'xl/_rels/workbook.xml.rels':xml('<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+od+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
 'xl/worksheets/sheet1.xml':xml('<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="31" width="18" customWidth="1"/><col min="6" max="6" width="44" customWidth="1"/></cols><sheetData>'+cells+'</sheetData><autoFilter ref="A1:AE'+rows.length+'"/></worksheet>')
 });
}
export function printHtml(rows){
 const cols=[3,5,7,13,14,16,17,18,19,20,21,22,24];
 return '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Radar Fundos · Homologação</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px system-ui;color:#172431}h1{font-size:20px}table{width:100%;border-collapse:collapse}th,td{padding:5px;border-bottom:1px solid #ccc;text-align:left;overflow-wrap:anywhere}th{background:#f0f2f5}tr{break-inside:avoid}thead{display:table-header-group}button{padding:8px;margin-bottom:12px}@media print{button{display:none}}</style><h1>Radar Fundos · '+esc(rows[1]?.[2])+'</h1><p>'+WARNING+' · ciclo '+esc(rows[1]?.[1])+' · '+(rows.length-1)+' registros por período. Cadastro histórico; confirme condições.</p><button onclick="window.print()">Imprimir / salvar PDF</button><table><thead><tr>'+cols.map(c=>'<th>'+esc(rows[0][c])+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(1).map(r=>'<tr>'+cols.map(c=>'<td>'+esc(r[c])+'</td>').join('')+'</tr>').join('')+'</tbody></table></html>';
}
