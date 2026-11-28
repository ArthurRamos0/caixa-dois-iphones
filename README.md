# Caixa Dois – iPhones

O Caixa Dois – iPhones é uma aplicação web para cadastro e controle de aparelhos, despesas, vendas e indicadores financeiros.

## Funcionalidades

- Cadastro, edição e exclusão de iPhones.
- Registro de modelo, armazenamento, cor, estado de conservação, saúde da bateria, acessórios, observações, data, valor pago e foto opcional.
- Redimensionamento de fotos enviadas para até 640 pixels no lado maior, em formato JPEG, antes do armazenamento.
- Cadastro, edição e exclusão de despesas adicionais vinculadas a cada aparelho.
- Registro, edição e cancelamento da venda de um aparelho, incluindo data, valor, forma de pagamento e observações.
- Cálculo do custo de compra, despesas, custo total, lucro realizado e margem de cada aparelho vendido.
- Painel com total desembolsado, faturamento, lucro realizado, investimento em estoque e quantidade de aparelhos comprados, vendidos e disponíveis.
- Gráfico SVG dos últimos seis meses com gastos, faturamento e lucro.
- Filtros de aparelhos disponíveis, vendidos e todos.
- Backup do estado atual em arquivo JSON e restauração a partir de um arquivo selecionado.
- Seleção dos temas claro, escuro e automático.
- Interface adaptada para computadores, tablets e celulares.

## Tecnologias utilizadas

- HTML5.
- CSS3.
- JavaScript puro, sem frameworks ou bibliotecas JavaScript.
- `localStorage` do navegador.
- Elementos `dialog` nativos do HTML para os formulários.
- SVG para o gráfico mensal.
- Google Fonts para a fonte Inter.

O projeto não utiliza backend, banco de dados externo ou API configurada.

## Como executar

Abra `index.html` em um navegador moderno. Também é possível executar o projeto por meio de um servidor local no VS Code ou em outra ferramenta equivalente.

## Estrutura do projeto

```text
caixa-dois-iphones/
├── .gitignore
├── index.html
├── README.md
├── css/
│   ├── variables.css
│   ├── styles.css
│   ├── themes.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── core.js
│   ├── dashboard.js
│   ├── forms.js
│   ├── inventory.js
│   ├── phone-cards.js
│   ├── storage.js
│   ├── themes.js
│   ├── utils.js
│   └── views.js
└── tests/
    └── critical.test.js
```

## Responsabilidade dos arquivos

- `index.html`: marcação da página, navegação, controle de temas aplicado antes dos estilos, folhas de estilo e carregamento dos scripts.
- `css/variables.css`: variáveis globais de cores, superfícies, mensagens de estado, sombras, raios e espaçamentos.
- `css/styles.css`: estrutura visual da navegação, painel, cards, formulários, diálogos, botões e componentes gerais.
- `css/themes.css`: adaptações específicas dos temas claro e escuro.
- `css/responsive.css`: ajustes para diferentes larguras de tela e navegação inferior em celulares.
- `js/app.js`: seleção da tela ativa, navegação por hash e inicialização da renderização.
- `js/core.js`: estado central, cálculos financeiros, opções de campos e constantes utilizadas pelo sistema.
- `js/dashboard.js`: indicadores do painel, gráfico dos seis meses, ferramenta de detalhes mensal e processamento das fotos.
- `js/forms.js`: construção dos formulários, envio dos dados, processamento de arquivos e confirmação de exclusão.
- `js/inventory.js`: cadastro e exclusão de aparelhos, despesas vinculadas e registro ou edição de vendas.
- `js/phone-cards.js`: montagem visual e métricas dos cartões de aparelhos.
- `js/storage.js`: leitura e gravação no `localStorage`, validação da restauração e exportação do arquivo de backup.
- `js/themes.js`: seleção, aplicação e persistência dos temas claro, escuro e automático.
- `js/utils.js`: seleção de elementos, escape de HTML, somas, datas e formatação monetária em reais.
- `js/views.js`: montagem das telas do painel financeiro e da lista de aparelhos.

## Armazenamento dos dados

Os dados são armazenados no navegador na chave `cx2`. O estado contém a lista de aparelhos em `ph` e pode conter a lista `mov`, preservada pelo carregamento e pela restauração. Despesas e vendas são armazenadas dentro de seus respectivos aparelhos.

A preferência visual é armazenada separadamente na chave `cx2-theme`, com os valores:

- `light`: tema claro.
- `dark`: tema escuro.
- `auto`: tema definido pela preferência atual do sistema.

Os dados permanecem no navegador utilizado e não são sincronizados entre dispositivos. Ao limpar os dados locais do navegador, os aparelhos e a preferência de tema podem ser removidos.

## Temas

O seletor apresenta Claro, Escuro e Automático. A preferência selecionada é aplicada ao atributo `data-theme` da raiz da página e salva em `cx2-theme`.

No modo automático, o sistema verifica `window.matchMedia('(prefers-color-scheme: dark)')`. Enquanto a página estiver aberta, alterações na preferência do sistema são acompanhadas por um evento de mudança no navegador.

## Backup e restauração

O botão **Backup**, no painel financeiro, gera `backup.json` apenas quando o estado atual é válido. Durante corrupção, o estado vazio em memória não é exportado como backup normal. O usuário pode optar por baixar separadamente o conteúdo bruto original para recuperação.

A restauração aceita apenas JSON válido com `ph` como lista e com todos os registros compatíveis com as validações da aplicação. A confirmação é solicitada antes de qualquer gravação. Ao cancelar, nenhuma chave é alterada. Antes de uma restauração confirmada, os dados atuais são preservados na chave `cx2-backup-previous` somente quando essa chave ainda não existe; uma cópia existente não é sobrescrita silenciosamente. Se não houver espaço para criar a cópia, o sistema cancela a restauração e oferece baixar os dados anteriores.

A restauração só atualiza o estado da aplicação depois de confirmar a gravação de `cx2`. Falhas mantêm os dados originais e o bloqueio de proteção contra corrupção.

## Regras financeiras e de validação

- Valores monetários são convertidos e somados como centavos inteiros.
- As operações rejeitam valores não seguros, negativos ou com mais de duas casas decimais.
- Totais e subtrações verificam `Number.isSafeInteger()`.
- Datas financeiras devem seguir `YYYY-MM-DD` e representar uma data real.
- Identificadores de aparelhos devem ser únicos e conter somente caracteres seguros.
- A estrutura `ph` não é substituída por uma lista vazia quando o dado carregado está corrompido.
- Vendas não podem ter data anterior à compra.
- Registros antigos em reais permanecem compatíveis enquanto forem números válidos com precisão monetária de até duas casas decimais.

## Testes automatizados

Os testes estão em `tests/critical.test.js` e usam exclusivamente dados fictícios. Para executar quando o Node.js estiver disponível:

```text
node --test tests/critical.test.js
```

Neste ambiente atual, o executável `node` não foi encontrado no terminal; portanto, a execução dos testes permanece pendente até que o Node.js seja disponível.
