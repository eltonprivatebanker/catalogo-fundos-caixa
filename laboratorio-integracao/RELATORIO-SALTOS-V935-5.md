# V935.5 — Reconciliação nominal de oito fundos

**Escopo:** 8 fundos, 13 pares históricos. A base pública continua em 08/12 para estes fundos; o ciclo de 18/12 reproduziu os quatro períodos de todos os oito. A auditoria é estritamente diagnóstica e não homologa, publica ou altera permissões.

## Resultados

| Resultado | Pares |
| --- | ---: |
| Falta par complementar | 5 |
| CVM = Asset | 5 |
| CVM ≠ Asset | 2 |
| CVM = ANBIMA (observação pontual) | 1 |

## Pares históricos e evidências complementares

| SIART | CNPJ | Base | Fim | Cota CVM base | Cota CVM fim | Resultado |
| --- | --- | --- | --- | ---: | ---: | --- |
| 5397 | 10551375000101 | 2026-10-02 | 2026-10-05 | 1.813039000000 | 2.004035000000 | Falta par complementar |
| 5397 | 10551375000101 | 2026-10-23 | 2026-10-26 | 2.159292000000 | 1.455099000000 | CVM = Asset |
| 5563 | 14507699000195 | 2026-10-23 | 2026-10-26 | 2.979186270000 | 2.384010980000 | CVM ≠ Asset |
| 5567 | 10577512000179 | 2026-10-02 | 2026-10-05 | 1.139830000000 | 1.257100000000 | Falta par complementar |
| 5567 | 10577512000179 | 2026-10-23 | 2026-10-26 | 1.321970000000 | 0.979560000000 | CVM = Asset |
| 5842 | 15154236000150 | 2026-10-23 | 2026-10-26 | 4.201781000000 | 3.633638000000 | CVM = Asset |
| 5902 | 16916060000199 | 2026-01-29 | 2026-01-30 | 5.437663000000 | 4.822081000000 | Falta par complementar |
| 6160 | 15154441000115 | 2026-10-23 | 2026-10-26 | 4.054497700000 | 3.326304390000 | CVM ≠ Asset |
| 6447 | 30068271000140 | 2026-10-02 | 2026-10-05 | 1499.755988000000 | 1663.980511000000 | Falta par complementar |
| 6447 | 30068271000140 | 2026-10-23 | 2026-10-26 | 1561.372314000000 | 1105.437534000000 | CVM = Asset |
| 6447 | 30068271000140 | 2026-11-25 | 2026-11-26 | 930.037054000000 | 1046.691190000000 | CVM = ANBIMA (observação pontual) |
| 6530 | 40209029000100 | 2026-10-02 | 2026-10-05 | 1741.421269000000 | 1986.446856000000 | Falta par complementar |
| 6530 | 40209029000100 | 2026-10-23 | 2026-10-26 | 1952.430023000000 | 1518.397499000000 | CVM = Asset |

## Triagem dos fundos

| SIART | Fundo | Situação remanescente |
| --- | --- | --- |
| 5397 | CAIXA FIF ACOES CONSTRUCAO CIVIL RESP LTDA | Falta par complementar |
| 5563 | CAIXA EXPERT VINCI VALOR RPPS FIC FIF ACOES - RESP LTDA | CVM ≠ Asset |
| 5567 | CAIXA FIF ACOES CONSUMO RESP LTDA | Falta par complementar |
| 5842 | CAIXA BRASIL ETF IBOVESPA FIF ACOES - RESP LTDA | fato relevante datado de 03/12/2026 informa abertura para aplicações em 04/12/2025; inconsistência documental pendente de esclarecimento. |
| 5902 | CAIXA FIF INDEXA OURO MULTIMERCADO LP - RESP LTDA | Falta par complementar |
| 6160 | CAIXA EXPERT VINCI VALOR DIVIDENDOS RPPS FIC FIF ACOES - RESP LTDA | CVM ≠ Asset |
| 6447 | CAIXA FIF ACOES BANCO DO BRASIL PLUS RESP LTDA | Falta par complementar |
| 6530 | CAIXA FIF ACOES INDEXA SETOR FINANCEIRO RESP LTDA | Falta par complementar; ata ordinária de 23/10: contas do exercício findo em 30/06/2026 consideradas aprovadas; não descreve ajuste de cotas. |

## Evidência nova: Banco do Brasil Plus (6447)

