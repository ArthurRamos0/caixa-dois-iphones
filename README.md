# Caixa Dois – iPhones

<p align="center">
  Aplicação web para gerenciamento de estoque de iPhones e controle financeiro de compras, despesas e vendas.
</p>

<p align="center">
  <a href="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white"><img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5"></a>
  <a href="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white"><img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3"></a>
  <a href="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000000"><img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=000000" alt="JavaScript"></a>
  <a href="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"><img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js"></a>
  <a href="https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white"><img src="https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white" alt="Git"></a>
  <a href="https://img.shields.io/badge/LocalStorage-41454A?style=for-the-badge&logo=databricks&logoColor=white"><img src="https://img.shields.io/badge/LocalStorage-41454A?style=for-the-badge&logo=databricks&logoColor=white" alt="LocalStorage"></a>
</p>

<p align="center">
  <a href="#sobre-o-projeto">Sobre</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#tecnologias-utilizadas">Tecnologias</a> ·
  <a href="#como-executar">Como executar</a> ·
  <a href="#testes-automatizados">Testes</a> ·
  <a href="#autor">Autor</a>
</p>

<p align="center">
  <a href="https://arthurramos0.github.io/caixa-dois-iphones/">Abrir demonstração online</a>
</p>

## Sobre o projeto

O **Caixa Dois – iPhones** é uma aplicação web voltada ao gerenciamento de estoque e ao controle financeiro de compras e revendas de iPhones. O projeto permite realizar operações CRUD sobre aparelhos, despesas e vendas, além de consolidar indicadores financeiros em um dashboard interativo.

Os dados são persistidos no navegador por meio do `localStorage`, com validações de integridade, cálculos monetários em centavos, proteção contra estados corrompidos e recursos de backup e restauração em JSON. A interface é responsiva e oferece temas claro, escuro e automático.

## Demonstração

### Dashboard financeiro

![Painel financeiro do Caixa Dois em tema escuro](docs/dashboard-dark.png)

### Gerenciamento de aparelhos

![Gerenciamento de aparelhos em tema escuro](docs/inventory-dark.png)

![Gerenciamento de aparelhos em tema claro](docs/inventory-light.png)

### Versão mobile

| Dashboard escuro | Dashboard claro | Gerenciamento de aparelhos |
|:---:|:---:|:---:|
| ![Dashboard mobile em tema escuro](docs/dashboard-mobile-dark.png) | ![Dashboard mobile em tema claro](docs/dashboard-mobile-light.png) | ![Gerenciamento de aparelhos no celular](docs/inventory-mobile-light.png) |

## Funcionalidades

### Gerenciamento de estoque

- Cadastro, consulta, edição e exclusão de aparelhos.
- Controle de modelo, armazenamento, cor e conservação.
- Registro da saúde da bateria.
- Cadastro de fotografias, acessórios e observações.
- Filtros de aparelhos disponíveis, vendidos e todos.

### Controle financeiro

- Registro de compras.
- Cadastro, edição e exclusão de despesas adicionais vinculadas aos aparelhos.
- Registro, edição e cancelamento de vendas.
- Cálculo do custo total por aparelho.
- Faturamento, lucro realizado e margem de lucro dos aparelhos vendidos.
- Capital investido no estoque disponível.

### Dashboard

- Indicadores financeiros em cartões (KPIs).
- Quantidade de aparelhos comprados, vendidos e disponíveis.
- Gráfico interativo dos últimos seis meses com gastos, faturamento e lucro.
- Detalhes mensais acessíveis por clique, teclado ou movimento do ponteiro.

### Persistência e integridade

- Armazenamento no `localStorage`.
- Validação da estrutura e dos registros carregados ou restaurados.
- Cálculos financeiros em centavos inteiros.
- Bloqueio de novas gravações quando o estado armazenado está corrompido.
- Preservação da situação anterior em operações de restauração.
- Tratamento de falhas de leitura e gravação.
- Backup e restauração em arquivos JSON.

### Interface

- Interface responsiva para computador, tablet e celular.
- Temas claro, escuro e automático.
- Navegação adaptada ao tamanho da tela.
- Feedback por mensagens e notificações visuais.
- Navegação por teclado, rótulos ARIA, estados de foco e áreas de anúncio para erros e notificações.

## Tecnologias utilizadas

| Tecnologia | Responsabilidade |
|---|---|
| HTML5 | Estrutura semântica da aplicação e elementos nativos de interface. |
| CSS3 | Layout, temas, componentes visuais e responsividade. |
| JavaScript puro | Regras de negócio, CRUD, cálculos, renderização e interações. |
| LocalStorage | Persistência dos dados e da preferência de tema no navegador. |
| JSON | Formato de backup, restauração e armazenamento estruturado. |
| SVG | Construção do gráfico de evolução mensal. |
| Node.js | Execução da suíte de testes automatizados. |
| Git e GitHub | Controle de versão e hospedagem do código. |

O projeto não possui backend, banco de dados externo ou frameworks JavaScript. Os testes Node.js são utilizados como ferramentas de desenvolvimento e não fazem parte da experiência diretamente instalada no navegador.

## Estrutura do projeto

