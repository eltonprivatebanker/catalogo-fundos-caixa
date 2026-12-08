
(function(root){
"use strict";
const digits=v=>String(v??'').replace(/\D/g,'');
const code=v=>digits(v).replace(/^0+(?=\d)/,'');
const assetCode=r=>code(r.co_siico00||r.co_siico||r.codfundo);
const assetCnpj=r=>digits(r.nu_cnpj||r.cnpj);
const fields=['Categoria','Fundo','Fundo_norm','Data Inicio','Cota (R$)','Variacao Dia (%)','Acum. Mes (%)','Acum. Ano (%)','Acum. 12M (%)','PL (milhoes R$)','Perfil','Perfis','Data Base Consulta','Data Rentabilidade Ref','Fallback Rentabilidade','Dias Úteis Fallback','Alerta Rentabilidade Defasada'];
function alias(r,a){return r.resultado==='evidencia_financeira_revisar'&&r.fundo==='CAIXA FIC FIF ESTRATÉGIA LIVRE MULTIMERCADO LP RESP LTDA'&&r.cnpj_atual==='34660333000169'&&r.candidato?.cnpj==='34660333000169'&&r.candidato?.codigo==='6440'&&a?.no_fundo==='CAIXA FIC FIF ESTRAT. LIVRE MULTIMERCADO LP - RESP LTDA'}
function plan(base,asset,p){
 if(p.versao!==1||p.homologado!==false||p.publicar!==false||p.aplicar!==false||p.total!==base.length||p.registros.length!==base.length||p.registros_asset!==asset.length)throw Error('Relatório incompatível');
 const byCode=new Map();for(const a of asset){const k=assetCode(a);if(!k||byCode.has(k)||assetCnpj(a).length!==14)throw Error('Identificador Asset inválido ou duplicado');byCode.set(k,a)}
 const mapped=new Map(),pending=[],counts={};let changes=0,aliases=0;
 for(let i=0;i<base.length;i++){const b=base[i],r=p.registros[i];if(r.fundo!==b.Fundo||r.cnpj_atual!==digits(b.CNPJ)||code(r.codigo_atual)!==code(b.codfundo)||r.homologado!==false||r.publicar!==false||r.aplicar!==false)throw Error('Chave divergente');counts[r.resultado]=(counts[r.resultado]||0)+1;
 const c=r.candidato,a=c&&byCode.get(code(c.codigo)),reviewed=alias(r,a);
 if(r.resultado!=='nome_e_financeiro_concordantes'&&!reviewed){pending.push(r);continue}
 if(!c||!a||!r.evidencias_cvm?.some(e=>e.cnpj===c.cnpj)||assetCnpj(a)!==c.cnpj||a.no_fundo!==c.nome||mapped.has(code(c.codigo)))throw Error('Vínculo inválido ou duplicado');
 const clean=Object.fromEntries(Object.keys(b).map(k=>[k,'']));for(const k of fields)if(k in b)clean[k]=b[k];
 clean.CNPJ=c.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5');clean.codfundo=code(c.codigo);
 mapped.set(clean.codfundo,clean);if(reviewed)aliases++;if(digits(b.CNPJ)!==c.cnpj||code(b.codfundo)!==clean.codfundo)changes++;
 }
 if(Object.keys(counts).length!==Object.keys(p.situacoes).length||Object.entries(counts).some(([k,v])=>p.situacoes[k]!==v)||changes!==p.mudancas_nome_e_financeiro)throw Error('Totais divergentes');
 const products=[];for(const [k,a] of byCode){if(mapped.has(k))products.push({code:k,meta:a,finance:mapped.get(k)});else if(a.ic_flag_exibir_portfolio!==false&&a.ic_flag_exibir_portfolio!==0)products.push({code:k,meta:a,finance:null})}
 return {products,pending,matched:mapped.size,changes,aliases};
}
root.V921Identity={plan,assetCode,assetCnpj,code,digits};
})(globalThis);
