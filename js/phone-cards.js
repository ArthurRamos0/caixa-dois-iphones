/* ================================================================
   CAIXA DOIS – CARTÕES DOS APARELHOS
   Responsável pela apresentação visual de cada iPhone.
   ================================================================ */

function phCard(phone) {
    /* -------------------------------------------------------------
     1. CÁLCULOS DO APARELHO
     ------------------------------------------------------------- */
    const expenses = phExp(phone);
    const costCents = moneyToCents(phone.cost);
    const expenseCents = sumCents(phone.exp || [], (expense) =>
        moneyToCents(expense.v),
    );
    const totalCostCents = costCents + expenseCents;
    if (!Number.isSafeInteger(totalCostCents))
        throw new Error('total monetário fora do limite seguro');
    const totalCost = centsToMoney(totalCostCents);
    const sale = phone.sale;
    const saleCents = sale ? moneyToCents(sale.v) : 0;
    const profitCents = sale
        ? safeSubtractCents(saleCents, totalCostCents)
        : null;
    const profit = profitCents === null ? null : centsToMoney(profitCents);

    const metric = (label, value, style = '') => `
    <div>
      <span class="k">${label}</span>
      <b class="${style}">${value}</b>
    </div>`;

    /* -------------------------------------------------------------
     2. CABEÇALHO E INFORMAÇÕES
     ------------------------------------------------------------- */
    const title = phone.model || 'iPhone';
    const storageLabel = phone.cap
        ? `<span class="phone-detail phone-variant"><b>Armazenamento</b>${esc(phone.cap)}</span>`
        : '';
    const colorLabel = phone.color
        ? `<span class="phone-detail phone-variant"><b>Cor</b>${esc(phone.color)}</span>`
        : '';

    const status = sale ? 'Vendido' : 'Disponível';
    const statusClass = sale ? 'vd' : 'es';

    const conditionLabel = phone.cond
        ? `<span class="phone-detail"><b>Conservação</b>${esc(phone.cond)}</span>`
        : '';
    const batteryLabel =
        phone.bat !== '' && phone.bat != null
            ? `<span class="phone-detail"><b>Bateria</b>${esc(phone.bat)}%</span>`
            : '';
    const purchaseDateLabel = `<span class="phone-detail"><b>${sale ? 'Venda' : 'Compra'}</b>${esc(fd(sale ? sale.date : phone.date))}</span>`;
    const accessoriesLabel = phone.acc
        ? `<span class="phone-detail phone-accessories"><b>Acessórios</b>${esc(phone.acc)}</span>`
        : '';

    const details = [conditionLabel, batteryLabel, purchaseDateLabel]
        .filter(Boolean)
        .join(' · ');

    /* -------------------------------------------------------------
     3. MÉTRICAS FINANCEIRAS
     ------------------------------------------------------------- */
    const costMetrics = `
    <div class="nums">
      ${metric('Compra', R(phone.cost))}
      ${metric('Despesas', R(expenses))}
      ${metric('Custo total', R(totalCost))}
      ${metric('Venda', sale ? R(sale.v) : '—')}
      ${metric('Lucro', sale ? R(profit) : 'Pendente', sale ? cl(profit) : 'mu')}
      ${metric(
          'Margem',
          sale && saleCents
              ? ((profitCents / saleCents) * 100).toFixed(1).replace('.', ',') +
                    '%'
              : '—',
          sale ? cl(profit) : '',
      )}
    </div>`;

    /* -------------------------------------------------------------
     4. AÇÕES
     ------------------------------------------------------------- */
    const actions = sale
        ? `<button class="b s g full"
        data-action="edit-sale" data-id="${esc(phone.id)}">Ver venda</button>`
        : `<button class="b s full"
        data-action="sell" data-id="${esc(phone.id)}">Vender aparelho</button>`;

    /* -------------------------------------------------------------
     5. CORPO FINAL DO CARD
     ------------------------------------------------------------- */
    return `
    <div class="card phone-card ${sale ? 'sold' : 'available'}">
      ${
          phone.photo
              ? `<img class="pic" alt="Foto do ${esc(title)}" src="${phone.photo}">`
              : ''
      }

      <div class="row sp" style="flex-wrap:nowrap;align-items:flex-start">
        <div>
          <div class="phone-title">${esc(title)}</div>
          <div class="phone-subtitle">
            ${storageLabel}${colorLabel}${conditionLabel}${batteryLabel}${purchaseDateLabel}${accessoriesLabel}
          </div>
        </div>
        <span class="tag ${statusClass}">${status}</span>
      </div>

      ${costMetrics}

      <div class="acts">
        ${actions}
        <button class="b s g" data-action="expenses" data-id="${esc(phone.id)}">
          Despesas${phone.exp.length ? ' (' + phone.exp.length + ')' : ''}
        </button>
        <button class="b s g" data-action="edit" data-id="${esc(phone.id)}">
          Editar
        </button>
        <button class="b s r full" data-action="delete" data-id="${esc(phone.id)}">
          Excluir aparelho
        </button>
      </div>
    </div>`;
}
