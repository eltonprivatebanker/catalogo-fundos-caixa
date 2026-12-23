# V936 — Integração controlada ao Radar Fundos original
Branch `homologacao-integracao-v936`, baseada na V935.9, que preserva os mesmos arquivos de interface e base de `Testes-da-versão-01` na data da auditoria. Esta etapa não promove dados, não altera os ponteiros, não inicia rotinas de atualização nem publica o site.

## Como abrir
Servir o diretório raiz do repositório com um servidor HTTP local (`python -m http.server 8765`) e abrir `http://127.0.0.1:8765/?financeiro=periodos#catalogo`. A navegação entre Catálogo, Comparador, Rankings e Mercado permanece a do Radar Fundos. Sem o parâmetro, a interface e a fonte original permanecem operacionais. O link "Voltar à base anterior" fecha a homologação e retorna à interface e às funcionalidades legadas.

## Alteração técnica
- O index original recebe apenas a ativação explícita do módulo, o isolamento e a regra de visibilidade dos módulos financeiros legados. Mercado/Fontes e o carregador original permanecem intactos.
- A ponte lê a evidência V935.8 (JSON comprimido, SHA-256 fixo), usa o modelo de comparabilidade V935.8 e confere a base real fornecida pelo carregador V934.1: hash financeiro, hash cadastral, 210 identidades SIART/CNPJ/subclasse/nome/categoria, cotas publicadas e todos os 791 objetos preservados. Não modifica as linhas globalmente utilizadas pelos consumidores legados, nem o cadastro e a base de cotas.
- Somente o ciclo provado de 18/12/2026 é aceito. Mudança de hash, reserva, erro de identidade ou integridade bloqueiam a camada nova, sem fallback financeiro implícito.
- As três telas periodizadas V935.9 são integradas ao palco de navegação original, em escopo de estilos e componentes próprio. A seleção (zero a seis), busca, filtros, detalhes com CNPJ, classificação e referências são locais a esse modo. O usuário mantém acesso aos filtros comerciais avançados, documentos e exportações pelo modo anterior, não pelo modo homologação; essas funcionalidades ainda não foram migradas. Não há troca silenciosa dos números sob filtros/ordenação/exports legados. Início, no modo periodizado, mostra o catálogo novo.
- Mercado e Fontes mantêm o comportamento original, sem consumir a evidência simulada. Desktop/mobile de produção, cálculos, CSVs, políticas, workflows financeiros e ponteiros não foram alterados. Nada desta implementação é aplicado sem o parâmetro de homologação.
- Sem aprovação e sem nova estratégia para a atualização contínua, não se deve promover o modo por período. A V936 é primeiro passo de integração, não a remoção definitiva de todas as datas gerais.

## Validação local
Ponte em Node, com a base real de hash `21ad6d0fd81e91a798565f3267e795f003b3754ea220613d6553920bc548690f`: 210 identidades, 791 objetos preservados, 49 períodos simulados em 26 fundos; oito grupos e rankings, rejeição de comparação incompatível, adulterações e reserva. Nenhum dado original mutado. A validação em Chromium no aplicativo raiz é executada no workflow isolado.
