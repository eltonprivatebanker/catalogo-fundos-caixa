# Radar Fundos V936.1 — integração experimental

**23/12/2026 · Branch exclusiva `homologacao-integracao-v936-1`.** Não homologado para uso comercial, não publicado, não aplicado ao modo padrão.

## Entrega

- Catálogo, seleção do comparador e rankings: nove filtros comerciais (risco, benchmark, estratégia, segmento/público, investidor, captação, aplicação inicial máxima, taxa de administração máxima, prazo máximo de pagamento de resgate em dias úteis). Busca também por benchmark/estratégia, ordenação por aplicação mínima (ausentes por último). O comparador não remove seleções por mudança do filtro; rankings recalculam posição dentro do intervalo e da seleção filtrada.
- 210 cadastros reconciliados por SIART, CNPJ e nome; SHA-256 do Asset e do cadastro documental conferidos antes de montar a interface. Nenhuma rentabilidade tomada do cadastro comercial. Campos ausentes permanecem indisponíveis. Condições históricas: confirmar vigência.
- Documentos: URL oficial CAIXA, identificação de SIART, deduplicação e distinção de evidência. 596 registros cadastrados no Asset, 2 conferidos na evidência existente, 769 candidatos do índice legado sem link ativo. Contagens por vínculo fundo/documento, não documentos necessariamente distintos. Não implica teste atual de disponibilidade de todos os PDFs.
- CSV, Excel (.xlsx) e versão de impressão/salvar como PDF. Exportação do conjunto filtrado completo ou dos fundos selecionados, não apenas da página corrente. Data/estado/base explícitos; retornos e CDI não saem para comparações incompatíveis; ranking restrito ao grupo selecionado. Decimais financeiros em texto exato no XLSX para evitar perda na precisão do Excel; CNPJ/SIART em texto. A impressão contém subconjunto dos campos essenciais e usa o diálogo do navegador; não gera PDF diretamente.
- Mercado e modo padrão legados preservados. O experimental só abre por `?financeiro=periodos#catalogo`; `?financeiro=atual#catalogo` retorna à base anterior. Não publicamos site novo.

## Base e bloqueio de atualização

Último ciclo com prova integral utilizado nessa branch: **18/12/2026**. 210 fundos; 840 objetos de período; 49 simulados em 26 fundos; 791 preservados (incluindo indisponíveis); 0 cotas publicadas alteradas; 0 promoções. Ano e 12 meses preservados pela política nominal.
 
A branch original de testes observava 21/12/2026 (173 cotas em 21/12, 31 em 08/12, 6 sem cota). O gerador recorrente isolado autenticou o artefato CVM run 51269828033, mas a recoleta oficial do CDI (BCB/SGS 12) devolveu HTTP 403. Run 51277141729 terminou em falha controlada, sem candidato, sem copiar a nova base para o frontend e sem fallback. A data mais recente da cota não prova a rentabilidade do respectivo período.

O workflow `gerar-ciclo-periodos-v936-1.yml` mantém acesso somente leitura, confronta run, tentativa e SHA do artefato, recompõe a prova integral e, somente se todas as verificações passarem, produz candidato, manifesto, compressão e prova em artefato; não altera ponteiro ou dados publicados. Foi preparado para reexecução controlada por push/dispatch; não foi ativado cron, não há promoção automática. A interface permanece vinculada ao último pacote aprovado para laboratório; um novo candidato exige nova validação integral + integração explícita.

## Validação

Run inicial de interface [51278304929](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51278304929): testes unitários/financeiros e browser Chromium 1440×900, 390×844, 360×800 aprovados; CSV/XLSX baixados, HTML de impressão aberto, filtros e vínculos oficiais exercitados, posição de ranking conferida, limite de seis fundos, modo padrão e Mercado preservados. Adulteração bloqueada. Capturas e exportações disponíveis no artefato da execução (retenção de 14 dias). Revisão adicional de usabilidade: cabeçalho e fechamento persistentes no diálogo de detalhes.

## Próximo checkpoint

1. Reexecutar coleta oficial quando o BCB responder; sem estimativas, calendário inferido ou remoção de travas.
2. Conferir manifesto, as divergências por período e as identidades do novo ciclo. Reintegrar exclusivamente o candidato validado em branch de homologação e repetir a matriz de testes.
3. Definir política de ativação/monitoramento agendado e promoção ao público em aprovação independente.

Referências à abertura da V936.1: main `d0623756b8395f0cc1344c4c553b2c5e05d8f7df`; Testes-da-versão-01 `70ab2d27deab92862aab9d1c7f1a02cc003178c0`; V936 `7a394e85b2c68cfdd6e07c2c2624e2541d0c1573`.
