# V935.8 — Simulação seletiva de referências por período
Escopo: 210 produtos da base publicada; 49 períodos matematicamente elegíveis em 26 fundos, provados pela V935.7 no ciclo de 18/12/2026. Não promove fundos ou períodos, não altera o motor seletivo, os ponteiros, a base comercial ou a interface publicada. O novo schema não é compatível com o carregador legado e não deve ser consumido pela produção.

## Critérios
- Reusa o artefato financeiro autenticado pela V935.4/V935.6, por run, tentativa, CNPJ/subclasse e SHA-256. Confere o ponteiro público, manifesto e payload original. Verifica o ZIP e JSON imutáveis da V935.7 por hashes fixos. A prova precisa corresponder exatamente à referência, base financeira e cotas do ciclo.
- Compõe cada período separadamente. Apenas candidato_simulacao comprovado, com avanço real, retorno anterior e novo integralmente reproduzidos, sem bloqueios globais ou locais, pode receber o valor nominal original do candidato e a sua data (sem arredondar ou refazer as fórmulas). Todo o resto conserva exatamente o objeto financeiro anterior.
- Cota publicada e cota CVM observada ficam separadas, inclusive suas datas. Nenhuma cota publicada é alterada. Períodos indisponíveis não recebem valor ou data artificial.
- Agrupamento de períodos comparáveis por cinco chaves: período, base, fim, CDI acumulado (decimal exato, apenas equivalência de representação), quantidade de dias CDI. Nenhum ranking global mistura grupos. Comparador de dois a seis fundos aceita somente um grupo completo; ao rejeitar, devolve referências e motivo, sem retornar rentabilidades comparáveis. A ordenação usa comparação decimal exata, sem empate por arredondamento binário.
- Catálogo exige que o filtro de referência identifique também o período. O retorno de cada período leva referencia, não uma data geral do fundo. Há separação explícita entre estados simulado, preservado e indisponível.
- Testes sintéticos Python e JavaScript + testes do modelo com os 210 registros reais, incluindo todas as combinações de grupos incompatíveis por período. Testes reais do navegador e integração de UI são reservados à V935.9; não há publicação pelo workflow de laboratório.

## Resultado real de 22/12/2026
[Execução 51201931576](https://github.com/eltonprivatebanker/catalogo-fundos-caixa/actions/runs/51201931576) concluída com sucesso. Foram simulados 49 períodos de 26 fundos; 791 objetos de rentabilidade mantidos exatamente, de 840 (210 × 4), incluindo os indisponíveis. Cotas publicadas alteradas: zero. Promoções: zero.

| Período | 18/12 | 08/12 | Indisponíveis | Períodos simulados |
| --- | ---: | ---: | ---: | ---: |
| Dia | 196 | 8 | 6 | 23 |
| Mês | 199 | 5 | 6 | 26 |
| Ano | 157 | 26 | 27 | 0 |
| 12 meses | 157 | 26 | 27 | 0 |

Dos 31 originalmente defasados, 26 avançam pelo menos no mês; cinco não têm nenhum avanço nesta simulação. Os 173 fundos anteriormente alinhados têm todos os seus objetos de rentabilidade preservados, inclusive indisponibilidades de prazos longos; por isso o total disponível de ano e 12 meses em 18/12 é 157, e não 173.

11 testes Python e 20 verificações sintéticas do modelo JS concluídas. Modelo real com 210 produtos: oito grupos comparáveis (dois por período), oito comparações válidas e oito rejeições corretas (grupos distintos e períodos indisponíveis), oito rankings conferidos por intervalo e ordenação. Nenhum teste de navegador/integração com a interface pública foi executado nesta etapa.

Artefato 17607801750, ZIP SHA-256 `d666aa0392e19421c1dca16ecd5be5c796f0080098dc0ab59bbbbbbef48bca5a`. Cópia imutável `evidencia-simulacao-v935-8.zip` contém o payload completo e os resultados dos testes. SHA-256 JSON: `4d77d4b241ecad46d3b636f9e608ec2a9abddf1ec0de8e9186e2510566941d57`.

## Próxima etapa (V935.9)
Construir uma prévia de interface isolada que consuma somente este schema autenticado e mostre a referência de cada período, o estado da simulação e a data da cota publicada versus observada. Validar desktop/mobile, catálogo, comparador, rankings, grupos de datas, estados indisponíveis, carregamento e falhas de integridade. A integração produtiva e a política de liberação continuam pendentes.
