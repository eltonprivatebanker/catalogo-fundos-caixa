# Radar Fundos V936.3 — publicação parcial controlada

23/12/2026. Autorização explícita do responsável pelo site para a publicação parcial após a homologação técnica. Não constitui homologação institucional da CAIXA, validação das condições comerciais vigentes ou autorização para contratação.

- Snapshot financeiro original: run 51269828033 tentativa 1, referência CVM 21/12/2026.
- Candidato nominal validado no commit `fa7ace039fbce74980db3398a41fe3ca653a1faf` e run [51282966822](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51282966822).
- Ponto de restauração: branch `restauracao-radar-pre-v936-3-20261223`, commit `468f285ca158aef69f8094603226ef9a5d5b1dc2`.
- Site público: branch `Testes-da-versão-01`; `main` (rotinas) não deve ser alterada.
- Aprovação nominal: `autorizacao-publicacao-v936-3.mjs`, limitada pelos hashes do ciclo, base anterior e relatório de retificação. O pacote original e suas flags experimentais permanecem imutáveis; a autorização de exibição pública está separada. Não libera nova promoção automática.

## Cobertura aprovada

| Período | 21/12/2026 | 08/12/2026 | Indisponível |
|---|---:|---:|---:|
| Dia | 199 | 5 | 6 |
| Mês | 199 | 5 | 6 |
| Ano | 157 | 26 | 27 |
| 12 meses | 157 | 26 | 27 |

52 objetos de período atualizados (26 no dia, 26 no mês), 788 preservados/indisponíveis. Nenhuma cota publicada anterior reescrita. Os três períodos de 7990, 7991, 7992 são identificados como retificação histórica e o original permanece no relatório nominal. Cinco exceções permanecem na fila: 6994, 7876, 7980, 5842, 8515. Não preencher dados inexistentes nem alterar ano/12 meses.

## Comportamento

A camada de rentabilidades por período passa a ser a visão padrão para Catálogo, Comparador e Rankings. Início e Mercado permanecem nativos, bem como as fontes. As condições comerciais são cadastro histórico vinculado ao snapshot; os documentos originais do cadastro foram fixados por hash para não misturar bases. As exportações identificam a publicação parcial e o período de cada rentabilidade; comparações com janelas diferentes permanecem bloqueadas. A visualização anterior permanece acessível por `?financeiro=atual#catalogo`.

Ao carregar um novo ciclo posterior validado pelo carregador existente, o modo padrão retorna à visão atual com aviso explícito, sem misturar o pacote V936.3 com outro ciclo. Uma reserva, uma falha de integridade ou uma troca de hash no mesmo run não autoriza os dados V936.3. A atualização automática e os cronogramas não foram modificados.

## Validação de lançamento

O workflow restrito à branch `validacao-publicacao-v936-3` reconstrói as evidências, valida a autorização e verifica navegador desktop/mobile, Início, Catálogo, Comparador, Rankings, Mercado, exportações e a precedência do ciclo posterior. A promoção ao site depende de seu êxito e da persistência do mesmo ponteiro financeiro e dos arquivos originais até a atualização atômica da branch pública. 
