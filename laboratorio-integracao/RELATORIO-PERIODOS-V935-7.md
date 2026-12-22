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
