# F02 — Conciliação documental

Rotina independente de auditoria, não conectada ao site nem a workflows. A amostra é a mesma incorporada ao laboratório F01 e continua preliminar.

Execute dentro desta pasta:

```sh
python -m unittest -v
python robo_focus_historico.py > conciliacao.json
```

A segunda execução exige acesso às APIs públicas do BCB (Olinda e SGS 13522). O relatório é apenas uma proposta para revisão: distingue a observação da mesma data do boletim da última observação diária de dezembro e utiliza dezembro do IPCA acumulado em 12 meses para o realizado anual. Não promove resultados automaticamente; anos sem dezembro publicado ficam pendentes. Falhas de rede ou registros incoerentes encerram com código diferente de zero. Só utilize o relatório se o comando tiver sucesso. Não acrescente o relatório ao catálogo sem conferência humana.

Etapa seguinte: validar o relatório ao vivo e, após homologação, separar a interface da base definitiva e criar uma automação isolada.
