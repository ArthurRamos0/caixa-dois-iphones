const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function fakeElement(initial = {}) {
    return {
        ...initial,
        style: {},
        dataset: initial.dataset || {},
        innerHTML: '',
        textContent: '',
        className: '',
        attrs: {},
        children: [],
        setAttribute(name, value) {
            this.attrs[name] = String(value);
        },
        addEventListener() {},
        append() {},
        appendChild(child) {
            this.children.push(child);
            return child;
        },
        remove() {},
        removeAttribute() {},
        replaceChildren() {
            this.children = [];
        },
        querySelector() {
            return null;
        },
        querySelectorAll() {
            return [];
        },
        showModal() {},
        close() {},
        classList: { toggle() {} },
    };
}

function memoryStorage(initial = {}) {
    const map = new Map(Object.entries(initial));
    return {
        failNextSet: null,
        failRemove: false,
        getItem(key) {
            return map.has(key) ? map.get(key) : null;
        },
        setItem(key, value) {
            if (this.failNextSet === key) {
                this.failNextSet = null;
                throw new Error('armazenamento cheio');
            }
            map.set(key, String(value));
        },
        removeItem(key) {
            if (this.failRemove) throw new Error('falha ao remover');
            map.delete(key);
        },
    };
}

function loadScripts(names, storage = memoryStorage()) {
    const main = fakeElement();
    const dlg = fakeElement();
    const toastElement = fakeElement();
    const submitButton = fakeElement({ disabled: false });
    const formElement = fakeElement({
        values: {},
        dataset: {},
        querySelector() {
            return submitButton;
        },
    });
    dlg.querySelector = (selector) => {
        if (selector === 'form') return formElement;
        if (selector === '#form-cancel') return fakeElement();
        if (selector === '#del') return fakeElement();
        return null;
    };
    dlg.querySelectorAll = () => [];

    const document = {
        querySelector(selector) {
            if (selector === '#m') return main;
            if (selector === '#dlg') return dlg;
            if (selector === '#toast') return toastElement;
            return null;
        },
        querySelectorAll() {
            return [];
        },
        createElement(tag) {
            return fakeElement({ tag });
        },
        body: fakeElement(),
        documentElement: fakeElement({ dataset: {} }),
    };

    class TestFormData {
        constructor(form) {
            this.entries = Object.entries(form.values || {});
        }
        [Symbol.iterator]() {
            return this.entries[Symbol.iterator]();
        }
    }

    const context = {
        console,
        Intl,
        localStorage: storage,
        window: null,
        document,
        $() {
            return null;
        },
        confirm: () => true,
        Blob,
        URL: {
            createObjectURL() {
                return 'blob:test';
            },
            revokeObjectURL() {},
        },
        FileReader,
        FormData: TestFormData,
        setTimeout,
        clearTimeout,
        location: { hash: '' },
        scrollTo() {},
        matchMedia: () => ({ matches: false, addEventListener() {} }),
    };
    context.window = context;

    for (const name of names)
        vm.runInNewContext(fs.readFileSync(`js/${name}`, 'utf8'), context, {
            filename: name,
        });

    context.__bridgeValue = undefined;
    const bridgedNames = [
        'R',
        'MAX_MONEY_CENTS',
        'moneyToCents',
        'centsToMoney',
        'validDate',
        'validId',
        'sumCents',
        'sum',
        'fd',
        'td',
        'validateState',
        'loadStoredState',
        'saveStoredState',
        'normalizeLoadedState',
        'restoreBackup',
        'exportBackup',
        'tot',
        'phExp',
        'phCost',
        'ask',
        'deletePh',
        'editPh',
        'buyPh',
        'form',
        'fix',
        'render',
        'V',
        'S',
        'view',
        'flt',
        'chart',
        'bindChartInteractions',
    ];
    for (const name of bridgedNames) {
        if (name === 'S') {
            Object.defineProperty(context, 'S', {
                configurable: true,
                enumerable: true,
                get: () => vm.runInContext('S', context),
                set: (value) => {
                    context.__bridgeValue = value;
                    vm.runInContext('S = __bridgeValue', context);
                },
            });
        } else {
            Object.defineProperty(context, name, {
                configurable: true,
                enumerable: true,
                get: () => vm.runInContext(name, context),
            });
        }
    }
    context.__dialog = dlg;
    context.__main = main;
    context.__form = formElement;
    return context;
}

