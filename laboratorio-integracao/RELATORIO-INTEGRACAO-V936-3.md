# Radar Fundos — V936.3 | Retificação nominal em homologação

23/12/2026 · Ciclo CVM de 21/12/2026 · Branch `homologacao-integracao-v936-3`.

**Nenhuma publicação, aplicação, homologação comercial ou alteração automática na base de origem.** Esta decisão nominal não se estende a ciclos futuros nem altera a política geral de bloqueios.

## 1. Três rendimentos diários retificados por evidência nominal

Os snapshots arquivados de 07/12 e 08/12 confirmam, de forma independente da recoleta recente, as cotas dos três fundos. O registro de 08/12 contém retornos diferentes do cálculo por razão das cotas, embora o CDI seja idêntico. Não é possível determinar se a origem da divergência foi uma revisão da fonte, uma inconsistência do cálculo anterior ou outro fator. A retificação não apaga o valor histórico.

| SIART | Fundo | Cota 07/12 | Cota 08/12 | Retorno 08/12 registrado | Retorno 08/12 recalculado | Retorno 21/12 simulado |
|---|---|---:|---:|---:|---:|---:|
| 7990 | Quantitativa DUO | 1,049689 | 1,049194 | -0,033728805% | -0,047156825% | 0,146513808% |
| 7991 | Quantitativa QUALI | 0,993234 | 0,992261 | -0,088507159% | -0,097962816% | 0,189444380% |
| 7992 | Quantitativa UNO | 1,078848 | 1,079119 | 0,026417410% | 0,025119387% | 0,083872801% |

CDI diário oficial em ambos os intervalos: 0,050788%. A simulação de 21/12 usa as cotas de 18/12 e 21/12, não a substituição direta do retorno de 08/12. A prova integral do período candidato e ao menos duas âncoras exatas por fundo foram preservadas; não houve salto ou âncora pendente dentro dessas janelas diárias.

Gerador determinístico de retificação: `gerar-retificacao-v936-3.py`. Evidência nominal e candidato original autenticado do run 51269828033/1 em `evidencia-periodos-v936-3/`. Cada período retificado aponta para o hash do relatório nominal. A interface mostra "retif. sim." e as exportações identificam o estado de retificação; o registro histórico permanece auditável.

## 2. Cobertura

| Período | Referência 21/12 | Referência 08/12 | Indisponível |
|---|---:|---:|---:|
| Dia | 199 | 5 | 6 |
| Mês | 199 | 5 | 6 |
| Ano | 157 | 26 | 27 |
| 12 meses | 157 | 26 | 27 |

210 fundos; 52 objetos de período simulados (26 dia e 26 mês), 788 preservados ou indisponíveis, 26 fundos com alguma simulação. Exatamente três objetos de período alterados em relação à V936.2; 837 não alterados. Zero cotas publicadas alteradas, zero promoções. Ano/12 meses, ausência de cotas e filtros fora do escopo preservados.

## 3. Cinco exceções remanescentes de dia/mês

A execução documental [51282523367](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51282523367) tentou os 11 documentos da fila nominal. Arquivo autenticado 17641356252, SHA-256 `503edfe0569b76b2495e573d23bfb11d6fd2d6abe3237eac4e34ff842c537fe3`, disponibilidade temporária por 14 dias. O JSON da coleta está preservado na pasta de evidências. Dez URLs da área de documentos recebidos retornaram desconexão; um documento foi extraído com êxito.

| SIART | Fundo | Evidência / próximo passo |
|---|---|---|
| 6994 | Expert Verde AM Ações | 1 fato relevante de 02/12/2025 indisponível. Obter íntegra e parecer sobre impacto nas cotas da classe. |
| 7876 | Smart Long Bias | 1 AGO de 23/10/2026 indisponível; obter deliberação relacionada ao salto em revisão. |
| 7980 | Expert Hashdex Nasdaq Crypto Index | 7 fatos relevantes indisponíveis, de 26/11/2025 a 24/11/2026; identificar eventos e aplicabilidade ao CNPJ. |
| 5842 | Brasil ETF Ibovespa | 1 fato relevante de 03/12/2026 indisponível na recoleta. A evidência anterior com data de reabertura aparentemente inconsistente não autoriza dispensa. |
| 8515 | Impulso Debêntures Incentivadas Singular | Apêndice de constituição de 21/08/2026 recuperado. Confirma nome e vínculo estrutural da subclasse, não as cotas históricas; não contém o CNPJ alvo em texto extraído. ANBIMA mostra 1,021824 em 30/10 (arredondamento da CVM 1,021823810000), mas não fornece confirmação das outras duas datas 12/11 e 13/11. Bloqueio de âncoras mantido. |

Apêndice oficial: [CVM](https://web.cvm.gov.br/app/fundosweb/subclasses/cotas/apendice/obter/por/arquivo/DOC_APENDICE_54303_13688_2026_08.pdf), SHA-256 `4e6cbe31ee3f8452010d87f740ad7645011fe880a1b4a757749732edff76282a`. [ANBIMA Data, dados periódicos](https://data.anbima.com.br/fundos/S0001426567/dados-periodicos). O cadastro e o apêndice não substituem reconciliação financeira.

**Solicitação objetiva para a Asset/administradores**: para o SIART 8515, CNPJ 68.258.527/0001-54, subclasse 7TMPF1787344237, solicitar cotas oficiais com precisão original em 30/10, 12/11 e 13/11/2026, origem e eventual histórico de retificações. Para os quatro fundos restantes, solicitar os documentos faltantes por competência e confirmação do impacto ou não sobre a série de cotas. Links e competências exatos no resultado documental; sem liberar por mera ausência de documento.

## 4. Validação

A execução [51282966822](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51282966822) confere hashes, reconstrói o pacote nominal e testa a ponte, os dados comerciais, exportações e aplicativo original. Todas as etapas aprovadas. Chromium 1440×900, 390×844 e 360×800 sem erros nativos; modo padrão preservado, adulteração bloqueada, exportações CSV/XLSX e impressão verificadas. Artefato 17640787533 autenticado, SHA-256 `995d94ab3b1f68b0e07b0a6dcc0ae291b08b5496c4bdc64a19584b7862f3e492`, retenção de 14 dias.

A base publicada mantém o hash `39c4be004b3cb5d80298ed91e2619d7c62228fc8e6e1057e398c176ca9a80d02`. Nenhum cron novo. Qualquer promoção ou nova coleta automatizada em produção depende de autorização posterior.
