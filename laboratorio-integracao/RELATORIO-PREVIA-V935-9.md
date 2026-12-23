# V935.9 — Prévia visual isolada
HTML autônomo para download e abertura no navegador; sem requisições externas, credenciais ou atualização de dados. Reusa exatamente a evidência V935.8, verifica SHA-256 do ZIP e JSON na geração e do payload descomprimido na abertura, rejeita dados adulterados. Não é importado pelo site publicado.

## Interface
- Catálogo com 210 produtos, busca, filtros por categoria/estado/período/data, paginação, detalhes, cotas publicada e CVM observada separadas, datas e estados por período.
- Comparador de dois a seis fundos, inclusão/remoção/limpeza, cabeçalho com identidade, coluna de indicador fixa durante rolagem horizontal. Apenas grupos equivalentes exibem rentabilidades lado a lado, e incompatibilidades mostram datas sem valores comparáveis.
- Rankings por período, intervalo e categoria, com ordenação de precisão decimal do modelo V935.8. Nenhuma mistura de referências.
- Cores e visual próprios do Radar Fundos (navy/dourado), tema escuro/claro, navegação desktop e inferior mobile, listas responsivas sem alterações nos arquivos de interface existentes. Não inclui abas Mercado ou demais funções financeiras: escopo de teste restrito às três telas.
## Testes
A rotina isolada gera novamente o HTML e compara com a cópia no repositório. Usa Playwright/Chromium, dimensões desktop 1440×900 e mobile 390×844 e 360×800, abertura local offline, filtros, detalhes, seleção 2–6, comparação incompatível, grupos de ranking, paginação, tema, ausência de requisições externas e falha fechada sob adulteração do payload.
