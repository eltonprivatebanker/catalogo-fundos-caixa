# V933.2.1 — Reauditoria financeira independente

Origem: execução V933.2 [48935412122](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/48935412122), artefato 16600300650, SHA-256 do ZIP bee0e709223a81f30786287c5ec8eb8e0a09ac9c2e183884587c151a02c6812d. A nova rotina valida os hashes dos dois JSONs do artefato original e a referência histórica da prévia.

## Resultado integral
210 produtos; 204 séries com cota em 09/12/2026; 52.031 observações de cotas; 274 taxas CDI SGS 12; 14 arquivos mensais CVM. 774 cálculos comparáveis em cada uma das duas modalidades, 66 indisponíveis em cada modalidade. Reauditoria independente com frações exatas: 1.548 cálculos reproduzidos. Comparação com a prévia original: 771 de 774 concordantes; três diferenças exclusivamente no dia.

| SIICO | Fundo | Cota-base implícita na prévia (07/12, arredondada) | Cota-base CVM (07/12) | Retorno prévio % | Retorno reconstruído % | Delta retorno p.p. | Delta percentual CDI p.p. |
|---|---|---:|---:|---:|---:|---:|---:|
| 7992 | Uno | 1,078834 | 1,078848 | 0,02641741 | 0,02511939 | -0,00129802 | -2,555768 |
| 7991 | Quali | 0,993140 | 0,993234 | -0,08850716 | -0,09796282 | -0,00945566 | -18,617897 |
| 7990 | Duo | 1,049548 | 1,049689 | -0,03372881 | -0,04715682 | -0,01342802 | -26,439355 |

CDI diário igual a 0,050788% e cotas finais de 08/12 coincidentes. A cota-base anterior é inferida algebricamente do retorno, não uma observação recuperada da fonte anterior. Não afirmar reapresentação de cotas sem evidência da versão histórica.

## Grupos na referência comum
Dia: 204, CDI 0,050788%; mês: 204, CDI 0,3560581371%; ano: 183, CDI 13,1753546640%; 12m: 183, CDI 14,1148957554%. Datas de base, fim e dias CDI uniformes dentro de cada grupo. Os 21 fundos com cota mas sem histórico anual/12m permanecem indisponíveis nesses períodos.

## Refinamentos
- Auditoria racional independente de Decimal, com base obrigatória na data exata do calendário SGS para o período; sem seleção de cota anterior arbitrária.
- Separação de dois casos de identidade pendente, um pré-operacional e três FIIs.
- Preservação das 25 pendências de âncora Asset e das séries por subclasse. Não substituir a fonte comercial, nem publicar.
- Workflow isolado de leitura, vinculado ao artefato original (não depende de nova coleta mutável). Novo artefato com cálculos, grupos, divergências e gate de homologação.

## Limitações
Calendário SGS ainda exige comprovação independente de completude; vínculos atuais não certificam continuidade histórica; eventos extraordinários e documentos comerciais não homologados. O relatório não é fonte para contratação. A validade matemática não substitui a aprovação financeira. Nenhum arquivo de interface, produção, automação financeira existente ou base original foi modificado.
