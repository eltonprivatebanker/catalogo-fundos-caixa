# V936.9 — restauração estrutural do Radar Fundos (etapa 1)

A V936.8 usa um workspace alternativo dentro de `#v936-host` (shadow DOM). A função
`keepIsolation` esconde `#sec-fundos`, `#comparWorkspaceV723` e `#rankingsSection`
quando `data-v936` está ativo. Por esse motivo, ajustes no CSS do workspace não
restauram as funcionalidades nativas (chips, filtros avançados, tabela, painéis,
documentos, seleção integrada e cartões mobile).

## Entregue nesta etapa de validação (não publicada)

- Ponte de leitura entre as 210 linhas comerciais nativas e o modelo de períodos já autorizado, com chave SIART + CNPJ.
- Cota publicada e observada separadas, 4 referências independentes, ausências e retificações preservadas.
- Ranking limitado ao grupo exato de mesma base/fim/CDI/dias; compatibilidade de comparação delegada à fonte canônica.
- Integração opt-in diagnóstica no carregador nativo, sem tocar na exibição vigente, no cron, no PWA ou na fonte financeira.
- Teste local dos 840 períodos, incluindo 52 referências distintas da data de cota, 3 retificações e 66 períodos indisponíveis.

## Próximas etapas — bloqueios para publicação

1. Adaptar as células e cartões do catálogo nativo, seus detalhes, busca, filtros de data e exportação ao contrato explícito. Nunca usar a data única da cota como referência de todos os retornos.
2. Reconectar comparador à seleção original, calcular elegibilidade de cada intervalo pela ponte e suprimir destaque/CDI se não comparável.
3. Reconectar rankings aos grupos canônicos sem combinar intervalos divergentes; preservar filtros comerciais.
4. Validar navegação, seleção, paginação, documentos, exportações, detalhes e Mercado em desktop e mobile, incluindo larguras 360/390/800/1440/1920 e temas.
5. Somente liberar a interface original após revisão visual e validação integral. A contingência técnica não é a versão pública.

Esta etapa não declara o layout restaurado. As interfaces nativas continuam isoladas até a implementação e testes completos dos renderizadores. Nenhuma mudança na branch publicada.
