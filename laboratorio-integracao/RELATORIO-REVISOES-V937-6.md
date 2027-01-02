# V937.6 — revisões históricas nominais

Base de partida: publicação run-53247283656-1, SHA-256 232c2e1a70ac26dcdaa09937a9bd379b2f9d0c9945b5b2603b59d70e48267f29. Auditoria independente anterior: run 53246845324 (28 pendências).

## Revisões aprovadas no teste isolado

| SIICO | Data histórica | Cota original (artefato imutável) | Cota CVM recoletada | ANBIMA Data, 6 casas |
|---|---|---|---|---|
| 7877 | 21/12/2026 | 1,308983 | 1,308763 | 1,308763 |
| 8503 | 23/12/2026 | 1,04656276 | 1,04981742 | 1,049817 |

Origem 7877: run 51269828033, artefato 17636156494; origem 8503: run 51746337986, artefato 17833265912. Os ZIPs originais foram conferidos pelo SHA-256; os registros antigos coincidem integralmente com os arquivos candidato.json. A referência diária foi reproduzida usando as cotas-base recoletadas. A prova nominal está em autorizacao-revisao-v937-6.json.

Corroboração do administrador via ANBIMA Data (atualização indicada 31/12/2026, 13h21; consulta 02/01/2027):
- 7877: https://data.anbima.com.br/fundos/C0000713783/dados-periodicos, CNPJ 51.408.738/0001-23.
- 8503: https://data.anbima.com.br/fundos/S0001416243/dados-periodicos, CNPJ 67.702.501/0001-90, subclasse YET8D1782492083.
- A ANBIMA não verifica os valores; a precisão de seis casas é somente corroborativa. O valor CVM integral é exigido no cálculo, sem tolerância nova.

Teste isolado run 53301263718: dois fundos aprovados, inclusive controles negativos. A revisão é aplicada apenas à linha anterior em memória, vinculada ao hash original; o snapshot anterior permanece imutável. Nova versão só é publicada após os controles normais, sem homologação comercial.

## Pendências preservadas

| SIICO | Cota-base 07/12 implícita no retorno original | Cota-base CVM recoletada | Situação |
|---|---|---|---|
| 7990 | 1,049548 | 1,049689 | Sem confirmação complementar |
| 7991 | 0,993140 | 0,993234 | Sem confirmação complementar |
| 7992 | 1,078834 | 1,078848 | Sem confirmação complementar |

As três cotas de 08/12 coincidem. As antigas cotas-base acima são inferidas matematicamente dos retornos arquivados, não afirmações de observações diretas. Além da revisão do dia, persistem divergências das âncoras CAIXA Asset/CVM de 17/11. Não promover estes fundos.

5842: todos os cálculos foram reproduzidos em V937.4; permanece a pendência documental do fato relevante de 03/12/2026 com data interna divergente. O índice CVM foi consultado novamente (run 53301557180, artefato 18467430869, hash ZIP dee4f0c17605b45db4603103b1cd6014101c779a6289dcee9faa680d015ac170) e retornou oito documentos, incluindo anexo/regulamento de 07/12 e demonstrações contábeis recebidas em 23 e 29/12. Nenhum segundo fato relevante foi localizado nesse índice, o que não significa inexistência de retificação.

### Documentos complementares 5842

Run 53301657278, artefato 18466699956, SHA-256 ZIP 24630bc70c2c93370871942211a18a8485b6d6e94231bd10baa7506563224974. Foram recuperados três PDFs: anexo e regulamento, com conteúdo idêntico e SHA-256 e7286cd4430b14de5fbf312e6ba587ffee15f4ca25485ea33446f1000a42ef61, e demonstrações contábeis recebidas em 29/12, SHA-256 e0646d7f5130ff442167002b4c7ee91adb9fe3b7a5e27764b51351f50b801132. O PDF de 23/12 não foi recuperado. Ato do administrador de 03/12/2026 reduz a taxa global para 0,10% a.a. a partir de 07/12/2026, confirmado na nota 17 das demonstrações. Trata-se de evento diferente da reabertura a aplicações; nenhum desses documentos corrige explicitamente a data contraditória no fato relevante. Decisão: conservar bloqueio de 5842.
