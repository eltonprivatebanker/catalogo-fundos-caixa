# F02 — Conciliação documental

Rotina independente de auditoria, não conectada ao site nem a workflows. A amostra é a mesma incorporada ao laboratório F01.

```sh
cd laboratorio-focus
python -m unittest -v
python robo_focus_historico.py > conciliacao.json
```

A segunda execução exige acesso às APIs públicas do BCB (Olinda e SGS 13522). O relatório distingue a data do boletim da última observação diária de dezembro; preserva a mediana original da API e arredonda a duas casas, HALF_UP, para comparar com o PDF. A diferença da última observação usa a precisão original. Dezembro do IPCA acumulado em 12 meses é o realizado anual. Falhas de rede ou registros incoerentes encerram com código diferente de zero. Só utilize o relatório se o comando tiver sucesso. Sem promoção automática.

## Conferência de 17/12/2026

`conciliacao_2026-12-17.json` registra a execução real: as 18 medianas documentais coincidem nas respectivas datas (a duas casas), os 17 realizados coincidem com dezembro do SGS e 2026 continua pendente. A última mediana diária arredondada difere da documental em 2014, 2015, 2025 e 2026. Portanto a metodologia do F01 (data do boletim) foi preservada; não substituir pela última observação diária sem explicitar mudança metodológica.

A conferência numérica está concluída, pendente de homologação do usuário. Próximos passos: validar o laboratório visual, separar a interface da base definitiva e decidir automação isolada. Nenhum arquivo do painel atual ou workflow foi alterado.