const validPhone = (overrides = {}) => ({
    id: 'phone1',
    model: 'iPhone 13',
    cond: 'Seminovo',
    cost: 1500,
    date: '2026-01-10',
    exp: [],
    sale: null,
    bat: '',
    ...overrides,
});

test('dinheiro rejeita precisão incompatível e usa centavos seguros', () => {
    const cx = loadScripts(['utils.js']);
    assert.equal(cx.moneyToCents('1500,00'), 150000);
    assert.equal(cx.moneyToCents(1500), 150000);
    assert.equal(cx.moneyToCents('1500.001'), NaN);
    assert.equal(cx.moneyToCents(-1), NaN);
    assert.equal(cx.centsToMoney(150000), 1500);
    assert.throws(() => cx.centsToMoney(Number.MAX_SAFE_INTEGER), /monetário/);
});

test('formatação em reais trata zero, negativos e positivos', () => {
    const cx = loadScripts(['utils.js']);
    assert.match(cx.R(0), /R\$/);
    assert.match(cx.R(-12.5), /-.*R\$|R\$.*-/);
    assert.match(cx.R(1500), /1\.500,00/);
    assert.throws(() => cx.R(NaN), /inválido/);
    assert.throws(() => cx.R(Infinity), /inválido/);
    assert.throws(() => cx.R(null), /inválido/);
});

test('datas válidas são validadas sem aceitar datas impossíveis', () => {
    const cx = loadScripts(['utils.js']);
    assert.equal(cx.validDate('2024-02-29'), true);
    assert.equal(cx.validDate('2025-02-29'), false);
    assert.equal(cx.validDate('28/11/2026'), false);
});

test('backup válido e identificadores duplicados', () => {
    const cx = loadScripts(['utils.js', 'storage.js']);
    const a = validPhone();
    assert.equal(cx.validateState({ ph: [a], mov: [] }), true);
    assert.equal(cx.validateState({ ph: [a, validPhone()], mov: [] }), false);
    assert.equal(cx.validateState({ ph: 'corrompido', mov: [] }), false);
});

test('dashboard inicializa sem ReferenceError', () => {
    const cx = loadScripts([
        'utils.js',
        'storage.js',
        'core.js',
        'dashboard.js',
        'phone-cards.js',
        'views.js',
        'app.js',
    ]);
    assert.doesNotThrow(() => cx.render());
    assert.match(cx.__main.innerHTML, /Painel financeiro/);
});

test('custo, faturamento, lucro e margem são calculados com centavos', () => {
    const cx = loadScripts([
        'utils.js',
        'storage.js',
        'core.js',
        'phone-cards.js',
    ]);
    const phone = validPhone({
        cost: 1000,
        exp: [{ desc: 'Película', v: 100, d: '2026-01-11' }],
        sale: { date: '2026-01-12', v: 1500, pay: 'Pix', obs: '' },
    });
    cx.S = { ph: [phone], mov: [] };
    const totals = cx.tot();
    assert.equal(cx.phExp(phone), 100);
    assert.equal(cx.phCost(phone), 1100);
    assert.equal(totals.compra, 1000);
    assert.equal(totals.extra, 100);
    assert.equal(totals.gastos, 1100);
    assert.equal(totals.fat, 1500);
    assert.equal(totals.lucro, 400);
    assert.match(cx.phCard(phone), /26\.7%/);
});

test('edição real mantém memória e persistência após falha e nova tentativa', async () => {
    const original = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(original) });
    const cx = loadScripts(
        ['utils.js', 'storage.js', 'core.js', 'inventory.js', 'forms.js'],
        storage,
    );
    cx.S = cx.loadStoredState();

    cx.editPh('phone1');
    cx.__form.values = {
        model: 'iPhone 13',
        cap: '',
        color: '',
        bat: '',
        cond: 'Seminovo',
        cost: '16',
        date: '2026-01-10',
        acc: '',
        obs: '',
    };

    storage.failNextSet = 'cx2';
    await cx.__form.onsubmit({ preventDefault() {}, target: cx.__form });
    assert.equal(cx.S.ph[0].cost, 1500);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph[0].cost, 1500);

    cx.__form.values.cost = '17';
    await cx.__form.onsubmit({ preventDefault() {}, target: cx.__form });
    assert.equal(cx.S.ph[0].cost, 17);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph[0].cost, 17);
});

