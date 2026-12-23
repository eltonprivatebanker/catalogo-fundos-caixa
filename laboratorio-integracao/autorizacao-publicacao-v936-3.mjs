// Autorização explícita do responsável pelo site, 23/12/2026. Exibição pública, não homologação institucional.
export const RELEASE=Object.freeze({
 versao:'936.3', autorizacao:'exibicao_publica_parcial', autorizada_em:'2026-12-23', 
 commit_homologado:'fa7ace039fbce74980db3398a41fe3ca653a1faf',
 run_validacao:51282966822, run_financeiro:51269828033,
 sha256_base:'39c4be004b3cb5d80298ed91e2619d7c62228fc8e6e1057e398c176ca9a80d02',
 sha256_payload:'49b6150541edd7eb48ebbb4fff31499cb8f618f09c925499d8f8ddfe148ae485', sha256_retificacao:'f4a618ac4ee1a2d3d8c870e9542423c37cd564f939213388b8245569424eab57',
 fundos:210,periodos_atualizados:52,periodos_preservados:788,retificacoes:Object.freeze(['7990','7991','7992']),
 homologacao_institucional:false,alteracao_cotas_publicadas:false,alteracao_cron:false
});
export function verifyPublication(cycle,summary){
 if(cycle.versao!==RELEASE.versao||cycle.run!==RELEASE.run_financeiro||cycle.sha256_payload!==RELEASE.sha256_payload||cycle.sha256_retificacao!==RELEASE.sha256_retificacao||cycle.sha256_financeiro_publicado!==RELEASE.sha256_base||
 summary.hash!==RELEASE.sha256_base||summary.fundos!==RELEASE.fundos||summary.periodos_simulados!==RELEASE.periodos_atualizados||summary.periodos_preservados!==RELEASE.periodos_preservados||summary.retificacoes!==3||summary.homologado!==false||summary.publicar!==false||summary.aplicar!==false)throw Error('Autorização nominal incompatível com o ciclo.');
 return RELEASE;
}
// A precedência é do carregador público existente, que já verificou a integridade do novo ciclo.
// Não retroceder nem aceitar reserva, artefato inválido ou hash trocado no mesmo run.
export function newerVerifiedCycle({legacy,hash,run,reserve}){
 return !!legacy&&!reserve&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash)&&hash!==RELEASE.sha256_base&&Number.isSafeInteger(run)&&run>RELEASE.run_financeiro;
}
