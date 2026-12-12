# ETTJ V7 — infraestrutura controlada

## Estado inicial
- Consulta pública ANBIMA confirma a referência de 11/12/2026; janela pública limitada a cinco dias úteis. A tentativa HTTP no ambiente de desenvolvimento falhou por DNS. Não houve recuperação de outras datas oficiais.
- Endpoint Feed: https://api.anbima.com.br/feed/precos-indices/v1/titulos-publicos/curvas-juros
- Documentação: https://developers.anbima.com.br/pt/documentacao/precos-indices/apis-de-precos/titulos-publicos/
- Publicação diária a partir das 20h, conforme documentação. O endpoint sem data retorna a última referência disponível, não necessariamente hoje.
- A licença deve autorizar acesso, armazenamento e eventual redistribuição. Acesso institucional não implica permissão para publicar em site público.

## Testes locais (Node.js 20+)
Baixe pipeline.mjs e execute em uma pasta fora do repositório Git.

```powershell
node .\pipeline.mjs --self-test
node .\pipeline.mjs --probe
```

O primeiro usa dados sintéticos exclusivamente para verificar regras matemáticas e estruturais. O segundo faz um GET único da página pública e informa apenas metadados técnicos, sem baixar histórico.

## Feed contratado (somente se autorizado)
Use variáveis de ambiente ANBIMA_CLIENT_ID e ANBIMA_CLIENT_SECRET no computador privado; não cole credenciais no chat ou no GitHub. Configure-as por meio seguro da sua organização. Depois:

```powershell
node .\pipeline.mjs --collect --autorizado
node .\pipeline.mjs --collect --autorizado --data 2026-12-11
```

O histórico e o status são gravados em $HOME/.ettj-privado, com bloqueio de execução simultânea. Uma data repetida idêntica é ignorada; alteração conflitante exige revisão. A exigência de cobertura mínima é uma regra conservadora do laboratório, não garantia de integralidade oficial. Uma curva incompleta pode ser rejeitada e revisada manualmente. Se o processo for interrompido abruptamente, verifique se não há outro coletor em execução antes de remover eventual arquivo .lock.

Importe historico-feed.json na Central de Controle do laboratório somente no navegador autorizado. Dados não são enviados ao servidor. Se a data inicial coincidir com a amostra e houver diferença de precisão ou cobertura, a importação bloqueia a substituição para conferência.

## GitHub Actions
Rotina de testes sem segredos e sem dados financeiros publicados. Nenhum cron. Nenhuma coleta contratada nesse repositório público. Agendamento de produção deve ocorrer em ambiente privado após homologação, calendário de publicação e autorização contratual. Um repositório público não é local adequado para arquivos contratados, mesmo em branches de teste.
