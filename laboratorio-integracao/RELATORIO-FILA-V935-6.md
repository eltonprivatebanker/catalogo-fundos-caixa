# V935.6 — Fila de reavaliação financeira
A auditoria V935.4 e o ciclo CVM autenticado mostram 210 produtos, 204 cotas, 173 fundos alinhados, 31 defasados e seis sem cota. Todos os 31 tiveram resultado `fora_lote_P3` no ciclo seletivo. A rotina vigente já promove prévias apenas para o lote autorizado; sem evidências e autorização nominal, não há liberação.
## Reavaliação pontual
- Oito fundos têm retornos experimentais reproduzidos e histórico de saltos auditado na V935.5.
- 23 fundos têm 26 âncoras Asset/CVM divergentes; 22 âncoras envolvem 17/11/2026. Concentração temporal não comprova causa comum.
- O monitor valida hashes, origem, inventário, CNPJ/subclasse, cotas e retornos do artefato contra o snapshot. Recoleta os pontos oficiais por identidade/data, detecta ausências, duplicidades, revisões e divergências. Recalcula o retorno nominal entre os extremos para cada período disponível, sem imputar os períodos ausentes. Não recalcula CDI nem aprova continuidade a partir de extremos.
- A fila mantém entradas individuais e indica revisão de cota/retorno, espera de evidência complementar ou encaminhamento à validação integral. Nenhum status autoriza publicação; o motor seletivo existente conserva todos os gates de identidade, série/calendário CDI, documentação, políticas de exceção e autorização nominal.
- A recuperação autenticada do ZIP usa o snapshot sincronizado do ciclo e o digest do GitHub Actions. O monitor aceita uma cópia de outro snapshot sincronizado via `--repo`; o filtro `--siart` permite reprocessar um único fundo defasado. Sem escrita no checkout; a saída deve ser um arquivo à parte.
- Execução isolada por push na branch de auditoria; não conectada ao agendamento em produção. A automação recorrente e a eventual ampliação do lote precisam de validação com evidências reais e autorização específica. A integração existente já libera os fundos autorizados quando todos os critérios passam.
## Uso
`python laboratorio-integracao/monitor-defasagem-v935-6.py --artefato /tmp/ciclo.zip --saida /tmp/fila.json`

Para um único fundo, acrescentar `--siart 5397`. Um novo artefato deve corresponder integralmente ao snapshot de entrada, ou a execução falha fechada.
## Evidência pendente
A lista precisa dos sete fundos e das datas dos saltos permanece na V935.5. Para os 23 restantes, a fila JSON identifica nominalmente cada âncora com as duas cotas e o resultado da recoleta.

## Resultado real de 22/12/2026
[Execução 51197630134](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51197630134) concluída com sucesso; nove testes negativos/isolamento locais e no runner. Artefato 17605704399, ZIP SHA-256 `46c3cfe34ac94efb6c86cb14ce4482f13606ec3463d686631975615b265a1c5a`. Cópia permanente: `fila-v935-6.json`.
- 171 observações alvo por CNPJ/subclasse/data em quatro arquivos oficiais CVM (dez/2025, out/nov/dez/2026).
- 31/31 cotas finais confirmadas.
- 114/114 retornos nominais com extremos reproduzidos; 10 períodos permanecem indisponíveis sem imputação. Não equivale à aprovação integral de continuidade e CDI.
- 26/26 âncoras divergentes da Asset continuam divergentes na CVM; 22 em 17/11/2026.
- 31/31 encaminhados para evidência complementar; zero promoções. Nenhum ponteiro, dado publicado ou componente de interface foi alterado.
- Pedido de evidência consolidado em `SOLICITACAO-ASSET-V935-6.md` (não enviado).
