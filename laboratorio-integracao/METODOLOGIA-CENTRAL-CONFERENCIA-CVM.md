# Central de Conferência CVM — V934.3

A página permanente `conferencia-cvm.html` é uma ferramenta de auditoria independente, não homologada. O endereço datado de 08/12/2026 redireciona para a central. A referência histórica de 08/12 está no seletor, importada do JSON original imutável (SHA-256 fixo) pela rotina `importar-conferencia-historica.py`. A cota de 07/12 é preservada junto à coleta de 08/12. Nenhuma classificação posterior é atribuída retroativamente.

## Fluxo de dados
- A rotina V932.5 coleta CVM / BCB e gera o artefato `auditoria-financeira-v932-5`.
- O workflow V934.3 separado usa exclusivamente a execução concluída com sucesso na branch main do próprio repositório e o artefato de tentativa correspondente. Verifica o SHA-256 do ZIP, a relação entre candidato, reconciliação e validação, as flags experimentais e as identidades dos 210 registros.
- O gerador exporta a última cota CVM bruta observada e os retornos preliminares somente quando a cota e a data de cálculo correspondem. Números ausentes permanecem ausentes. A fila histórica fornece contexto, não homologação.
- Cada arquivo `conferencia-cvm-dados/run-ID-TENTATIVA.json` é imutável. O índice aponta para as referências ordenadas por data, execução e tentativa, sem promover retrocesso. A central verifica os hashes no navegador.
- A coluna do catálogo consulta diretamente o ponteiro público existente e verifica manifesto e payload; nenhum valor do catálogo é modificado. A central identifica coincidência por SIICO, CNPJ, data e cota decimal, sem afirmar homologação. Na falta da base atual, a comparação fica indisponível.
- Dados bancários digitados na central ficam apenas na memória da página e são incluídos no CSV local somente quando o usuário exporta. Nenhum dado bancário é transmitido.
- O workflow não altera o código desktop/mobile, a base financeira publicada, os critérios seletivos ou as regras de homologação. Uma falha conserva o histórico anterior.
- A referência inicial é a coleta de 14/12/2026, execução 49930214972, artefato 17060700807, verificado pelo digest oficial. A geração não implica que os 204 valores estejam homologados.
