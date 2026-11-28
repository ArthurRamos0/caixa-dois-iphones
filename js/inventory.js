/* ================================================================
   CAIXA DOIS – INVENTÁRIO
   Responsável por compras, despesas, vendas e exclusões.
   ================================================================ */

/* ---------------------------------------------------------------
   1. CADASTRO E EDIÇÃO DE APARELHOS
   --------------------------------------------------------------- */
function buyPh() {
    form('Comprar iPhone', phFields(), (candidate, data) => {
        candidate.ph.push({
            id: uid(),
            ...fix(data),
            exp: [],
            sale: null,
        });
    });
}

function editPh(id) {
    const phone = S.ph.find((item) => item.id === id);
    if (!phone) return;

    form(
        'Editar aparelho',
        phFields(phone),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target) throw new Error('aparelho não encontrado');
            Object.assign(target, fix(data, target.photo));
        },
        (candidate) => {
            candidate.ph = candidate.ph.filter((item) => item.id !== id);
        },
    );
}

/* ---------------------------------------------------------------
   2. EXCLUSÃO DEFINITIVA DE APARELHOS
   --------------------------------------------------------------- */
function deletePh(id) {
    const phone = S.ph.find((item) => item.id === id);

    if (!phone) {
        toast('Aparelho não encontrado');
        return;
    }

    // Monta o identificador exibido na confirmação e informa a situação atual.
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

/* ---------------------------------------------------------------
   3. DESPESAS ADICIONAIS
   --------------------------------------------------------------- */
const CAT = [
    'Capinha',
    'Película',
    'Carregador',
    'Cabo',
    'Manutenção',
    'Troca de bateria',
    'Outros acessórios',
];

const EXPF = (expense) => [
    {
        k: 'desc',
        l: 'Descrição',
        d: expense.desc,
        list: CAT,
    },
    N(['v', 'Valor (R$)', { d: expense.v ?? '' }]),
    D(expense.d || '', 'Data (opcional)', false),
];

function expPh(id) {
    const phone = S.ph.find((item) => item.id === id);
    if (!phone) return;

    form(
        'Nova despesa – ' + phone.model,
        EXPF({ d: td() }),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target) throw new Error('aparelho não encontrado');
            const desc = String(data.desc || '').trim();
            const cents = moneyToCents(data.v);
            if (!desc) throw new Error('descrição da despesa é obrigatória');
            if (!Number.isSafeInteger(cents) || cents < 0)
                throw new Error('valor da despesa inválido');
            if (data.date && !validDate(data.date))
                throw new Error('data da despesa inválida');
            target.exp.push({
                desc,
                v: centsToMoney(cents),
                d: data.date || '',
            });
        },
    );
}

function editExp(id, index) {
    const phone = S.ph.find((item) => item.id === id);
    if (!phone || !phone.exp[index]) return;
    const expense = phone.exp[index];

    form(
        'Editar despesa',
        EXPF(expense),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target || !target.exp[index])
                throw new Error('despesa não encontrada');
            const desc = String(data.desc || '').trim();
            const cents = moneyToCents(data.v);
            if (!desc) throw new Error('descrição da despesa é obrigatória');
            if (!Number.isSafeInteger(cents) || cents < 0)
                throw new Error('valor da despesa inválido');
            if (data.date && !validDate(data.date))
                throw new Error('data da despesa inválida');
            Object.assign(target.exp[index], {
                desc,
                v: centsToMoney(cents),
                d: data.date || '',
            });
        },
        (candidate) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (target) target.exp.splice(index, 1);
        },
    );
}

function listExp(id) {
    const phone = S.ph.find((item) => item.id === id);
    const dialog = $('#dlg');

    const expenses = phone.exp.length
        ? `<div class="list">${phone.exp
              .map(
                  (expense, index) => `
      <div class="li">
        <div class="d">
          <div>${esc(expense.desc)}</div>
          <div class="k">${fd(expense.d)}</div>
        </div>
        <b>${R(expense.v)}</b>
        <button class="b s g" data-edit-expense="${index}" data-expense-phone="${esc(id)}">Editar</button>
      </div>`,
              )
              .join('')}</div>
      <p class="k">Total: ${R(phExp(phone))}</p>`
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
        expPh(id);
    });
    dialog.querySelectorAll('[data-edit-expense]').forEach((button) => {
        button.addEventListener('click', () =>
            editExp(
                button.dataset.expensePhone,
                Number(button.dataset.editExpense),
            ),
        );
    });

    dialog.showModal();
}

/* ---------------------------------------------------------------
   4. CADASTRO E EDIÇÃO DE VENDAS
   --------------------------------------------------------------- */
const PAY = [
    { v: '', l: 'Não informado' },
    'Pix',
    'Dinheiro',
    'Cartão',
    'Transferência',
];

const SALEF = (sale, extraFields) => [
    ...extraFields,
    N(['v', 'Valor da venda (R$)', { d: sale.v ?? '' }]),
    D(sale.date || td()),
    {
        k: 'pay',
        l: 'Forma de pagamento (opcional)',
        t: 'select',
        o: PAY,
        d: sale.pay || '',
    },
    TX('obs', 'Observações (opcional)', sale.obs),
];

function sellPh(id) {
    const available = S.ph.filter((phone) => !phone.sale);

    if (!available.length) {
        toast('Nenhum aparelho disponível para vender');
        return;
    }

    form(
        'Registrar venda',
        SALEF({}, [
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
                        R(phCost(phone)),
                })),
                d: id,
            },
        ]),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === data.id);
            if (!target) throw new Error('aparelho não encontrado');
            const cents = moneyToCents(data.v);
            if (!Number.isSafeInteger(cents) || cents < 0)
                throw new Error('valor da venda inválido');
            if (!validDate(data.date))
                throw new Error('data da venda inválida');
            if (data.date < target.date)
                throw new Error('a venda não pode ser anterior à compra');
            target.sale = {
                date: data.date,
                v: centsToMoney(cents),
                pay: String(data.pay || '').trim(),
                obs: String(data.obs || '').trim(),
            };
            target.status = 'Vendido';
        },
    );
}

function editSale(id) {
    const phone = S.ph.find((item) => item.id === id);
    if (!phone || !phone.sale) return;

    form(
        'Venda – ' + phone.model,
        SALEF(phone.sale, []),
        (candidate, data) => {
            const target = candidate.ph.find((item) => item.id === id);
            if (!target || !target.sale)
                throw new Error('venda não encontrada');
            const cents = moneyToCents(data.v);
            if (!Number.isSafeInteger(cents) || cents < 0)
                throw new Error('valor da venda inválido');
            if (!validDate(data.date))
                throw new Error('data da venda inválida');
            if (data.date < target.date)
                throw new Error('a venda não pode ser anterior à compra');
            target.sale = {
                date: data.date,
                v: centsToMoney(cents),
                pay: String(data.pay || '').trim(),
                obs: String(data.obs || '').trim(),
            };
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
