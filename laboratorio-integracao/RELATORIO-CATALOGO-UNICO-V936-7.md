# V936.7 — Consolidação do catálogo público

Links públicos antigos (`financeiro=atual`, `anterior`, `previa`, `periodos` ou valor desconhecido) normalizam a URL para a apresentação atual antes do carregamento. São preservados a navegação pela hash, os parâmetros não relacionados e o histórico do navegador. O modo legado continua disponível para diagnóstico e contingência explícita, acrescentando `contingencia=tecnica` ao respectivo parâmetro financeiro. Isso não é um controle de acesso nem altera a visibilidade pública do repositório.

Não há mais links públicos para o catálogo anterior nos estados de erro da integração. Falhas de integridade mantêm a tela bloqueada e exibem somente uma ação para tentar novamente, sem misturar dados ou apresentar uma fotografia antiga como atual. Não foram alterados os dados nominais, datas, fontes, cálculos, cron, ponteiros, publicação seletiva, filtros comerciais, interface de comparação ou critérios de validação financeira. O módulo mensal FII permanece estático, auditado, com competência nov/2026; sua automatização é uma etapa separada.

Os testes exercitam URLs antigas e atuais, desktop e mobile, valores FII, rotas por hash, contingência, bloqueio de dados adulterados e recuperação após nova tentativa. O teste do pipeline automático continua exercitando os quatro modos, com a chave de contingência explícita nos modos legados.
