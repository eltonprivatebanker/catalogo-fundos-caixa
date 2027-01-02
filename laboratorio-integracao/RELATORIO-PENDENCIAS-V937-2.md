# Auditoria V937.2 — pendências financeiras de 30/12/2026

Diagnóstico isolado, sem autorização de publicação, homologação ou alteração de cálculo. Base pública: run 53243252473-1, SHA-256 03ee9e396bafa32839fe88b54611055c872e92a3800dd894ad98bc015d2e4bbd.

- Execução independente: [53244865955](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/53244865955), concluída com sucesso.
- Artefato: `auditoria-pendencias-v937-2`, ID 18444780316, digest SHA-256 f2e4cb63dfa190e2db95741d24c02b4c31a5ebbbb6e5c25ca4bca0942665fb02.
- 14 arquivos mensais CVM, de novembro/2025 a dezembro/2026, e SGS 12, com o calendário e os cálculos existentes.
- Resultado: 29 rentabilidades reproduzidas, 2 cotas anteriores divergentes, 3 rentabilidades divergentes, 6 sem série/identidade auditável. Não foi promovido nenhum fundo.
- Primeira prioridade: os 6 P4 (5902, 5563, 5567, 5397, 6160, 6530) tiveram cota anterior, nova cota e retornos reproduzidos; o verificador recorrente ainda bloqueia saltos históricos. Preparar uma política nominal com cada evento exato documentado, sem exceções genéricas. Os 2 candidatos 6447 e 5842 também têm saltos pendentes e não devem ser incluídos automaticamente no lote P4.
- As 3 carteiras quantitativas 7990/7991/7992 têm períodos independentes já tratados em pacote nominal; investigar a divergência antes de substituir valores. Não misturar rentabilidades de datas diferentes.
- Os 2 casos 7877 e 8503 exigem reconciliar a cota anterior com o informe oficial, mantendo a base publicada até comprovação.
- Os 3 FIIs (5859, 6589, 6360) exigem fonte própria; 7938 e 5053 exigem vínculo cadastral; 8512 foi classificado como pré-operacional na origem.

## Registro individual

| SIART | Fundo | Referência publicada | Diagnóstico | Verificador recorrente | Saltos ≥10% |
|---|---|---|---|---|---:|
| 5902 | CAIXA FIF INDEXA OURO MULTIMERCADO LP - RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 5490 | CAIXA FIC FIF ESTRATEGICO MULTIMERCADO LP RESP LTDA | 2026-12-24 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 5563 | CAIXA EXPERT VINCI VALOR RPPS FIC FIF ACOES - RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 5567 | CAIXA FIF ACOES CONSUMO RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 2 |
| 5911 | CAIXA EXPERT BTG PACTUAL X 10 FIC FF MM LP - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 5397 | CAIXA FIF ACOES CONSTRUCAO CIVIL RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 2 |
| 6160 | CAIXA EXPERT VINCI VALOR DIVIDENDOS RPPS FIC FIF ACOES - RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 6530 | CAIXA FIF ACOES INDEXA SETOR FINANCEIRO RESP LTDA | 2026-12-24 | Reproduzido; política pendente | salto_historico_revisar | 2 |
| 7940 | CAIXA EXPERT ABSOLUTE CRETA FIC FIF RF CRED PRIV LP - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7877 | CAIXA FIC FIF FOF SMART LONG SHORT LP RESP LTDA | 2026-12-21 | Cota anterior divergente | Não executado | 0 |
| 6397 | CAIXA EXPERT CLARITAS VALOR FIC FIF AÇÕES - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 6475 | CAIXA EXPERT SPX NIMITZ FIC FIF MM - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7987 | CAIXA EXPERT VOX DESENV SUSTENTAVEL IS RF CRED PRIV LP - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 6421 | CAIXA FIC FIF ACOES ACOES MULTIGESTOR RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 6535 | CAIXA EXPERT GIANT ZARATHUSTRA FIC FIF MM - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7874 | CAIXA FIC FOF SMART MACRO MM LP RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7992 | CAIXA CARTEIRA QUANTITATIVA UNO FIC FIF MM LP - RESP LTDA | 2026-12-08 | Rentabilidade divergente | ancoras_asset_divergentes | 0 |
| 6994 | CAIXA EXPERT VERDE AM ACOES FIC FIF ACOES - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 2 |
| 5954 | CAIXA FIC FOF SMART MULTIESTRATEGIA MM RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7938 | CAIXA EXPERT ARX IPCA DEB INCENT FIC FIF RF CRED PRIV - RESP LTDA | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 6518 | CAIXA FIC FIF MULTIGESTOR GLOBAL EQUITIES IE MM RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7991 | CAIXA CARTEIRA QUANTITATIVA QUALI FIC FIF MM LP - RESP LTDA | 2026-12-08 | Rentabilidade divergente | ancoras_asset_divergentes | 0 |
| 7876 | CAIXA FIC FOF SMART LONG BIAS MM RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 7980 | CAIXA EXPERT HASHDEX NASDAQ CRYPTO INDEX FIC FIF MM - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 5053 | CAIXA FIF SEBRAE RF LP - RESP LTDA | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 6447 | CAIXA FIF ACOES BANCO DO BRASIL PLUS RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 3 |
| 7875 | CAIXA EXPERT PIMCO INCOME IE FIC FIF MM LP - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7990 | CAIXA CARTEIRA QUANTITATIVA DUO FIC FIF MM LP - RESP LTDA | 2026-12-08 | Rentabilidade divergente | ancoras_asset_divergentes | 0 |
| 7999 | CAIXA EXPERT VINLAND DEB INCENT FIC FIF RF CRED PRIV - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 8503 | CAIXA FOF SMART DEBENTURES INCENTIVADAS CDI RF CRED PRIV LP - RESP LTD | 2026-12-23 | Cota anterior divergente | Não executado | 0 |
| 5859 | CAIXA RIO BRAVO FUNDO DE FII | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 7931 | CAIXA FIF FIC EXPERT SULAMERICA RF CRED PRI LP - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 6479 | CAIXA FIC FIF FUNCIONARIOS ESTRATEGIA LIVRE MM LP RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 8512 | CAIXA EXPERT ARX INCOME FIC ACOES - RESP LTDA | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 6589 | FII CAIXA CARTEIRA IMOBILIÁRIA | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 7880 | CAIXA FIC FIF FOF SMART CRED PRIV MM LP RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 7978 | CAIXA EXPERT RB ASSET CDI DEB INC FIC FIF RF CRED PRIV - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |
| 6360 | CAIXA RIO BRAVO FUNDO DE FII II | — | Sem série auditável / identidade pendente | Não executado | 0 |
| 5842 | CAIXA BRASIL ETF IBOVESPA FIF ACOES - RESP LTDA | 2026-12-08 | Reproduzido; política pendente | salto_historico_revisar | 1 |
| 8515 | CAIXA IMPULSO DEBENT INCENT FIF RF LP - SINGULAR | 2026-12-08 | Reproduzido; política pendente | ancoras_asset_divergentes | 0 |

O diagnóstico é evidência técnica, não liberação para contratação. A política recorrente e os ponteiros públicos permanecem inalterados.
