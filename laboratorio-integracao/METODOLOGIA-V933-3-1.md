# V933.3.1 — fila individual de homologação

## Calendário
A janela auditada de 04/11/2025 a 09/12/2026 contém 274 observações SGS 12, contra 272 datas do calendário regular de negociação. Os boletins oficiais B3 de [24/12/2025](https://arquivos.b3.com.br/bdi/download/bdi/2025-12-24/BDI_02_20251224.pdf) (nº 248) e [31/12/2025](https://arquivos.b3.com.br/bdi/download/bdi/2025-12-31/BDI_02_20251231.pdf) (nº 252), página 1 de ambos, registram DI Over de 14,90% a.a. e fator diário exibido 1,000551. A taxa convertida para base 252 coincide com 0,055131% a.d. do SGS na precisão divulgada. A [metodologia B3](https://www.b3.com.br/pt_br/market-data-e-indices/indices/indices-de-segmentos-e-setoriais/di/metodologia-de-apuracao-da-taxa/) contempla apuração em datas especiais. O motor utiliza as evidências transcritas exclusivamente nessas datas, não adiciona observações à série e não aplica essa exceção automaticamente a outros anos. Esta conciliação de calendário não equivale à verificação de todos os valores diários.

## Fila e documentos
P0: produto sem série diária; P1: exceção financeira (âncora, divergência ou salto); P2: documento prioritário sem exceção financeira identificada; P3: revisão regular. Os grupos são mutuamente exclusivos. Os 1.525 vínculos documentais não representam necessariamente 1.525 documentos distintos. Classificação por metadados, escopo CNPJ/subclasse, competência, proximidade de salto (+/-7 dias), tipo documental e resultado de auditoria. Proximidade temporal não comprova causalidade. Documentos de outra subclasse não são atribuídos como evidência financeira do produto. Documentos no nível da classe exigem conferência de abrangência.

Nenhum conteúdo de documento foi homologado nesta etapa; ausência de alerta não prova ausência de evento. A fila contém todos os 210 produtos, motivos, períodos disponíveis, documentos, links e evidências de divergência. A decisão requer leitura documental, comprovação histórica, tratamento das exceções, aprovação explícita e testes de regressão/rollback.

## Execução
Workflow isolado [48937346973](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/48937346973); utiliza os artefatos originais das execuções 48937062378 e 48935412122, verificados por SHA-256. Não modifica catálogo, dados comerciais, interfaces ou política de publicação.
