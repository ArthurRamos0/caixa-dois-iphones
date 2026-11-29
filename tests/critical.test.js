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
        addEventListener(type, listener) {
            this[`on${type}`] = listener;
        },
        click() {
            if (typeof this.onclick === 'function') this.onclick();
            if (this.tag === 'a' && this.ownerDocument) {
                const blob = this.ownerDocument.__capturedBlob;
                this.ownerDocument.__downloads.push({
                    content: blob ? blob.__text : '',
                    filename: this.download,
                    type: blob ? blob.type : null,
                });
            }
        },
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
        showModal() {
            this.open = true;
        },
        close() {
            this.open = false;
        },
        classList: { toggle() {} },
    };
}

class TestFile {
    constructor(parts = [], name = 'test', options = {}) {
        this.parts = parts;
        this.name = name;
        this.type = options.type || '';
        this.size = parts.reduce(
            (total, part) => total + String(part).length,
            0,
        );
    }
}

class TestFileReader {
    readAsText(file) {
        this.result =
            typeof file === 'string'
                ? file
                : file && typeof file.text === 'function'
                  ? undefined
                  : String(file);
        if (typeof this.onload === 'function') this.onload();
    }
}

class TestBlob {
    constructor(parts = [], options = {}) {
        this.parts = parts;
        this.type = options.type || '';
        this.__text = parts.map((part) => String(part)).join('');
        this.size = this.__text.length;
    }
    async text() {
        return this.__text;
    }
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
        __downloads: [],
        __capturedBlob: null,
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
            const element = fakeElement({ tag });
            element.ownerDocument = this;
            return element;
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
        confirm: () => true,
        Blob: TestBlob,
        URL: {
            createObjectURL(blob) {
                document.__capturedBlob = blob;
                return 'blob:test';
            },
            revokeObjectURL() {},
        },
        File: TestFile,
        FileReader: TestFileReader,
        FormData: TestFormData,
        setTimeout,
        clearTimeout,
        location: { hash: '' },
        scrollTo() {},
        matchMedia: () => ({ matches: false, addEventListener() {} }),
    };
    context.window = context;

    const hasRealRender =
        names.includes('app.js') || names.includes('dashboard.js');
    if (!hasRealRender) {
        context.render = () => {};
    }

    for (const name of names) {
        vm.runInNewContext(fs.readFileSync(`js/${name}`, 'utf8'), context, {
            filename: name,
        });
    }

    if (!names.includes('core.js')) {
        vm.runInContext('var appState = { ph: [], mov: [] };', context);
    }

    context.__bridgeValue = undefined;
    context.__dialog = dlg;
    context.__main = main;
    context.__form = formElement;

    const bridgedNames = new Set([
        'MAX_MONEY_CENTS',
        'moneyToCents',
        'centsToMoney',
        'validDate',
        'validId',
        'sumCents',
        'sum',
        'formatDateBrazilian',
        'todayISO',
        'validateState',
        'loadStoredState',
        'saveStoredState',
        'normalizeLoadedState',
        'restoreBackup',
        'exportBackup',
        'calculateTotals',
        'calculatePhoneExpenses',
        'calculatePhoneCost',
        'ask',
        'deletePhone',
        'editPhone',
        'registerPurchase',
        'form',
        'normalizePhoneForm',
        'renderPhoneCard',
        'renderPhoneFields',
        'V',
        'appState',
        'view',
        'currentFilter',
        'chart',
        'bindChartInteractions',
        'FileReader',
        'confirm',
        'formatBrazilianCurrency',
    ]);

    return new Proxy(context, {
        get(target, property) {
            if (typeof property !== 'string') return target[property];

            if (
                property === 'appState' ||
                property === 'view' ||
                property === 'currentFilter'
            ) {
                return vm.runInContext(
                    `(typeof ${property} === 'undefined' ? undefined : ${property})`,
                    target,
                );
            }

            if (Object.prototype.hasOwnProperty.call(target, property)) {
                const direct = target[property];
                if (
                    typeof direct === 'function' ||
                    !bridgedNames.has(property)
                ) {
                    return direct;
                }
            }

            if (bridgedNames.has(property)) {
                return vm.runInContext(
                    `(typeof ${property} === 'undefined' ? undefined : ${property})`,
                    target,
                );
            }

            return target[property];
        },
        set(target, property, value) {
            if (typeof property === 'string') {
                if (
                    property === 'appState' ||
                    property === 'view' ||
                    property === 'currentFilter'
                ) {
                    target.__bridgeValue = value;
                    vm.runInContext(`${property} = __bridgeValue`, target);
                    return true;
                }
                if (property === 'confirm') {
                    target.confirm = value;
                    target.window.confirm = value;
                    return true;
                }
            }
            target[property] = value;
            return true;
        },
    });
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
    assert.match(cx.formatBrazilianCurrency(0), /R\$/);
    assert.match(cx.formatBrazilianCurrency(-12.5), /-.*R\$|R\$.*-/);
    assert.match(cx.formatBrazilianCurrency(1500), /1\.500,00/);
    assert.throws(() => cx.formatBrazilianCurrency(NaN), /inválido/);
    assert.throws(() => cx.formatBrazilianCurrency(Infinity), /inválido/);
    assert.throws(() => cx.formatBrazilianCurrency(null), /inválido/);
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

    cx.view = 'ip';
    assert.doesNotThrow(() => cx.render());
    assert.match(cx.__main.innerHTML, /Aparelhos/);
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
    cx.appState = { ph: [phone], mov: [] };
    const totals = cx.calculateTotals();
    assert.equal(cx.calculatePhoneExpenses(phone), 100);
    assert.equal(cx.calculatePhoneCost(phone), 1100);
    assert.equal(totals.purchase, 1000);
    assert.equal(totals.expenses, 100);
    assert.equal(totals.spent, 1100);
    assert.equal(totals.revenue, 1500);
    assert.equal(totals.profit, 400);
    assert.match(cx.renderPhoneCard(phone), /26,7%/);
});

