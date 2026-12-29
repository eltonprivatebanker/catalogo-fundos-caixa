# Auditoria de disponibilidade de rentabilidade — R351 (28/12/2026)
Base seletiva ativa: run-51746337986-1. Último ciclo analisado: 52389346065 (referência 23/12/2026). O relatório descreve evidência do repositório, não uma nova homologação nem uma consulta atual ao regulador.

## Cobertura
- Dia/mês: 204 de 210 registros com cálculo preliminar.
- Ano/12M: 183 de 210; 21 com histórico insuficiente e 6 sem cálculo.
- Os 21 fundos foram iniciados em 2026. Não substituir períodos incompletos por rentabilidade desde o início, nem preencher com zero.

## Seis registros
| SIART | CNPJ | Evidência disponível | Próxima validação |
|---|---|---|---|
| 5859 | 17098794000170 | FII: 11 informes mensais auditados em V936.6 | Manter VP mensal separado; só calcular retorno com série e metodologia de rendimento/distribuição validadas. |
| 6360 | 31887401000139 | FII: 11 informes mensais auditados em V936.6 | Idem. |
| 6589 | 42066916000194 | FII: 11 informes mensais auditados em V936.6 | Idem. |
| 5053 | 03737227000102 | Suplemento 932.8: cinco âncoras CAIXA/CVM coincidentes; candidato histórico de 07/12/2026. Último ciclo: identidade pendente. | Revalidar classe, série completa, âncoras e referência atual antes de publicar. |
| 7938 | 60138811000185 | Suplemento 932.8: quatro âncoras coincidentes e divergência em 17/11/2026. Último ciclo: identidade pendente. | Investigar divergência documental e série; não promover candidato com ressalva. |
| 8512 | 68100663000111 | Classe pré-operacional na base analisada, sem cota confirmada. | Monitorar início operacional e primeira cota. |

Fontes internas: `previa-seletiva-v933-4/run-51746337986-1/previa-dinamica-v932-9-5.json`, `previa-dinamica/run-52389346065-1/previa-dinamica-v932-9-5.json`, `suplemento-financeiro-v932-8.json`, `fii-mensal-v936-6.json`, `RELATORIO-FII-V936-6.md`.

## R351
Filtro mobile passa a considerar o retorno no período selecionado (base/aplicação inicial/% CDI 12M usam 12M); zero e retorno negativo continuam válidos. Detalhes indicam motivo por período, usando a identidade SIART/CNPJ do registro verificado. Nenhum valor financeiro, critério de homologação, grupo de ranking ou política de publicação é alterado. A versão desktop mantém o filtro por presença de cota.
