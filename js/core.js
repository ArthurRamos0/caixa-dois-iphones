/* ================================================================
   CAIXA DOIS – CORE DA APLICAÇÃO
   Responsável por estado, persistência, cálculos e utilitários.
   ================================================================ */

/* ---------------------------------------------------------------
   1. ESTADO CENTRAL DA APLICAÇÃO
   Os dados financeiros continuam sendo armazenados na chave cx2.
   --------------------------------------------------------------- */
let S = loadStoredState();
let view = 'dash';
let flt = 'all';

/* Mantido como alias para preservar todas as chamadas existentes. */
const save = () => saveStoredState(S);

/* ---------------------------------------------------------------
   2. IDENTIFICADORES E CLASSIFICADORES
   --------------------------------------------------------------- */
const uid = () => Math.random().toString(36).slice(2, 9);
const cl = (value) => (value < 0 ? 'rd' : 'gn');

/* ---------------------------------------------------------------
   6. CÁLCULOS FINANCEIROS
   --------------------------------------------------------------- */
const phExp = (phone) =>
    centsToMoney(
        sumCents(phone.exp || [], (expense) => moneyToCents(expense.v)),
    );

const phCost = (phone) => {
    const expenseCents = sumCents(phone.exp || [], (expense) =>
        moneyToCents(expense.v),
    );
    const total = moneyToCents(phone.cost) + expenseCents;
    if (!Number.isSafeInteger(total))
        throw new Error('total monetário fora do limite seguro');
    return centsToMoney(total);
};

function tot() {
    const sold = S.ph.filter((phone) => phone.sale);
    const available = S.ph.filter((phone) => !phone.sale);

    const compraCents = sumCents(S.ph, (phone) => moneyToCents(phone.cost));
    const extraCents = sumCents(S.ph, (phone) =>
        sumCents(phone.exp || [], (expense) => moneyToCents(expense.v)),
    );
    const faturamentoCents = sumCents(sold, (phone) =>
        moneyToCents(phone.sale.v),
    );
    const lucroCents = sumCents(sold, (phone) => {
        const costCents = sumCents(phone.exp || [], (expense) =>
            moneyToCents(expense.v),
        );
        const totalPhoneCents = safeSubtractCents(
            moneyToCents(phone.sale.v),
            moneyToCents(phone.cost) + costCents,
        );
        return totalPhoneCents;
    });
    const paradoCents = sumCents(available, (phone) => {
        const expenseCents = sumCents(phone.exp || [], (expense) =>
            moneyToCents(expense.v),
        );
        const total = moneyToCents(phone.cost) + expenseCents;
        if (!Number.isSafeInteger(total))
            throw new Error('total monetário fora do limite seguro');
        return total;
    });

    return {
        compra: centsToMoney(compraCents),
        extra: centsToMoney(extraCents),
        gastos: centsToMoney(compraCents + extraCents),
        fat: centsToMoney(faturamentoCents),
        lucro: centsToMoney(lucroCents),
        n: S.ph.length,
        vend: sold.length,
        disp: available.length,
        parado: centsToMoney(paradoCents),
    };
}

/* ---------------------------------------------------------------
   7. DEFINIÇÕES DOS CAMPOS DE FORMULÁRIO
   --------------------------------------------------------------- */
const N = (spec) => ({
    k: spec[0],
    l: spec[1],
    t: 'number',
    ...(spec[2] || {}),
});

const D = (date = td(), label = 'Data', required) => ({
    k: 'date',
    l: label,
    t: 'date',
    d: date,
    r: required,
});

const TX = (key, label, value) => ({
    k: key,
    l: label,
    r: false,
    d: value || '',
});

/* ---------------------------------------------------------------
   8. LISTAS DE OPÇÕES
   --------------------------------------------------------------- */
const MODELS = [
    'iPhone XR',
    'iPhone XS',
    'iPhone XS Max',
    'iPhone 11',
    'iPhone 11 Pro',
    'iPhone 11 Pro Max',
    'iPhone SE (2ª geração)',
    'iPhone SE (3ª geração)',
    'iPhone 12 mini',
    'iPhone 12',
    'iPhone 12 Pro',
    'iPhone 12 Pro Max',
    'iPhone 13 mini',
    'iPhone 13',
    'iPhone 13 Pro',
    'iPhone 13 Pro Max',
    'iPhone 14',
    'iPhone 14 Plus',
    'iPhone 14 Pro',
    'iPhone 14 Pro Max',
    'iPhone 15',
    'iPhone 15 Plus',
    'iPhone 15 Pro',
    'iPhone 15 Pro Max',
    'iPhone 16',
    'iPhone 16 Plus',
    'iPhone 16 Pro',
    'iPhone 16 Pro Max',
];

const CAPS = ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
const CONDS = ['Novo', 'Seminovo', 'Usado'];

const COLORS = [
    'Preto',
    'Branco',
    'Azul',
    'Verde',
    'Rosa',
    'Roxo',
    'Vermelho',
    'Amarelo',
    'Grafite',
    'Dourado',
    'Prata',
    'Titânio natural',
    'Titânio preto',
    'Titânio branco',
    'Titânio azul',
    'Titânio deserto',
];

/* ---------------------------------------------------------------
   9. CONSTRUÇÃO DE CAMPOS DE SELEÇÃO
   --------------------------------------------------------------- */
const opt = (key, label, options, value, required) => {
    const allowCustomValue = value && !options.includes(value);
    const emptyOption = required ? [] : [{ v: '', l: 'Não informado' }];

    return {
        k: key,
        l: label,
        t: 'select',
        o: emptyOption.concat(allowCustomValue ? [...options, value] : options),
        d: value || (required ? options[0] : ''),
    };
};

// A seleção $ é fornecida pelo módulo utils.js.
