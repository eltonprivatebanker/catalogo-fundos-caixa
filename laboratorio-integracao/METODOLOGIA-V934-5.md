# V934.5 — Auditoria isolada de saltos históricos

Base financeira preservada: 147 fundos de 14/12/2026, 57 de 08/12/2026, seis sem cota. Nenhuma homologação, promoção, modificação de ponteiro ou mudança do gate.

Execução [49947862588](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/49947862588), artefato 17066264737; SHA-256 ZIP: bdcb7488d91ab17c598fb43ef85a59c141c78df32317bde5fdaaa5415ce57159.

## Resultado

- 36 fundos e 42 saltos reproduzidos pela recoleta independente da CVM e BCB; 34 em 26/10, cinco em 05/10, um em 30/01, um em 05/02, um em 26/11.
- 31 com salto reproduzido; cinco também com divergência de âncora CAIXA Asset em 17/11.
- 14 documentos extraídos e lidos: quatro atas sobre demonstrações contábeis e dez comunicados sobre abertura/fechamento para aplicações; um comunicado do ETF Ibovespa (5842) apresenta datas inconsistentes. Nenhum fornece explicação quantitativa do salto.
- O boletim B3 de 26/10 comprova a queda de 13,88% do Ibovespa. IOPV de ETF de referência é evidência contextual, não confirmação do valor da cota CAIXA.

## Fila de investigação — não é aprovação

| SIICO | Referência | Saltos CVM (%) | Comparação indicativa (26/10 ou 26/11) | Próxima etapa |
|---|---|---|---|---|
| 5395 | ISE | 26/10: -20.93% | ISUS11 -20.97% | priorizar confirmacao individual |
| 5251 | PETR3 | 26/10: -24.92% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 5392 | IBX | 26/10: -21.16% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 5396 | IBX50 | 26/10: -17.02% | PIBB11 -13.30% | benchmark adicional e documentos |
| 5902 | NÃO SE APLICA | 30/01: -11.32% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 5390 | IDIV11 | 26/10: -12.69% | DIVO11 -13.38% | benchmark adicional e documentos |
| 6601 | OUTROS | 26/10: -12.32% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 5394 | IBOV | 26/10: -16.37% | Ibovespa -13.88% | benchmark adicional e documentos |
| 5563 | IBOV | 26/10: -19.98% | Ibovespa -13.88% | benchmark adicional e documentos |
| 53 | IBOV | 26/10: -13.58% | Ibovespa -13.88% | priorizar confirmacao individual |
| 5393 | PIBB11 | 26/10: -13.35% | PIBB11 -13.30% | priorizar confirmacao individual |
| 5567 | ICON11 | 05/10: 10.29%, 26/10: -25.90% | Consumo -26.39% | benchmark adicional e documentos |
| 5397 | IMOB-IMOBILIÁRIO | 05/10: 10.53%, 26/10: -32.61% | IMOB -28.63% | benchmark adicional e documentos |
| 5445 | IBOV | 26/10: -13.64% | Ibovespa -13.88% | priorizar confirmacao individual |
| 5978 | IBOV | 26/10: -25.23% | Ibovespa -13.88% | benchmark adicional e documentos |
| 6160 | IBOV | 26/10: -17.96% | Ibovespa -13.88% | benchmark adicional e documentos |
| 6530 | IFNC | 05/10: 14.07%, 26/10: -22.23% | FIND11 -22.30% | benchmark adicional e documentos |
| 6425 | NÃO SE APLICA | 26/10: -25.30% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 6591 | IDIV | 26/10: -16.79% | DIVO11 -13.38% | benchmark adicional e documentos |
| 6397 | IBOV | 26/10: -18.62% | Ibovespa -13.88% | ancora e salto |
| 6421 | IBOV | 26/10: -21.64% | Ibovespa -13.88% | ancora e salto |
| 6620 | OUTROS | 26/10: -21.60% | AGRI11 -21.60% | priorizar confirmacao individual |
| 6602 | OUTROS | 26/10: -12.37% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 6994 | IBOV | 05/10: 11.07%, 26/10: -19.77% | Ibovespa -13.88% | ancora e salto |
| 6600 | OUTROS | 26/10: -12.38% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 6478 | IBOV | 26/10: -25.29% | Ibovespa -13.88% | benchmark adicional e documentos |
| 7876 | IPCA | 26/10: -13.35% | Contexto de mercado, benchmark específico pendente | ancora e salto |
| 7980 | OUTROS | 05/02: -13.53% | Contexto de mercado, benchmark específico pendente | ancora e salto |
| 6447 | IBOV | 05/10: 10.95%, 26/10: -29.20%, 26/11: 12.54% | BBAS3 12.59% | benchmark adicional e documentos |
| 7909 | NÃO SE APLICA | 26/10: -11.20% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 6950 | OUTROS | 26/10: -23.20% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 7932 | IPCA + 5,5 | 26/10: -14.04% | Contexto de mercado, benchmark específico pendente | benchmark adicional e documentos |
| 5832 | IBOV | 26/10: -13.58% | Ibovespa -13.88% | priorizar confirmacao individual |
| 5842 | IBOV | 26/10: -13.52% | Ibovespa -13.88% | confirmar documento e tracking |
| 5398 | IBOV | 26/10: -17.55% | Ibovespa -13.88% | benchmark adicional e documentos |
| 5841 | SMLL | 26/10: -32.79% | SMAL11 -26.75% | benchmark adicional e documentos |

A fila prioritária de seis produtos (5395, 53, 5393, 5445, 6620, 5832) possui um salto cada, âncoras exatas e comparação de mercado próxima. Antes de qualquer política futura, confirmar séries/benchmark e regras de marcação individualmente. A política de bloqueio de saltos permanece idêntica.

Fonte B3: [BDI 26/10/2026](https://arquivos.b3.com.br/bdi/download/bdi/2026-10-26/BDI_00_20261026.pdf). Detalhes e hashes por fundo/documento em relatorio-auditoria-v934-5.json.
