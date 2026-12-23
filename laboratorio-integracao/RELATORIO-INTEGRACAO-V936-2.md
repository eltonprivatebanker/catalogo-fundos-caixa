# Radar Fundos V936.2 — ciclo de 21/12/2026

23/12/2026 · Branch `homologacao-integracao-v936-2` · modo experimental. Sem publicação, homologação comercial ou promoção automática.

## Correção e evidências

A coleta original do ciclo 51269828033 utilizava a API oficial do BCB (SGS 12) com requisição urllib padrão e janela iniciada no primeiro dia do mês. A auditoria independente retornava HTTP 403. Padronizamos a mesma fonte e formato de consulta, restringindo os dados usados na prova ao intervalo exato 04/11/2025–21/12/2026. Não alteramos fórmulas, calendário de referência ou condições de bloqueio. Não há tentativa de contornar erro 403 ou estimar CDI.

A execução [51280037060](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51280037060) obteve resposta original, de SHA-256 `afe6a9deee849ff45f252be3ffe2104c9d517b897be7b1f3bcd314512a523cb2`, conciliou 282 observações de CDI com 282 datas esperadas ajustadas (dois extras documentados do calendário 2025) e refez a prova de 31 fundos defasados. O pacote gerado teve o hash e sua origem verificados antes da integração. A evidência bruta, manifesto e prova comprimida foram fixados em `laboratorio-integracao/evidencia-periodos-v936-2/`.

Snapshot fonte: commit `70ab2d27deab92862aab9d1c7f1a02cc003178c0` da branch original Testes-da-versão-01. Hash da base financeira original `39c4be004b3cb5d80298ed91e2619d7c62228fc8e6e1057e398c176ca9a80d02`. Hash do candidato `a0572049bb1a8bdd0f3b4e0c06b82020622db406cdd93ed4c39d84d2a6cda7f9`. Copiados os blobs de dados originais correspondentes exclusivamente para a branch de homologação; nenhuma promoção ou alteração na origem.

## Cobertura e pendências

210 fundos; 840 objetos de período, sendo 49 simulados (23 no dia e 26 no mês, em 26 fundos) e 791 preservados, inclusive ausências. Zero cotas publicadas alteradas pelo modelo e zero promoções.

| Período | 21/12 | 08/12 | Indisponíveis |
|---|---:|---:|---:|
| Dia | 196 | 8 | 6 |
| Mês | 199 | 5 | 6 |
| Ano | 157 | 26 | 27 |
| 12 meses | 157 | 26 | 27 |

### Fila objetiva para a próxima rodada

- Quatro fundos com documento prioritário pendente: SIART 6994, 7876, 7980, 5842. Obter documentação oficial e reconciliar identidade/eventos, sem dispensar prova.
- SIART 8515: menos de duas âncoras exatas. Solicitar histórico oficial comercial/cotas da Asset e reconciliar.
- SIART 7990, 7991, 7992: rentabilidade anterior do dia não reproduzida; no mês foi possível simular. Revisar série e intervalo de origem.
- Ano e 12 meses: 27 bloqueios e quatro ausências preservadas dentre os 31 defasados. Motivos podem se sobrepor (18 âncoras pendentes no intervalo, 13 saltos históricos sem autorização, quatro documentos e uma falta de âncoras suficientes). Não flexibilizar as travas sem evidência nominal.
- Seis fundos sem cota exigem fonte específica ou vínculo cadastral.

## Interface

Atualização da ponte experimental, Catálogo, Comparador, Rankings e exportações, com datas reais por período. O teste de integridade impede mistura entre o pacote de 21/12 e dados de outro ciclo. Os filtros comerciais e documentos da V936.1 permanecem intactos. Dados cadastrais históricos não asseguram condições vigentes. Comparações incompatíveis continuam bloqueadas.

[Testes completos 51280686634](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51280686634): Chromium desktop 1440×900 e mobile 390×844/360×800, downloads CSV/XLSX, impressão no navegador, cadastro e documentos, modo padrão, Mercado e rejeição de adulteração — aprovados sem erros nativos. Capturas e arquivos do teste estão no artefato 17640791860, com retenção de 14 dias.

Base principal e versão publicada não foram alteradas. A branch original de testes teve commit diagnóstico automático independente do nosso trabalho (`468f285ca158aef69f8094603226ef9a5d5b1dc2`, github-actions[bot]); o ponteiro financeiro continuou idêntico durante a verificação. Workflow de candidato é somente leitura, executável por push controlado; ativação de cron e publicação exigem autorização futura. O próximo ciclo deve reconstruir a prova e integrar o candidato validado, sem substituir dados silenciosamente.
