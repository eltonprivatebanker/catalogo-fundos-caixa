# V937.7 — cobertura das 31 pendências

Diagnóstico isolado em 02/01/2027. Base pública de partida run-53301470852-1, SHA-256 f8e96f53178e2448d25eea336de9921bc10c0e34436021733ba24ff4fd50d134. 179 séries em 30/12/2026, 25 em 08/12/2026 e seis sem cota. Nenhuma homologação, publicação ou alteração de ponteiros.

## Evidências

Run 53307156322: sete arquivos oficiais CVM coletados sem erro, 31 produtos auditados nominalmente por CNPJ. Artefato 18469566464, ZIP SHA-256 5e4cecca3e17de3ed2041be8fcfaa682b343096079e331838b699fbbf9eca293 (conferido). 27 CNPJs possuem informes diários de 30/12; três possuem informes mensais imobiliários; um permanece pré-operacional. A presença de linha no CNPJ, isoladamente, não identifica a subclasse nem prova a série financeira.

## Seis produtos sem cota no catálogo

| SIICO | CNPJ | Evidência encontrada | Decisão |
|---|---|---|---|
| 5053 | 03.737.227/0001-02 | Classe ativa 510, pai ativo 30032, registro antigo 20343 cancelado em 02/12/2004; VL_QUOTA 19,282342000000 em 30/12/2026 | Prioridade para política nominal de ingresso; sem publicação |
| 7938 | 60.138.811/0001-85 | Classe ativa 21704, pai ativo 84591; VL_QUOTA 1,171635670000 em 30/12/2026 | Divergência nominal Asset/CVM de 17/11 (1,14053452 x 1,14399658); manter conferência |
| 5859 | 17.098.794/0001-70 | FII Rio Bravo; valor patrimonial unitário R$ 77,7321434672793, competência 11/2026 | Fonte mensal, não é cota diária |
| 6589 | 42.066.916/0001-94 | FII Carteira Imobiliária; valor patrimonial unitário R$ 72,6311268458483, competência 11/2026 | Fonte mensal, não é cota diária |
| 6360 | 31.887.401/0001-39 | FII Rio Bravo II; valor patrimonial unitário R$ 78,2143787316677, competência 11/2026 | Fonte mensal, não é cota diária |
| 8512 | 68.100.663/0001-11 | Classe e fundo em fase pré-operacional, nenhum informe diário localizado nos quatro meses consultados | Aguardar operação, sem inventar cota |

Os três valores patrimoniais reproduzem PL dividido por cotas emitidas a menos de 3e-14. Não devem ser tratados como preço de bolsa, cotação diária ou retorno com proventos. O arquivo mensal 2026 vem de https://dados.cvm.gov.br/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_2026.zip (SHA-256 560adc15b4ac316057b70ec9200816fb4ffcc244004582e5ad9707fafd81c91d). Registro cadastral SHA-256 aaa663cbd4c5d25c5e8972dd7a48344e9258e00799821363b383f3cd163341fc. Informe diário 202612 SHA-256 2bf7abed987e7d49629e5b5ca7e6e29e5e49cc1705006d0d501a13599c16491b.

## Séries prioritárias já pendentes

7990, 7991, 7992: recoleta reproduz cota-base CVM atual de 07/12 (respectivamente 1,049689; 0,993234; 1,078848), cotas de 08/12 e de 30/12; não comprova quais registros estavam originalmente disponíveis em 07/12. A divergência histórica de 17/11 também persiste. Mantidos os bloqueios.

5842: recoleta confirma as cotas 4,201781 (23/10) e 3,633638 (26/10), com patrimônio líquido declinando na mesma proporção aproximadamente, sem fluxo informado no dia. Isso não comprova a causa econômica ou documental do movimento, nem resolve a inconsistência do fato relevante. Mantido bloqueio.

## Próximo controle

A política existente rejeita ingresso sem cota anterior reproduzida; não mudar o ciclo recorrente nem a publicação compartilhada até desenvolver uma porta de ingresso nominal, com identidade única, âncoras, documentação, série integral, controles negativos e validação do CDI. A tentativa integral 53307490228 foi bloqueada por resposta HTTP 403 do BCB; não substituir taxas. Iniciada nova conferência exclusivamente CVM, sem calcular CDI.

## Conclusão da série integral

Run 53307647718 concluído com sucesso; artefato 18468549219, ZIP SHA-256 22264583595aadc4b8b35fba9909d038d23ab8b5392aa134ad3f7f151829c749, conferido. Coletados 14 ZIPs mensais CVM, 288 observações válidas e sem duplicidades por produto, de novembro/2025 a dezembro/2026; sem variação diária absoluta superior a 10%. A fonte Asset arquivada no commit 3fe27e4347161b1c489333b540b1596834f27405 tem SHA-256 62b374977d3899ef64726eaefebb28cded24d244631ab880b623cfc9ad871bd9, igual ao ponteiro público. SEBRAE: cinco de cinco âncoras coincidentes; ARX: quatro de cinco, divergência única de 17/11. A ausência de CDI revalidado impede afirmar ausência de lacunas e calcular rentabilidades/CDI. A base pública permanece intocada. Próxima etapa: política nominal de primeiro ingresso de 5053, com fonte CDI revalidada e testes de rejeição; manter ARX bloqueado até conciliação da quinta âncora.
