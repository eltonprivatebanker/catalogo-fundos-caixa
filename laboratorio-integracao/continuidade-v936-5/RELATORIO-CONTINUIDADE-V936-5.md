# V936.5 — Plano de continuidade por evidência
Triagem técnica em 23/12/2026. Sem liberação de rentabilidades ou alteração da interface. Base V936.3 autorizada, prova integral V936.2 e candidato CVM de 21/12. Os quatro hashes estão no JSON complementar.

## Cobertura por período
| Período | 21/12 | 08/12 | Indisponível |
|---|---:|---:|---:|
| dia | 199 | 5 | 6 |
| mes | 199 | 5 | 6 |
| ano | 157 | 26 | 27 |
| 12m | 157 | 26 | 27 |

Os 27 casos indisponíveis de ano e 12 meses se dividem em 21 sem janela histórica suficiente (incluindo 8515), três sem identidade homologada e três FII que precisam de fonte específica. Não representam 27 falhas de cálculo. A primeira cota observada não prova a data de início operacional. Não imputar períodos, antecipar fechamento nem usar preço de mercado de FII como cota patrimonial.

## Ordem de tratamento
| Prioridade | Fundos | Evidência necessária |
|---|---:|---|
| P1_ciclo_curto_bloqueado | 5 | Resolver os quatro bloqueios documentais e a três âncoras divergentes da subclasse vinculada 8515; revalidar períodos curtos e longos separadamente. |
| P2_apenas_ancoras | 13 | Solicitar cota definitiva nas datas listadas e motivo da divergência Asset/CVM; revalidar série e CDI. |
| P3_eventos_historicos | 9 | Resolver pares atípicos, inclusive os coincidentes em fonte complementar que ainda não possuem autorização; validar eventuais atos e âncoras. |
| P4_identidade | 3 | Confirmar classe/subclasse, CNPJ e situação operacional, antes de consultar os retornos. |
| P5_fonte_FII | 3 | Fonte patrimonial mensal CVM localizada; validar a apresentação separada (ver abaixo). |
| P6_historico_insuficiente | 20 | Aguardar janela completa; avaliar novamente a disponibilidade na próxima virada de calendário. Não assumir lançamento com base apenas na janela coletada. |

## Fundos priorizados (identificação nominal no JSON)
| SIART | Prioridade | Períodos defasados | Períodos indisponíveis | Datas de âncoras | Primeira cota observada |
|---|---|---|---|---|---|
| 5842 | P1_ciclo_curto_bloqueado | dia, mes, ano, 12m | — | — | 2025-11-03 |
| 6994 | P1_ciclo_curto_bloqueado | dia, mes, ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7876 | P1_ciclo_curto_bloqueado | dia, mes, ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7980 | P1_ciclo_curto_bloqueado | dia, mes, ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 8515 | P1_ciclo_curto_bloqueado | dia, mes | ano, 12m | 2026-11-13, 2026-11-12, 2026-10-30 | 2026-08-26 |
| 5911 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 5954 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 6475 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 6479 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 6518 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17, 2026-11-16 | 2025-11-03 |
| 6535 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7874 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7875 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7880 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7931 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7940 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7978 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 7987 | P2_apenas_ancoras | ano, 12m | — | 2026-11-17 | 2025-11-14 |
| 5397 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 5563 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 5567 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 5902 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 6160 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 6397 | P3_eventos_historicos | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 6421 | P3_eventos_historicos | ano, 12m | — | 2026-11-17 | 2025-11-03 |
| 6447 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 6530 | P3_eventos_historicos | ano, 12m | — | — | 2025-11-03 |
| 5053 | P4_identidade | — | dia, mes, ano, 12m | — | — |
| 7938 | P4_identidade | — | dia, mes, ano, 12m | — | — |
| 8512 | P4_identidade | — | dia, mes, ano, 12m | — | — |
| 5859 | P5_fonte_FII | — | dia, mes, ano, 12m | — | — |
| 6360 | P5_fonte_FII | — | dia, mes, ano, 12m | — | — |
| 6589 | P5_fonte_FII | — | dia, mes, ano, 12m | — | — |
| 7928 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-28 |
| 7932 | P6_historico_insuficiente | — | ano, 12m | — | 2026-09-08 |
| 7989 | P6_historico_insuficiente | — | ano, 12m | — | 2026-10-15 |
| 7990 | P6_historico_insuficiente | — | ano, 12m | — | 2026-04-07 |
| 7991 | P6_historico_insuficiente | — | ano, 12m | — | 2026-04-07 |
| 7992 | P6_historico_insuficiente | — | ano, 12m | — | 2026-04-07 |
| 7999 | P6_historico_insuficiente | — | ano, 12m | — | 2026-04-08 |
| 8500 | P6_historico_insuficiente | — | ano, 12m | — | 2026-04-08 |
| 8503 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-03 |
| 8516 | P6_historico_insuficiente | — | ano, 12m | — | 2026-10-20 |
| 8517 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-10 |
| 8520 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-20 |
| 8521 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-20 |
| 8522 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-25 |
| 8523 | P6_historico_insuficiente | — | ano, 12m | — | 2026-09-03 |
| 8524 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-27 |
| 8526 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-25 |
| 8527 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-26 |
| 8528 | P6_historico_insuficiente | — | ano, 12m | — | 2026-08-25 |
| 8530 | P6_historico_insuficiente | — | ano, 12m | — | 2026-11-16 |

A recoleta oficial foi acionada no [run 51488028066](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51488028066). A coleta concluiu com sucesso: 204 cotas, referência CVM 21/12 e CDI até 22/12. O [ciclo seletivo 51488309720](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51488309720) também concluiu com sucesso, 0 avanços, 210 preservados; ponteiro e hash públicos inalterados. Fila estática referente a 21/12; não autoriza publicação.

## Evidência nova — FII mensal
A [CVM disponibiliza informes mensais de FII](https://dados.cvm.gov.br/dataset/fii-doc-inf_mensal), arquivo oficial de 2026 atualizado em 21/12. Cruzamento por CNPJ da classe, competência e versão entre geral e complemento, selecionada a maior versão integralmente pareada. Os 33 informes de janeiro a novembro dos três fundos passaram na verificação de PL dividido por cotas emitidas (tolerância absoluta de 0,000001 na cota). Não é uma série diária.

| SIART | CNPJ | Competência | Entrega | Valor patrimonial por cota (R$) |
|---|---|---|---|---:|
| 5859 | 17098794000170 | 2026-11 | 2026-12-15 | 77.7321434672793 |
| 6360 | 31887401000139 | 2026-11 | 2026-12-15 | 78.2143787316677 |
| 6589 | 42066916000194 | 2026-11 | 2026-12-15 | 72.6311268458483 |

SHA-256 do ZIP oficial: `6889119068d1aad456fa695670df54b037e479802cf36a604fb1f8c4c7652dbb`. [Dicionário oficial](https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/META/meta_inf_mensal_fii.zip) SHA-256 `0b25ff05ddaa21bc3f4f7d1aaffde3e43381e0c22df33b3d826b077d73cfa025`. Campos percentuais foram preservados sem converter unidade ou publicar retorno. Os testes incluem duplicidade, ausência de par e cota adulterada. A etapa seguinte é uma visualização mensal própria; não substituir valor de cota diária, calcular retorno por simples diferença de cota ignorando rendimentos/amortizações, nem alterar ranking comparável.