Em consulta pontual ao [ANBIMA Data](https://data.anbima.com.br/fundos/C0000511099/dados-periodicos) no dia 22/12/2026, CNPJ 30.068.271/0001-40, os valores exibidos de 25/11 (930,037054), 26/11 (1.046,691190) e 18/12 (956,808610) coincidiram com os valores CVM dos artefatos. O portal identifica as informações como fornecidas pelos responsáveis do fundo e não verificadas pela ANBIMA. O par 02/10–05/10 permanece sem evidência complementar.

## Dois documentos da CVM recuperados e revisados

- **5842:** fato relevante datado de 03/12/2026 informa abertura para aplicações em 04/12/2025; inconsistência documental pendente de esclarecimento. [Documento original](https://sistemas.cvm.gov.br/docsrecebidos/20261203144914UP7a0ddb828922497f9471dfeff874a790.pdf). PDF SHA-256: `f64c4a11645cbe768ce52dc8bbf41d9e3d7bc88291c7f5bbb5ee51ff8211a85d`.
- **6530:** ata ordinária de 23/10: contas do exercício findo em 30/06/2026 consideradas aprovadas; não descreve ajuste de cotas. [Documento original](https://sistemas.cvm.gov.br/docsrecebidos/20261027174017UP2178081d15e4464fa382449888a4bc38.pdf). PDF SHA-256: `a0bab2fff669e8fd6d5aeaa9ccddf9aa4c64ed8c2ca114ca1a3a9fef6dc93ab1`.

## Solicitação de evidência remanescente

Solicitar à Asset o histórico nominal por CNPJ/subclasse dos pares abaixo. Não substituir por rentabilidade mensal, gráfico arredondado ou reproduções do mesmo informe CVM.

| SIART | CNPJ | Datas necessárias | Motivo |
| --- | --- | --- | --- |
| 5397 | 10551375000101 | 2026-10-02 e 2026-10-05 | Falta par complementar |
| 5563 | 14507699000195 | 2026-10-23 e 2026-10-26 | CVM ≠ Asset |
| 5567 | 10577512000179 | 2026-10-02 e 2026-10-05 | Falta par complementar |
| 5902 | 16916060000199 | 2026-01-29 e 2026-01-30 | Falta par complementar |
| 6160 | 15154441000115 | 2026-10-23 e 2026-10-26 | CVM ≠ Asset |
| 6447 | 30068271000140 | 2026-10-02 e 2026-10-05 | Falta par complementar |
| 6530 | 40209029000100 | 2026-10-02 e 2026-10-05 | Falta par complementar |

Os dois pares divergentes de 26/10 (5563 e 6160) exigem confirmar qual versão da cota é definitiva e se houve reapresentação. A discrepância temporal do fato relevante 5842 deve ser esclarecida; nada no texto demonstra ajuste de cota.

A [API oficial ANBIMA de série histórica](https://developers.anbima.com.br/pt/api-de-fundos-v2-rcvm-175/) informa PL e cota históricos, mas utiliza [autenticação por tokens](https://developers.anbima.com.br/pt/documentacao/visao-geral/autenticacao/). Não foi utilizada nem automatizada a interface pública para extrações em massa.

## Rastreabilidade e execução

- Artefato CVM anterior: 17066264737, SHA-256 `bdcb7488d91ab17c598fb43ef85a59c141c78df32317bde5fdaaa5415ce57159`.
- Artefato financeiro de 18/12: 17597213177, SHA-256 `c94d78b2195cc975fabea91bf132b89e31f11e165c422e9ed18d85d4bef2a199`.
- Captura Asset de 28/10: commit `42795cdaefb6e254ec088eff9fb9161c29f0f0e4`, blob `de8e54839d7d3626777c372166a0f10931da1a6d`.

Rotina isolada `reconciliar-saltos-v935-5.py` verifica hashes e identidade, reproduz os 13 saltos dos artefatos e consulta opcionalmente os três meses pertinentes da fonte CVM. O relatório JSON contém os valores exatos, a comparação Asset e a observação ANBIMA. A recoleta não transforma evidência complementar ausente em aprovação.

**Resultado da validação local:** 8 fundos/13 pares; cinco coincidências Asset, uma coincidência ANBIMA observada, duas divergências Asset e cinco pares sem confirmação complementar. Nenhum fundo promovido.

## Recoleta oficial concluída em 22/12/2026

A [execução 51195007808](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51195007808) concluiu com sucesso. Foram baixados novamente os informes diários CVM de janeiro, outubro e novembro de 2026: **26/26 valores pontuais exatos**, sem ausência, duplicidade ou divergência em relação aos 13 pares arquivados.

O artefato 17605171321 (SHA-256 `452236be8321a78013ddd8229ab0cc3e841d4ab145f6f49885fceb1be476375c`) contém o relatório de recoleta com os hashes dos três arquivos de origem, datas, CNPJ/subclasse e valores observados. Cópia de evidência: `relatorio-saltos-v935-5-recoleta.json`.

A primeira execução falhou na interpretação do JSON porque a rotina de coleta existente também registrava mensagens em stdout; a correção restringiu-se a encaminhar esses logs para stderr, preservando a lógica de comparação. A segunda execução foi bem-sucedida.

A recoleta confirma os valores da CVM novamente, mas **não resolve a ausência ou divergência das fontes complementares, nem a inconsistência documental**. Não houve promoção de fundo nem alteração dos ponteiros, do catálogo ou do motor de publicação.
