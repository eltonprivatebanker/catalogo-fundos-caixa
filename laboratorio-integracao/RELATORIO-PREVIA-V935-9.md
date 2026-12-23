# V935.9 — Prévia visual isolada
HTML autônomo para download e abertura no navegador; sem requisições externas, credenciais ou atualização de dados. Reusa exatamente a evidência V935.8, verifica SHA-256 do ZIP e JSON na geração e do payload descomprimido na abertura, rejeita dados adulterados. Não é importado pelo site publicado.

## Interface
- Catálogo com 210 produtos, busca, filtros por categoria/estado/período/data, paginação, detalhes, cotas publicada e CVM observada separadas, datas e estados por período.
- Comparador de dois a seis fundos, inclusão/remoção/limpeza, cabeçalho com identidade, coluna de indicador fixa durante rolagem horizontal. Apenas grupos equivalentes exibem rentabilidades lado a lado, e incompatibilidades mostram datas sem valores comparáveis.
- Rankings por período, intervalo e categoria, com ordenação de precisão decimal do modelo V935.8. Nenhuma mistura de referências.
- Cores e visual próprios do Radar Fundos (navy/dourado), tema escuro/claro, navegação desktop e inferior mobile, listas responsivas sem alterações nos arquivos de interface existentes. Não inclui abas Mercado ou demais funções financeiras: escopo de teste restrito às três telas.
## Testes
A rotina isolada gera novamente o HTML e compara com a cópia no repositório. Usa Playwright/Chromium, dimensões desktop 1440×900 e mobile 390×844 e 360×800, abertura local offline, filtros, detalhes, seleção 2–6, comparação incompatível, grupos de ranking, paginação, tema, ausência de requisições externas e falha fechada sob adulteração do payload.

## Resultado da validação
- Execução [51203572528](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51203572528): concluída com sucesso. A regeneração reproduziu o HTML byte a byte; SHA-256 do HTML: `7decba33c7372b5f7735d565e9b7aed20f24593a9a63e516690f00ea4eebe833`.
- Evidência do teste: 210 fundos, 49 períodos simulados em 26 fundos. Chromium em 1440×900, 390×844 e 360×800; testes funcionais e de integridade aprovados. Capturas conferidas em desktop e mobile, inclusive modo claro, detalhes, ranking e comparador de seis fundos. No comparador estreito, a consulta aos fundos fora da área visível se dá por rolagem horizontal interna.
- Nenhuma requisição externa durante os testes; tentativa de adulteração do payload bloqueada.
- [Artefato da execução (ZIP temporário)](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51203572528/artifacts/17608199740), SHA-256 `5ff48a41c90d435b8b0d542b70d8d6ae41c8ded792ac514b34acc11eecfaf147`; inclui HTML e capturas. O HTML versionado neste diretório permanece disponível na branch.
- Limites: teste em Chromium, sem validação em Safari/Firefox ou aparelhos físicos; a prévia não substitui um teste de integração com a interface e os pipelines existentes. Nenhum cálculo, arquivo da interface publicada ou branch de produção foi alterado. A integração V936 é uma etapa futura e depende da aprovação da prévia.
