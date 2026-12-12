# V933.2 — reconstrução financeira independente
 
Laboratório somente leitura; não substitui o catálogo nem a prévia V933.0. A fonte comercial continua sendo a CAIXA; nomes, categorias e benchmark são copiados da referência anterior, e nenhum outro campo comercial é reescrito. O relatório não é uma nova base para consumo público.

## Método
- Validar a prévia V932.9.5 por hash e o relatório cadastral V933.1.2.1 pela origem comum.
- Usar CNPJ financeiro e ID de subclasse, sem escolher cotas por semelhança de nomes/valores. Exigir classe ativa única e subclasse ativa quando aplicável. Vínculo preliminar atual não comprova continuidade histórica.
- Coletar informes diários mensais da CVM desde 35 dias antes do alvo de 12 meses até a maior referência da prévia; coletar CDI diário SGS 12 no mesmo intervalo.
- Preservar as referências originais para comparação e simular uma referência final comum. Sem cota oficial na referência, não preencher. Excluir duplicatas e cotas inválidas.
- Dia: cota anterior na data anterior do calendário SGS; mês/ano: último dia do mês/ano anterior; 12m: aniversário civil (ajuste de fevereiro bissexto). Para mês/ano/12m escolher cota anterior ou igual ao alvo, no máximo sete dias antes, e exigir cotas nos dias SGS do intervalo. Não interpolar, não anualizar.
- Retorno: (cota final/cota base - 1)*100. CDI: produto de (1+taxa diária/100) no intervalo (base,fim], menos 1, vezes 100. Percentual CDI: retorno/CDI*100.
- Comparar com a prévia somente quando base, fim e quantidade de dias CDI coincidem. Tolerância absoluta de 1e-7 pontos percentuais nos três indicadores.
- Registrar séries, taxas, hashes dos arquivos oficiais, datas e diferenças. A janela de observações SGS não substitui a verificação independente de feriados e completude do calendário.

## Execução
O workflow `.github/workflows/reconstrucao-v933-2.yml` testa os cálculos, executa as auditorias anteriores e gera artefatos de conferência e reconstrução. Permissão apenas de leitura. Se uma fonte falhar, o job falha; não há fallback para valores estimados.

## Limites
FII exige fonte própria; identidades sem candidato ou pré-operacionais ficam sem cálculo. Uma série reproduzida não comprova vínculo comercial, continuidade histórica, tratamento de eventos ou homologação. A fonte Asset permanece como evidência divergente, não como insumo para cálculo. Nenhum índice é automaticamente publicado. A auditoria de completude de calendário, eventos extraordinários, documentos e aprovação explícita permanece necessária antes de promoção.
