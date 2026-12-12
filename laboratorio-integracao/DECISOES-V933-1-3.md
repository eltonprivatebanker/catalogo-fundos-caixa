# V933.1.3 — decisões de reconciliação (laboratório)
 
## Evidência confirmada — execução 48934870514
- 210 produtos, 209 CNPJs distintos, 28 divergências reproduzidas e nenhuma consulta ambígua após a segregação por subclasse.
- CNPJ 68.258.527/0001-54: SIICO 8515, Singular, ID 7TMPF1787344237; SIICO 8516, Geral, ID E5NM31787344975. Ambos os IDs existem no cadastro atual e o nome cadastral corresponde ao produto. Boreal IF0TS1785352445 em funcionamento normal e Private AVTEN1785351970 pré-operacional.
- A cota histórica Asset atribuída ao Singular coincide com Geral nas três datas abaixo. O vínculo comercial deve ser confirmado com a gestora; não se deve copiar a série Geral para Singular.

| Data | Asset atribuído a Singular (igual ao Geral CVM) | CVM Singular |
|---|---:|---:|
| 30/10/2026 | 1,00358505 | 1,02182381 |
| 12/11/2026 | 1,00619762 | 1,02486403 |
| 13/11/2026 | 1,00656064 | 1,02525185 |

## Outras divergências
25 ocorrências em 24 produtos, das quais 24 em 17/11 e uma em 16/11. Diferença relativa CVM/Asset menos um: 17 positivas, 8 negativas; mediana absoluta 0,084974%; extremos -1,775385% (SIICO 7980, 17/11) e +1,117233% (SIICO 6518, 16/11). Não há evidência de fator de ajuste uniforme. A rotina de investigação consulta a janela de +/-7 dias para verificar coincidências exatas sem reassociar automaticamente datas ou subclasses. 

## Decisão operacional
Manter a fonte CVM por CNPJ + subclasse + data no laboratório. Não corrigir o Asset por inferência. Preservar cotas e referências publicadas, separar valores divergentes da comprovação de identidade e solicitar à gestora a série original com data de competência e identificador comercial. Não homologar ou promover enquanto pendências de origem e cálculo persistirem.

Fonte: [artefato oficial da execução](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/48934870514/artifacts/16599896754).
