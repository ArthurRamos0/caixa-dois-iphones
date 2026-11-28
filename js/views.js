/* ================================================================
   CAIXA DOIS – TELAS DA APLICAÇÃO
   Responsável pelo conteúdo do Painel e da lista de aparelhos.
   ================================================================ */

const V = {
    /* -------------------------------------------------------------
     1. PAINEL PRINCIPAL
     ------------------------------------------------------------- */
    dash() {
        const totals = tot();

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
        <div class="row">
          <button class="b" data-app-action="buy">+ Comprar iPhone</button>
          <button class="b g" data-app-action="sell">Registrar venda</button>
        </div>
      </div>

      <div class="grid k4">
        ${KPI(
            'Total desembolsado',
            R(totals.gastos),
            ['rd', 'rd'],
            'Compras + despesas, inclui não vendidos',
            'big',
        )}
        ${KPI(
            'Faturamento',
            R(totals.fat),
            ['', 'pr'],
            totals.vend + ' venda' + (totals.vend === 1 ? '' : 's'),
            'big',
        )}
        ${KPI(
            'Lucro realizado',
            R(totals.lucro),
            [cl(totals.lucro), totals.lucro < 0 ? 'rd' : 'gn'],
            'Só aparelhos vendidos',
            'big',
        )}
        ${KPI(
            'Investido em estoque',
            R(totals.parado),
            ['', 'am'],
            totals.disp +
                ' aparelho' +
                (totals.disp === 1 ? '' : 's') +
                ' disponíve' +
                (totals.disp === 1 ? 'l' : 'is'),
            'big',
        )}
      </div>

      <div class="grid k3" style="margin-top:12px">
        ${KPI('Comprados', totals.n, [])}
        ${KPI('Vendidos', totals.vend, [])}
        ${KPI('Disponíveis', totals.disp, [])}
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
        const allPhones = S.ph;

        const filtered = allPhones
            .filter(
                (phone) => flt === 'all' || (flt === 'vend') === !!phone.sale,
            )
            .sort(
                (a, b) => !!a.sale - !!b.sale || b.date.localeCompare(a.date),
            );

        const filterButton = (key, label, count) => `
      <button class="chip${flt === key ? ' on' : ''}" data-filter="${esc(key)}">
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
        <button class="b" data-app-action="buy">+ Comprar iPhone</button>
      </div>

      <div class="chips">
        ${filterButton('all', 'Todos', allPhones.length)}
        ${filterButton('disp', 'Disponíveis', totalAvailable)}
        ${filterButton('vend', 'Vendidos', totalSold)}
      </div>

      ${
          filtered.length
              ? `<div class="cards">${filtered.map(phCard).join('')}</div>`
              : `<div class="card empty">${
                    allPhones.length
                        ? 'Nenhum aparelho neste filtro.'
                        : 'Nenhum aparelho ainda. Toque em Comprar iPhone.'
                }</div>`
      }`;
    },
};
