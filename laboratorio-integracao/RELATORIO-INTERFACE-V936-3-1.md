# V936.3.1 — Interface pública sem marcadores operacionais

- Remove a faixa técnica de versão, o atalho permanente à base anterior, a contagem de períodos atualizados, o filtro de estado interno e os sufixos técnicos do catálogo, comparador, rankings e detalhes.
- Prioriza a data real mais recente do período selecionado, com ordenação nominal no empate. As datas anteriores continuam identificadas e a ausência de dados é declarada. Os dois tipos de cota e as restrições de comparabilidade permanecem diferenciados.
- O aviso de cadastro comercial histórico e as fontes continuam visíveis, sem a nomenclatura do processo de publicação.
- Não altera o payload, autorização, ciclo, ponte, auditoria, dados comerciais, exportações, agenda de atualização nem o ponteiro de dados. Os estados técnicos continuam disponíveis na evidência e exportações.
- Em caso de falha, bloqueia a apresentação de dados não verificados com uma mensagem genérica e recuperação explicitamente opcional. As exceções continuam no console.
- Validação: workflow independente verifica a integridade exata dos arquivos financeiros e testa desktop (1440), mobile (390 e 360), filtros de data, comparador, rankings, detalhes, exportações, falha de integridade e transição para ciclo posterior.

**Compatibilidade de cache:** o index referencia nomes novos de módulo, HTML e CSS. Os quatro recursos anteriores são preservados integralmente para que um index antigo em cache não se misture ao novo DOM. A proteção do ciclo posterior permanece, com uma mensagem de usuário simplificada.
