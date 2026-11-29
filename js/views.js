// Telas renderizadas pelo arquivo app.js.
const V = {
    /* -------------------------------------------------------------
     1. PAINEL PRINCIPAL
     ------------------------------------------------------------- */
    dash() {
        const totals = calculateTotals();
        const loadError = window.__CX2_STORAGE_LOAD_ERROR__;
        const recoveryWarning = loadError
            ? `
      <div class="card" role="alert" aria-live="assertive" style="margin-bottom:14px;border:1px solid var(--rd)">
        <strong>Proteção de dados ativa</strong>
        <p>${esc(loadError.message)} O conteúdo original foi preservado e novas gravações estão bloqueadas.</p>
        <p>Recupere por meio de um backup válido com Restaurar. Também é possível exportar o conteúdo original bruto pelo botão Backup.</p>
      </div>`
            : '';

        return `
      ${recoveryWarning}
      <div class="page-head">
        <div>
          <h2>Painel financeiro</h2>
          <p>Resumo atualizado da operação e do estoque</p>
        </div>
        <div class="page-head-actions">
          <div class="row">
            <button class="b" data-app-action="buy">+ Comprar iPhone</button>
            <button class="b g" data-app-action="sell">Registrar venda</button>
          </div>
        </div>
        ${themeControlMarkup()}
      </div>

      <div class="grid k4">
        ${renderKpi(
            'Total desembolsado',
            formatBrazilianCurrency(totals.spent),
            ['rd', 'rd'],
            'Compras + despesas, inclui não vendidos',
            'big',
        )}
        ${renderKpi(
            'Faturamento',
            formatBrazilianCurrency(totals.revenue),
            ['', 'pr'],
            totals.sold + ' venda' + (totals.sold === 1 ? '' : 's'),
            'big',
        )}
        ${renderKpi(
            'Lucro realizado',
            formatBrazilianCurrency(totals.profit),
            [
                getAmountColorClass(totals.profit),
                totals.profit < 0 ? 'rd' : 'gn',
            ],
            'Só aparelhos vendidos',
            'big',
        )}
        ${renderKpi(
            'Investido em estoque',
            formatBrazilianCurrency(totals.inventory),
            ['', 'am'],
            totals.available +
                ' aparelho' +
                (totals.available === 1 ? '' : 's') +
                ' disponíve' +
                (totals.available === 1 ? 'l' : 'is'),
            'big',
        )}
      </div>

      <div class="grid k3" style="margin-top:12px">
        ${renderKpi('Comprados', totals.purchased, [])}
        ${renderKpi('Vendidos', totals.sold, [])}
        ${renderKpi('Disponíveis', totals.available, [])}
      </div>

      <h3 class="section-title">Evolução mensal</h3>
      <div class="card chart-card">${chart()}</div>

      <section class="backup-restore" aria-label="Gerenciamento de dados">
        <div>
          <strong>Gerenciamento de dados</strong>
          <span>Proteja ou recarregue o estoque</span>
        </div>
        <div class="backup-actions">
          <button class="b g" data-app-action="backup">Backup</button>
          <button class="b g" data-app-action="restore">Restaurar</button>
          <input id="backup-file" type="file" accept="application/json,.json" hidden>
        </div>
      </section>`;
    },

    /* -------------------------------------------------------------
     2. LISTA DE APARELHOS
     ------------------------------------------------------------- */
    ip() {
        const allPhones = appState.ph;
        const filtered = allPhones
            .filter(
                (phone) =>
                    currentFilter === 'all' ||
                    (currentFilter === 'vend') === !!phone.sale,
            )
            .sort(
                (a, b) => !!a.sale - !!b.sale || b.date.localeCompare(a.date),
            );

        const filterButton = (key, label, count) => `
      <button class="chip${currentFilter === key ? ' on' : ''}" data-filter="${esc(key)}">
        ${label} (${count})
      </button>`;

        const totalAvailable = allPhones.filter((phone) => !phone.sale).length;
        const totalSold = allPhones.filter((phone) => phone.sale).length;

        return `
      <div class="page-head">
        <div>
          <h2>Aparelhos</h2>
          <p>Estoque, custos e status de venda</p>
        </div>
        <div class="page-head-actions">
          <button class="b" data-app-action="buy">+ Comprar iPhone</button>
        </div>
        ${themeControlMarkup()}
      </div>

      <div class="chips">
        ${filterButton('all', 'Todos', allPhones.length)}
        ${filterButton('disp', 'Disponíveis', totalAvailable)}
        ${filterButton('vend', 'Vendidos', totalSold)}
      </div>

      ${
          filtered.length
              ? `<div class="cards">${filtered.map(renderPhoneCard).join('')}</div>`
              : `<div class="card empty">${
                    allPhones.length
                        ? 'Nenhum aparelho neste filtro.'
                        : 'Nenhum aparelho ainda. Toque em Comprar iPhone.'
                }</div>`
      }`;
    },
};

function themeControlMarkup() {
    return `
      <div class="theme-control" aria-label="Preferência de aparência">
        <button type="button" class="theme-trigger" aria-label="Alterar tema" aria-haspopup="menu" aria-expanded="false" title="Alterar tema">
          <span class="theme-trigger-icon" aria-hidden="true"></span>
        </button>
        <div class="theme-options" role="menu" aria-label="Tema">
          <button type="button" role="menuitemradio" data-theme-option="light" aria-label="Usar tema claro" aria-checked="false"><span class="theme-option-icon" aria-hidden="true">☀</span><b>Claro</b><span class="theme-check" aria-hidden="true">✓</span></button>
          <button type="button" role="menuitemradio" data-theme-option="dark" aria-label="Usar tema escuro" aria-checked="false"><span class="theme-option-icon" aria-hidden="true">☾</span><b>Escuro</b><span class="theme-check" aria-hidden="true">✓</span></button>
          <button type="button" role="menuitemradio" data-theme-option="auto" aria-label="Usar tema automático" aria-checked="false"><span class="theme-option-icon" aria-hidden="true">▣</span><b>Automático</b><span class="theme-check" aria-hidden="true">✓</span></button>
        </div>
      </div>`;
}
