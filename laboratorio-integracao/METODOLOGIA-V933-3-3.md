# V933.3.3 — pré-homologação técnica em lote

Execução de referência: [48952947120](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/48952947120), cota comum 10/12/2026. Fila documental histórica: V933.3.1 (09/12). O processamento mantém a fila anterior intacta; não afirma que os documentos, eventos ou calendário foram reavaliados até 10/12.

Cruzamento por SIICO e CNPJ/subclasse com validação dos hashes, inventário, identidade proposta, âncoras, reprodução das cotas e dos períodos, cobertura e novo retorno diário. Prioridade P3 anterior é condição de triagem, não aprovação. Retornos anuais indisponíveis são explicitados. Variação absoluta >= 10% na nova data bloqueia a pré-validação técnica e não prova evento extraordinário. Testes negativos verificam cota, identidade e salto.

O relatório persistente é somente experimental e mantém todos os flags de publicação, aplicação e homologação falsos. Não altera interface desktop/mobile, política de publicação, base comercial, snapshots ou workflows existentes. O workflow executa apenas na branch de testes; registra exclusivamente o relatório se os testes passarem, sem push forçado. Artefato de origem fixo com retenção limitada; futuras execuções exigem nova referência e novos hashes. A rotina diária existente permanece intacta.

Antes de homologar: reauditar calendário e eventos na nova janela, confirmar continuidade e vínculo comercial, revisar documentos prioritários e exceções, validar regressão e rollback e obter aprovação explícita. Nenhum dado gerado autoriza contratação.