test('edição real mantém memória e persistência após falha e nova tentativa', async () => {
    const original = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(original) });
    const cx = loadScripts(
        ['utils.js', 'storage.js', 'core.js', 'inventory.js', 'forms.js'],
        storage,
    );
    cx.appState = cx.loadStoredState();

    cx.editPhone('phone1');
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
    assert.equal(cx.appState.ph[0].cost, 1500);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph[0].cost, 1500);

    cx.__form.values.cost = '17';
    await cx.__form.onsubmit({ preventDefault() {}, target: cx.__form });
    assert.equal(cx.appState.ph[0].cost, 17);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph[0].cost, 17);
});

test('exclusão confirma, cancela e permite nova tentativa após falha', () => {
    const original = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(original) });
    const cx = loadScripts(
        ['utils.js', 'storage.js', 'core.js', 'inventory.js'],
        storage,
    );
    cx.appState = cx.loadStoredState();

    cx.confirm = () => false;
    cx.window.confirm = cx.confirm;
    assert.equal(cx.deletePhone('phone1'), undefined);
    assert.equal(cx.appState.ph.length, 1);

    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    storage.failNextSet = 'cx2';
    assert.equal(cx.deletePhone('phone1'), undefined);
    assert.equal(cx.appState.ph.length, 1);
    assert.equal(JSON.parse(storage.getItem('cx2')).ph.length, 1);

    assert.equal(cx.deletePhone('phone1'), undefined);
    assert.equal(cx.appState.ph.length, 0);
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

    const backupStorage = memoryStorage({ cx2: raw });
    const backupCx = loadScripts(['utils.js', 'storage.js'], backupStorage);
    backupCx.loadStoredState();
    backupCx.confirm = () => true;
    backupCx.window.confirm = backupCx.confirm;
    class BackupReader {
        readAsText() {
            this.result = JSON.stringify({ ph: [], mov: [] });
            this.onload();
        }
    }
    backupCx.FileReader = BackupReader;
    backupStorage.failNextSet = 'cx2-backup-previous';
    backupCx.restoreBackup({ size: 100 });
    assert.equal(backupStorage.getItem('cx2'), raw);
    assert.equal(backupStorage.getItem('cx2-backup-previous'), null);
    assert.equal(
        backupCx.window.__CX2_STORAGE_LOAD_ERROR__.kind,
        'corrupted-state',
    );

    const cx2Storage = memoryStorage({ cx2: raw });
    const cx2 = loadScripts(['utils.js', 'storage.js'], cx2Storage);
    cx2.loadStoredState();
    cx2.confirm = () => true;
    cx2.window.confirm = cx2.confirm;
    class Cx2Reader {
        readAsText() {
            this.result = JSON.stringify({ ph: [], mov: [] });
            this.onload();
        }
    }
    cx2.FileReader = Cx2Reader;
    cx2Storage.failNextSet = 'cx2';
    cx2.restoreBackup({ size: 100 });
    assert.equal(cx2Storage.getItem('cx2'), raw);
    assert.equal(cx2Storage.getItem('cx2-backup-previous'), null);
    assert.equal(cx2.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'corrupted-state');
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

test('exportação captura nome e conteúdo nos cenários válido e corrompido', () => {
    const raw = '{"ph":"quebrado"}';
    const corrupted = loadScripts(
        ['utils.js', 'storage.js'],
        memoryStorage({ cx2: raw }),
    );
    corrupted.loadStoredState();
    corrupted.confirm = () => true;
    corrupted.window.confirm = corrupted.confirm;
    corrupted.appState = { ph: [], mov: [] };
    assert.doesNotThrow(() => corrupted.exportBackup());

    assert.equal(
        corrupted.document.__downloads[0].filename,
        'cx2-conteudo-original-recuperacao.json',
    );
    assert.equal(corrupted.document.__downloads[0].content, raw);
    assert.equal(corrupted.document.__downloads[0].type, 'application/json');
    assert.equal(
        corrupted.window.__CX2_STORAGE_LOAD_ERROR__.kind,
        'corrupted-state',
    );
    assert.equal(corrupted.window.__CX2_STORAGE_ORIGINAL_RAW__, raw);

    const state = { ph: [validPhone()], mov: [] };
    const valid = loadScripts(['utils.js', 'storage.js']);
    valid.appState = state;
    assert.doesNotThrow(() => valid.exportBackup());

    assert.equal(valid.document.__downloads[0].filename, 'backup.json');
    assert.equal(
        valid.document.__downloads[0].content,
        JSON.stringify(state, null, 2),
    );
    assert.equal(valid.document.__downloads[0].type, 'application/json');
});
