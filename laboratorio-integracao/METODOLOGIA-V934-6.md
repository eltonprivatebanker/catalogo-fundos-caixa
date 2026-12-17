# V934.6 — Seis saltos confirmados com cotas CAIXA Asset

Escopo nominal: 0053, 5393, 5395, 5445, 5832 e 6620. A captura do robô em 28/10/2026 (commit 42795cdaefb6e254ec088eff9fb9161c29f0f0e4, blob de8e54839d7d3626777c372166a0f10931da1a6d) contém as cotas de 23/10 e 26/10. As doze cotas coincidem exatamente com a recoleta da CVM na V934.5 e na V934.6. A ata do 5445 foi revisada.

A autorização é exclusivamente para as duas datas e dois valores históricos por CNPJ/subclasse, e não para qualquer oscilação superior a 10%. Permanecem obrigatórios: calendário, unicidade, identidade, ausência de regressão, âncoras Asset, reprodução dos quatro períodos, cotas anterior e candidata, e bloqueio de novo salto. O arquivo de autorização e a captura histórica são verificados por hash.

O teste isolado 49949809542 concluiu com sucesso, inclusive cotas adulteradas, duplicidades, salto adicional, outra identidade, âncora e retorno adulterados. A simulação de 14/12 passou de 147 para 153 fundos sem modificar os demais. A publicação real exige uma nova execução CVM autenticada, validações de modelo e navegador e ponteiro de reserva; não sobrescreve o snapshot anterior nem atribui homologação formal.

Referências: auditoria 49947862588 (artefato 17066264737), origem CVM 49930214972 (artefato 17060700807), teste isolado 49949809542.