test('exclusão confirma, cancela e permite nova tentativa após falha', () => {
    const original = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(original) });
    const cx = loadScripts(
        ['utils.js', 'storage.js', 'core.js', 'inventory.js'],
        storage,
    );
    cx.S = cx.loadStoredState();

    cx.confirm = () => false;
    cx.window.confirm = cx.confirm;
    assert.equal(cx.deletePh('phone1'), undefined);
    assert.equal(cx.S.ph.length, 1);

    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    storage.failNextSet = 'cx2';
    assert.equal(
        cx.ask('confirmar', (candidate) => {
            candidate.ph = [];
        }),
        false,
    );
    assert.equal(cx.S.ph.length, 1);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph.length, 1);

    assert.equal(
        cx.ask('confirmar', (candidate) => {
            candidate.ph = [];
        }),
        true,
    );
    assert.equal(cx.S.ph.length, 0);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph.length, 0);
});

test('JSON inválido preserva conteúdo bruto e bloqueia gravações', () => {
    const raw = '{"ph":';
    const storage = memoryStorage({ cx2: raw });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);
    assert.deepEqual(Array.from(cx.loadStoredState().ph), []);
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'invalid-json');
    assert.equal(cx.window.__CX2_STORAGE_ORIGINAL_RAW__, raw);
    assert.equal(cx.saveStoredState({ ph: [], mov: [] }), false);
});

test('estado corrompido não é convertido silenciosamente', () => {
    const raw = JSON.stringify({ ph: 'quebrado', mov: [] });
    const cx = loadScripts(
        ['utils.js', 'storage.js'],
        memoryStorage({ cx2: raw }),
    );
    assert.deepEqual(Array.from(cx.loadStoredState().ph), []);
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'corrupted-state');
    assert.equal(cx.window.__CX2_STORAGE_ORIGINAL_RAW__, raw);
});

test('restauração cancelada não altera nenhuma chave', () => {
    const original = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(original) });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);
    cx.confirm = () => false;
    cx.window.confirm = cx.confirm;
    class Reader {
        readAsText() {
            this.result = JSON.stringify({ ph: [], mov: [] });
            this.onload();
        }
    }
    cx.FileReader = Reader;
    cx.restoreBackup({ size: 100 });
    assert.equal(storage.getItem('cx2'), JSON.stringify(original));
    assert.equal(storage.getItem('cx2-backup-previous'), null);
});

test('restauração malsucedida preserva dados, cópia e bloqueio', () => {
    const raw = '{"ph":"quebrado"}';
    const storage = memoryStorage({ cx2: raw });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);
    cx.loadStoredState();
    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    class Reader {
        readAsText() {
            this.result = JSON.stringify({ ph: [], mov: [] });
            this.onload();
        }
    }
    cx.FileReader = Reader;
    storage.failNextSet = 'cx2-backup-previous';
    cx.restoreBackup({ size: 100 });
    assert.equal(storage.getItem('cx2'), raw);
    assert.equal(storage.getItem('cx2-backup-previous'), null);
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'corrupted-state');
});

test('restaurações consecutivas atualizam a cópia anterior explicitamente', () => {
    const stateA = { ph: [validPhone()], mov: [] };
    const stateB = {
        ph: [validPhone({ id: 'phone2', model: 'iPhone 14' })],
        mov: [],
    };
    const stateC = { ph: [], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(stateA) });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);

    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    class ReaderB {
        readAsText() {
            this.result = JSON.stringify(stateB);
            this.onload();
        }
    }
    cx.FileReader = ReaderB;
    cx.restoreBackup({ size: 100 });
    assert.equal(
        storage.getItem('cx2-backup-previous'),
        JSON.stringify(stateA),
    );

    class ReaderC {
        readAsText() {
            this.result = JSON.stringify(stateC);
            this.onload();
        }
    }
    cx.FileReader = ReaderC;
    cx.restoreBackup({ size: 100 });
    assert.equal(
        storage.getItem('cx2-backup-previous'),
        JSON.stringify(stateB),
    );
    assert.equal(storage.getItem('cx2'), JSON.stringify(stateC));
});

test('exportação durante corrupção usa o conteúdo original bruto', () => {
    const raw = '{"ph":"quebrado"}';
    const cx = loadScripts(
        ['utils.js', 'storage.js'],
        memoryStorage({ cx2: raw }),
    );
    cx.loadStoredState();
    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    cx.S = { ph: [], mov: [] };
    assert.doesNotThrow(() => cx.exportBackup());
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'corrupted-state');
    assert.equal(cx.window.__CX2_STORAGE_ORIGINAL_RAW__, raw);
});
