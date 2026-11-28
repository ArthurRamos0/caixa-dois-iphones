// Estado da aplicação
let appState = loadStoredState();
let view = 'dash';
let currentFilter = 'all';

const generateId = () => Math.random().toString(36).slice(2, 9);
const getAmountColorClass = (value) => (value < 0 ? 'rd' : 'gn');

const calculatePhoneExpenses = (phone) =>
    centsToMoney(
        sumCents(phone.exp || [], (expense) => moneyToCents(expense.v)),
    );

// Usa centavos inteiros para evitar arredondamento no custo total.
const calculatePhoneCost = (phone) => {
    const expenseCents = sumCents(phone.exp || [], (expense) =>
        moneyToCents(expense.v),
    );
    const total = moneyToCents(phone.cost) + expenseCents;
    if (!Number.isSafeInteger(total))
        throw new Error('total monetário fora do limite seguro');
    return centsToMoney(total);
};

function calculateTotals() {
    const sold = appState.ph.filter((phone) => phone.sale);
    const available = appState.ph.filter((phone) => !phone.sale);

    const purchaseCents = sumCents(appState.ph, (phone) =>
        moneyToCents(phone.cost),
    );
    const expensesCents = sumCents(appState.ph, (phone) =>
        sumCents(phone.exp || [], (expense) => moneyToCents(expense.v)),
    );
    const revenueCents = sumCents(sold, (phone) => moneyToCents(phone.sale.v));
    const profitCents = sumCents(sold, (phone) => {
        const expenseCents = sumCents(phone.exp || [], (expense) =>
            moneyToCents(expense.v),
        );
        return safeSubtractCents(
            moneyToCents(phone.sale.v),
            moneyToCents(phone.cost) + expenseCents,
        );
    });
    const inventoryCents = sumCents(available, (phone) => {
        const expenseCents = sumCents(phone.exp || [], (expense) =>
            moneyToCents(expense.v),
        );
        const total = moneyToCents(phone.cost) + expenseCents;
        if (!Number.isSafeInteger(total))
            throw new Error('total monetário fora do limite seguro');
        return total;
    });

    return {
        purchase: centsToMoney(purchaseCents),
        expenses: centsToMoney(expensesCents),
        spent: centsToMoney(purchaseCents + expensesCents),
        revenue: centsToMoney(revenueCents),
        profit: centsToMoney(profitCents),
        purchased: appState.ph.length,
        sold: sold.length,
        available: available.length,
        inventory: centsToMoney(inventoryCents),
    };
}

const createNumberField = (spec) => ({
    k: spec[0],
    l: spec[1],
    t: 'number',
    ...(spec[2] || {}),
});

const createDateField = (date = todayISO(), label = 'Data', required) => ({
    k: 'date',
    l: label,
    t: 'date',
    d: date,
    r: required,
});

const createTextField = (key, label, value) => ({
    k: key,
    l: label,
    r: false,
    d: value || '',
});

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

const CAPACITIES = ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
const CONDITIONS = ['Novo', 'Seminovo', 'Usado'];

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

const createSelectField = (key, label, options, value, required) => {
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
