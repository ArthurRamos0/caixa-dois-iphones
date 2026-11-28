function registerPurchase() {
    form('Comprar iPhone', renderPhoneFields(), (candidate, data) => {
        candidate.ph.push({
            id: generateId(),
            ...normalizePhoneForm(data),
            exp: [],
            sale: null,
        });
    });
}

function editPhone(id) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone) return;

    form(
        'Editar aparelho',
        renderPhoneFields(phone),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target) throw new Error('aparelho não encontrado');
            Object.assign(target, normalizePhoneForm(data, target.photo));
        },
        (candidate) => {
            candidate.ph = candidate.ph.filter((item) => item.id !== id);
        },
    );
}

function deletePhone(id) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone) {
        toast('Aparelho não encontrado');
        return;
    }

    const title = [phone.model, phone.cap, phone.color]
        .filter(Boolean)
        .join(' · ');
    const status = phone.sale ? 'Vendido' : 'Disponível';

    ask(
        `Excluir o aparelho "${title}"?\nSituação: ${status}\n\nEsta ação removerá definitivamente:\n• Informações cadastrais\n• Despesas vinculadas${phone.sale ? '\n• Dados da venda' : ''}\n\nDeseja continuar?`,
        (candidate) => {
            candidate.ph = candidate.ph.filter((item) => item.id !== id);
        },
        'Aparelho excluído com sucesso',
    );
}

const EXPENSE_CATEGORIES = [
    'Capinha',
    'Película',
    'Carregador',
    'Cabo',
    'Manutenção',
    'Troca de bateria',
    'Outros acessórios',
];

const createExpenseFields = (expense) => [
    {
        k: 'desc',
        l: 'Descrição',
        d: expense.desc,
        list: EXPENSE_CATEGORIES,
    },
    createNumberField(['v', 'Valor (R$)', { d: expense.v ?? '' }]),
    createDateField(expense.d || '', 'Data (opcional)', false),
];

function normalizeExpenseForm(data) {
    const description = String(data.desc || '').trim();
    const cents = moneyToCents(data.v);

    if (!description) throw new Error('descrição da despesa é obrigatória');
    if (!Number.isSafeInteger(cents) || cents < 0)
        throw new Error('valor da despesa inválido');
    if (data.date && !validDate(data.date))
        throw new Error('data da despesa inválida');

    return {
        desc: description,
        v: centsToMoney(cents),
        d: data.date || '',
    };
}

function addExpense(id) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone) return;

    form(
        'Nova despesa – ' + phone.model,
        createExpenseFields({ d: todayISO() }),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target) throw new Error('aparelho não encontrado');
            target.exp.push(normalizeExpenseForm(data));
        },
    );
}

function editExpense(id, index) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone || !phone.exp[index]) return;

    const expense = phone.exp[index];
    form(
        'Editar despesa',
        createExpenseFields(expense),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target || !target.exp[index])
                throw new Error('despesa não encontrada');
            Object.assign(target.exp[index], normalizeExpenseForm(data));
        },
        (candidate) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (target) target.exp.splice(index, 1);
        },
    );
}

function listExpenses(id) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone) return;

    const dialog = $('#dlg');
    const expenses = phone.exp.length
        ? `<div class="list">${phone.exp
              .map(
                  (expense, index) => `
      <div class="li">
        <div class="d">
          <div>${esc(expense.desc)}</div>
          <div class="k">${formatDateBrazilian(expense.d)}</div>
        </div>
        <b>${formatBrazilianCurrency(expense.v)}</b>
        <button class="b s g" data-edit-expense="${index}" data-expense-phone="${esc(id)}">Editar</button>
      </div>`,
              )
              .join('')}</div>
      <p class="k">Total: ${formatBrazilianCurrency(calculatePhoneExpenses(phone))}</p>`
        : '<div class="empty">Nenhuma despesa neste aparelho.</div>';

    dialog.innerHTML = `
    <h3 style="margin:0 0 12px;font-size:18px;color:var(--tx)">
      Despesas – ${esc(phone.model)}
    </h3>
    ${expenses}
    <div class="row" style="margin-top:12px;justify-content:flex-end">
      <button class="b g" id="exp-close">Fechar</button>
      <button class="b" id="exp-add">Adicionar despesa</button>
    </div>`;

    dialog
        .querySelector('#exp-close')
        ?.addEventListener('click', () => dialog.close());
    dialog.querySelector('#exp-add')?.addEventListener('click', () => {
        dialog.close();
        addExpense(id);
    });
    dialog.querySelectorAll('[data-edit-expense]').forEach((button) => {
        button.addEventListener('click', () =>
            editExpense(
                button.dataset.expensePhone,
                Number(button.dataset.editExpense),
            ),
        );
    });

    dialog.showModal();
}

const PAYMENT_METHODS = [
    { v: '', l: 'Não informado' },
    'Pix',
    'Dinheiro',
    'Cartão',
    'Transferência',
];

const createSaleFields = (sale, extraFields) => [
    ...extraFields,
    createNumberField(['v', 'Valor da venda (R$)', { d: sale.v ?? '' }]),
    createDateField(sale.date || todayISO()),
    {
        k: 'pay',
        l: 'Forma de pagamento (opcional)',
        t: 'select',
        o: PAYMENT_METHODS,
        d: sale.pay || '',
    },
    createTextField('obs', 'Observações (opcional)', sale.obs),
];

function normalizeSaleForm(data, purchaseDate) {
    const cents = moneyToCents(data.v);
    if (!Number.isSafeInteger(cents) || cents < 0)
        throw new Error('valor da venda inválido');
    if (!validDate(data.date)) throw new Error('data da venda inválida');
    if (data.date < purchaseDate)
        throw new Error('a venda não pode ser anterior à compra');

    return {
        date: data.date,
        v: centsToMoney(cents),
        pay: String(data.pay || '').trim(),
        obs: String(data.obs || '').trim(),
    };
}

function registerSale(id) {
    const available = appState.ph.filter((phone) => !phone.sale);
    if (!available.length) {
        toast('Nenhum aparelho disponível para vender');
        return;
    }

    form(
        'Registrar venda',
        createSaleFields({}, [
            {
                k: 'id',
                l: 'Aparelho',
                t: 'select',
                o: available.map((phone) => ({
                    v: phone.id,
                    l:
                        phone.model +
                        ' ' +
                        (phone.cap || '') +
                        ' – gasto ' +
                        formatBrazilianCurrency(calculatePhoneCost(phone)),
                })),
                d: id,
            },
        ]),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === data.id);
            if (!target) throw new Error('aparelho não encontrado');
            target.sale = normalizeSaleForm(data, target.date);
            target.status = 'Vendido';
        },
    );
}

function editSale(id) {
    const phone = appState.ph.find((item) => item.id === id);
    if (!phone || !phone.sale) return;

    form(
        'Venda – ' + phone.model,
        createSaleFields(phone.sale, []),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target || !target.sale)
                throw new Error('venda não encontrada');
            target.sale = normalizeSaleForm(data, target.date);
        },
        (candidate) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (target) {
                target.sale = null;
                target.status = 'Disponível';
            }
        },
    );
}