```text
caixa-dois-iphones/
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
├── tests/
│   └── critical.test.js
├── docs/
│   ├── dashboard-dark.png
│   ├── inventory-dark.png
│   ├── inventory-light.png
│   ├── inventory-mobile-light.png
│   ├── dashboard-mobile-light.png
│   └── dashboard-mobile-dark.png
├── index.html
├── README.md
└── .gitignore
```

- `css/` concentra variáveis, componentes visuais, temas e regras responsivas.
- `js/` contém o estado, regras financeiras, telas, formulários, estoque, persistência, temas e utilidades.
- `tests/` reúne os testes críticos executados pelo Node.js.
- `docs/` contém as capturas de tela usadas nesta documentação.
- `index.html` monta a interface, aplica o tema inicial e carrega os arquivos da aplicação.
- `.gitignore` preserva arquivos sensíveis e temporários fora do versionamento.

## Como executar

1. Clone o repositório:

```bash
git clone https://github.com/ArthurRamos0/caixa-dois-iphones.git
```

2. Acesse a pasta do projeto:

```bash
cd caixa-dois-iphones
```

3. Abra no VS Code:

```bash
code .
```

4. Abra o `index.html` diretamente no navegador ou execute o projeto com uma extensão de servidor local, como o Live Server.

Não é necessário executar `npm install` para utilizar a aplicação.

## Testes automatizados

A suíte existente está em `tests/critical.test.js` e utiliza os módulos nativos `node:test` e `node:assert`. Os testes simulam falhas de armazenamento, dados inválidos, corrupção, operações de recuperação e restaurações consecutivas.

```bash
node --test tests/critical.test.js
```

O arquivo contém 14 testes registrados. Nesta documentação não é apresentada uma quantidade atual de aprovações ou falhas, pois o Node.js não estava disponível no ambiente de execução da atualização.

## Regras de negócio

| Indicador | Cálculo implementado |
|---|---|
| Custo total | Valor de compra do aparelho + soma das despesas vinculadas. |
| Faturamento | Soma dos valores das vendas de todos os aparelhos vendidos. |
| Lucro realizado | Soma, por aparelho vendido, de `valor da venda - custo de compra - despesas`. |
| Margem de lucro | `(lucro do aparelho / valor da venda) × 100`, exibida com uma casa decimal no cartão. |
| Capital investido em estoque | Soma do custo de compra e das despesas dos aparelhos ainda disponíveis. |

O lucro realizado considera apenas aparelhos vendidos. Ele não representa necessariamente o saldo de caixa, pois não é uma soma direta de todas as entradas e desembolsos sem relacioná-las aos custos dos aparelhos.

Os valores financeiros são convertidos para centavos inteiros antes das operações. Isso reduz problemas de precisão no JavaScript e permite validar limites, somas e subtrações com segurança.

## Armazenamento e backup

| Chave | Responsabilidade |
|---|---|
| `cx2` | Estado da aplicação: aparelhos, despesas, vendas e dados auxiliares. |
| `cx2-theme` | Preferência visual: `light`, `dark` ou `auto`. |
| `cx2-backup-previous` | Cópia dos dados anteriores utilizada antes de uma restauração confirmada. |

A restauração aceita apenas JSON válido e uma estrutura compatível com as validações da aplicação. Antes de substituir o estado atual, o sistema solicita confirmação e preserva os dados anteriores em `cx2-backup-previous`. Se já existir uma cópia, uma nova confirmação é exigida antes da substituição.

Em caso de falha ao gravar uma restauração, o sistema tenta recuperar os dados originais e mantém o bloqueio contra gravações enquanto houver corrupção detectada. Recomenda-se realizar backups periódicos.

Os arquivos financeiros gerados e os arquivos de recuperação não devem ser publicados no GitHub. Eles podem conter informações privadas sobre compras, vendas e estoque.

## Aprendizados

- Lógica de programação.
- Operações CRUD.
- Implementação de regras de negócio.
- Manipulação e validação de dados.
- Construção de indicadores financeiros.
- Organização de código em módulos.
- Desenvolvimento de interfaces responsivas.
- Escrita e execução de testes automatizados.
- Correção de bugs e tratamento de falhas.
- Git e GitHub.
- Uso de branches e Pull Requests.

O projeto foi desenvolvido com auxílio de ferramentas de inteligência artificial, como parte de um processo de aprendizado, implementação, revisão técnica, testes e melhorias incrementais.

## Limitações

- Ausência de backend.
- Ausência de autenticação.
- Armazenamento restrito ao navegador.
- Capacidade limitada do `localStorage`.
- Ausência de sincronização entre dispositivos.

## Melhorias futuras

- Backend em Python e FastAPI.
- Integração com banco de dados SQL.
- Autenticação.
- Sincronização entre dispositivos.
- Exportação de relatórios financeiros.
- Integração com ferramentas de análise de dados e Business Intelligence.

Essas possibilidades serão avaliadas futuramente, conforme a evolução dos conhecimentos do desenvolvedor. Elas não fazem parte das funcionalidades implementadas atualmente.

## Autor

### Arthur Ramos

Estudante de Análise e Desenvolvimento de Sistemas, com interesse em desenvolvimento Backend, Python, SQL e Análise de Dados.

GitHub: [https://github.com/ArthurRamos0](https://github.com/ArthurRamos0)
