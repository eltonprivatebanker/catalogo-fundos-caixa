# V934.3 — Resultado da auditoria residual (16/12/2026)

## Evidência e escopo

- Execução isolada: [GitHub Actions 49936235244](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/49936235244), conclusão success.
- Referência CVM: 14/12/2026; universo residual: 74 de 210 produtos. Os 136 já publicados devem permanecer intactos.
- Artefato da auditoria: 17061668408; SHA-256 do ZIP: `df392244aa4145fcb6cf7addbd192d59add79eb01e9e0160956e4c6af1be1e96`.
- Origem: execução 49930214972, artefato 17060700807, SHA-256 do ZIP `3733991a568bf68f2f4e35bb0c480c747474c7e77e02f498c6c2f36707405e0a`.
- Coleta independente CVM/BCB, verificação de identidade, calendário, períodos e âncoras; inspeção contextual dos 14 documentos P2 extraídos. A execução não tem autorização de publicação.

## Resultados

| Resultado estrito | Produtos |
|---|---:|
| Série aprovada na verificação independente | 12 |
| Variação histórica atípica | 36 |
| Âncoras CAIXA Asset versus CVM divergentes, sem salto prioritário | 20 |
| Sem série disponível | 6 |
| Total | 74 |

Os 68 fundos com cotas antigas têm observação bruta de 14/12 e passaram na triagem de identidade. Dos 25 com âncoras divergentes, cinco também apresentam saltos; o resumo conta cada fundo apenas pela primeira falha. Dos 31 P1 no grupo com candidata de 14/12, 30 têm alerta em 26/10; a causa ainda não foi demonstrada.

## Revisão documental do P2

Os 14 PDFs foram recuperados e vinculados ao CNPJ correspondente. A leitura contextual complementa a triagem automática; não implica homologação comercial nem prova de ausência de todos os eventos possíveis.

| SIICO | Fundo (nome curto) | Parecer restrito à atualização financeira |
|---|---|---|
| 5405 | Equilíbrio MPE | Candidato à próxima homologação controlada; documento sobre Oi, impacto provisionado em 2023 e sem novo efeito financeiro na comunicação de 11/11/2025. |
| 5406 | Supremo | Mesmo tipo de comunicação. |
| 5565 | Relacionamento Personal | Mesmo tipo de comunicação. |
| 58 | Executivo | Mesmo tipo de comunicação. |
| 83 | Personal | Mesmo tipo de comunicação. |
| 84 | Especial | Mesmo tipo de comunicação. |
| 89 | Investidor | Mesmo tipo de comunicação. |
| 5833 | Título Público MPE | Mesmo tipo de comunicação. |
| 5834 | E-Fundo | Mesmo tipo de comunicação. |
| 5410 | Fidelidade II | Duas comunicações de abertura de aplicações em novembro/dezembro de 2025, sem ajuste de cota descrito. |
| 5940 | Indexa Tesouro Selic | Comunicação de abertura de aplicações em dezembro de 2025, sem ajuste de cota descrito. |
| 6608 | Capital Protegido Cíclico III | Manter revisão individual da estratégia estruturada e das condições de fechamento e carência; série matematicamente aprovada, mas parecer documental ainda pendente. |

Os 11 primeiros podem ser encaminhados para homologação controlada, preservando o cadastro comercial e sem inferir situação atual de abertura a partir de documentos históricos. A decisão final de inclusão depende de aprovação explícita, comprovação de continuidade/vínculo e testes de regressão e rollback, conforme metodologia anterior.

## Próximas etapas

1. Homologar lote nominal de até 11 fundos em ambiente de testes, com evidências vinculadas por SIICO/CNPJ; testar a expansão 136 → 147 apenas se todas as verificações finais passarem. Não relaxar regras para o restante.
2. Investigar os 36 casos de saltos e os 25 fundos com âncoras divergentes (cinco sobrepostos); não impor alinhamento por datas sem evidências.
3. Tratar os seis sem série em rotas específicas, inclusive três FIIs.
4. Manter publicação bloqueada até aprovação e ensaio de regressão; nunca alterar valores previamente publicados para simular atualização.

**Homologados/publicados por V934.3: zero.** Este documento registra a auditoria e uma recomendação técnica de próximo lote, não uma autorização de promoção.
