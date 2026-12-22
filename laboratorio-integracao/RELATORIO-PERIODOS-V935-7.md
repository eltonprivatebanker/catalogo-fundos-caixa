# V935.7 — Validação integral independente por período

Laboratório, sem homologação, promoção, publicação ou alteração de interface. A V935.6 confirmou os extremos dos 114 retornos nominais disponíveis; isso não comprova por si só continuidade, CDI ou ausência de revisão.

## Critérios
- Verifica o mesmo artefato CVM autenticado, o snapshot, o ponteiro público e seu manifesto/payload por hash, os 210 registros e a identidade por CNPJ/subclasse. Exige reconciliação cadastral registrada; somente IDs voláteis podem mudar, conforme evidência explícita.
- Reaproveita a coleta integral, as fontes CVM/SGS e o calendário B3 com as exceções documentadas da rotina V933.5. Reconstrói os retornos com a mesma função V933.2, em vez de criar novas fórmulas. Confere referência anterior e nova, períodos, dias CDI, percentuais e rentabilidades. Nenhum período ausente é preenchido.
- Conferência local por janela, tanto da rentabilidade publicada como da candidata: sem lacunas, duplicidades, cotas inválidas ou datas extras entre a base e a referência (inclusive); mesma base, fim, dias CDI e tolerância já vigente.
- Divergências de âncora e saltos históricos relevantes (limiar absoluto já empregado de 10%) são avaliados conforme interseção com a janela publicada ou candidata, inclusive extremos. Eventos históricos arquivados continuam na análise. Saltos sem autorização nominal bloqueiam a janela mesmo quando existe confirmação complementar.
- Cotas anterior e nova, identidade, duas âncoras exatas e documentos prioritários não esclarecidos são proteções globais. A ata do 6530 foi revisada na V935.5; a inconsistência do 5842 e documentos prioritários sem revisão permanecem pendentes.
- `candidato_simulacao` indica apenas ausência de bloqueios nesta avaliação matemática/diagnóstica. Não constitui autorização, homologação, publicação ou alteração da política do motor. A simulação de uma nova estrutura por período é etapa posterior (V935.8), inclusive impactos sobre comparação, rankings, datas e consumo pelo frontend.
- `bloqueado` preserva a referência anterior; `ausencia_preservada` mantém o período indisponível.

## Execução
Branch isolada; workflow de leitura e artefato, sem acesso de escrita. Pode reavaliar um único SIART com `--siart 5397`. Nenhum agendamento de produção foi alterado.

## Resultado real: 22/12/2026
Execução [51199579701](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51199579701) concluída com sucesso. Foram utilizados 14 arquivos oficiais CVM de novembro/2025 a dezembro/2026 (janela 04/11/2025–18/12/2026), 8.084 observações diárias válidas dos 31 fundos e 281 dias de CDI SGS 12 com calendário B3 conciliado (duas exceções de 2025 já documentadas). A primeira execução falhou porque o checkout raso não continha uma captura Asset histórica verificada pelo motor; corrigido somente o checkout para recuperar o histórico Git completo. Os 14 testes sintéticos passaram em ambas as execuções.
- 31/31 pares de cotas anterior e candidata reproduzidos.
- 114 retornos candidatos integralmente reproduzidos (cota, rentabilidade e CDI), dez períodos indisponíveis na origem; 111 retornos publicados reproduzidos, três diários não reproduzidos e dez indisponíveis.
- 49 períodos elegíveis **somente para simulação** em 26 fundos; cinco fundos sem períodos elegíveis.
- 23 diários e 26 mensais elegíveis. Nenhum período no ano ou em 12 meses elegível.
- 67 períodos bloqueados e oito ausências preservadas na classificação final (duas das dez ausências ficam sob bloqueio global). O bloqueio não implica que o cálculo candidato esteja matematicamente errado.
- Inconsistências na referência diária anterior: SIART 7990, 7991 e 7992. O mês pode ser simulado, o dia permanece bloqueado. Pendência documental global: 5842, 6994, 7876, 7980; menos de duas âncoras exatas: 8515.
- Nenhuma alteração em produção; zero promoções. Na V935.8, testar estrutura por período com datas independentes, bloqueios explícitos, agrupamentos comparáveis e preservação do desktop/mobile.

### Matriz de decisão
| SIART | Dia | Mês | Ano | 12 meses |
| --- | --- | --- | --- | --- |
| 5397 | Simular | Simular | Bloqueado | Bloqueado |
| 5563 | Simular | Simular | Bloqueado | Bloqueado |
| 5567 | Simular | Simular | Bloqueado | Bloqueado |
| 5842 | Bloqueado | Bloqueado | Bloqueado | Bloqueado |
| 5902 | Simular | Simular | Bloqueado | Bloqueado |
| 5911 | Simular | Simular | Bloqueado | Bloqueado |
| 5954 | Simular | Simular | Bloqueado | Bloqueado |
| 6160 | Simular | Simular | Bloqueado | Bloqueado |
| 6397 | Simular | Simular | Bloqueado | Bloqueado |
| 6421 | Simular | Simular | Bloqueado | Bloqueado |
| 6447 | Simular | Simular | Bloqueado | Bloqueado |
| 6475 | Simular | Simular | Bloqueado | Bloqueado |
| 6479 | Simular | Simular | Bloqueado | Bloqueado |
| 6518 | Simular | Simular | Bloqueado | Bloqueado |
| 6530 | Simular | Simular | Bloqueado | Bloqueado |
| 6535 | Simular | Simular | Bloqueado | Bloqueado |
| 6994 | Bloqueado | Bloqueado | Bloqueado | Bloqueado |
| 7874 | Simular | Simular | Bloqueado | Bloqueado |
| 7875 | Simular | Simular | Bloqueado | Bloqueado |
| 7876 | Bloqueado | Bloqueado | Bloqueado | Bloqueado |
| 7880 | Simular | Simular | Bloqueado | Bloqueado |
| 7931 | Simular | Simular | Bloqueado | Bloqueado |
| 7940 | Simular | Simular | Bloqueado | Bloqueado |
| 7978 | Simular | Simular | Bloqueado | Bloqueado |
| 7980 | Bloqueado | Bloqueado | Bloqueado | Bloqueado |
| 7987 | Simular | Simular | Bloqueado | Bloqueado |
| 7990 | Bloqueado | Simular | Indisponível | Indisponível |
| 7991 | Bloqueado | Simular | Indisponível | Indisponível |
| 7992 | Bloqueado | Simular | Indisponível | Indisponível |
| 7999 | Simular | Simular | Indisponível | Indisponível |
| 8515 | Bloqueado | Bloqueado | Bloqueado | Bloqueado |

### Artefato preservado
ID 17606053121; ZIP SHA-256 `847fd295ddd1eb2e661c5cc7b646ce7f4f7c682659aa1d756f0c3f7c8e94f6de`. Cópia imutável `evidencia-periodos-v935-7.zip` contém o JSON integral. SHA-256 JSON: `f9693d4ff3cd3a76d6c2d5a1af357a723906d7694eb2e63d4901ed8347fbb4dc`.
