# V933.1 — saneamento financeiro (laboratório)

Snapshot auditado: run 48929195672, tentativa 1, validado em 12/12/2026 às 01:11 BRT. Não homologado.

## Executar na raiz do repositório, com Node.js 22
```sh
node laboratorio-integracao/teste-saneamento-v933-1.mjs
node laboratorio-integracao/sanear-financeiro-v933-1.mjs relatorio-v933-1.json
```
O segundo comando cria um novo arquivo (não sobrescreve arquivos existentes). Sem argumento, imprime o relatório JSON. O motor confere hashes, flags, âncora pública e validação estrutural existente. Nenhum workflow, HTML, CSS ou fonte financeira é alterado.

## Diagnóstico da base
| Classificação | Total |
|---|---:|
| Referência recente (09/12), preliminar | 179 |
| Referência anterior (08/12) | 25 |
| FII, fonte específica | 3 |
| Identidade pendente | 2 |
| Pré-operacional | 1 |

Os 25 com referência anterior têm âncoras divergentes. 179 avanços têm mudança de identificador interno do fundo entre snapshots, incluindo 78 mudanças do identificador de classe; isso requer evidência de equivalência, não prova automaticamente erro de identidade. Os SIICOs 8516 e 8515 têm datas associadas a outra identidade histórica. 21 produtos com cota não têm histórico suficiente para ano/12m; outros seis não possuem cota diária. Os grupos comparáveis são oito.

## Fila de exceções sem cota diária
| SIICO | CNPJ | Encaminhamento |
|---|---|---|
| 7938 | 60.138.811/0001-85 | Resolver vínculo cadastral |
| 5053 | 03.737.227/0001-02 | Resolver vínculo cadastral |
| 5859 | 17.098.794/0001-70 | FII: informe específico, VP separado |
| 6589 | 42.066.916/0001-94 | FII: informe específico, VP separado |
| 6360 | 31.887.401/0001-39 | FII: informe específico, VP separado |
| 8512 | 68.100.663/0001-11 | Confirmar início de operação |

## Critério de promoção
Bloqueado. A classificação não resolve divergências e não autoriza publicação. Reconciliar identidades e âncoras com evidência independente, auditar retornos e CDI, validar documentos e obter aprovação explícita. Não promover a branch inteira por merge: ela contém histórico experimental divergente da main.
