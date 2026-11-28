const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadScripts(names, storage = memoryStorage()) {
    const context = {
        console,
        localStorage: storage,
        window: {},
        document: {
            querySelector() {
                return null;
            },
            querySelectorAll() {
                return [];
            },
        },
        $() {
            return null;
        },
        toast() {},
        render() {},
        confirm: () => true,
        Blob,
        URL: {
            createObjectURL() {
                return 'blob:test';
            },
            revokeObjectURL() {},
        },
    };
    context.window = context;
    context.S = { ph: [], mov: [] };
    for (const name of names)
        vm.runInNewContext(fs.readFileSync(`js/${name}`, 'utf8'), context, {
            filename: name,
        });
    return context;
}

function memoryStorage(initial = {}) {
    const map = new Map(Object.entries(initial));
    return {
        getItem(key) {
            return map.has(key) ? map.get(key) : null;
        },
        setItem(key, value) {
            map.set(key, String(value));
        },
        removeItem(key) {
            map.delete(key);
        },
    };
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

test('cadastro, edição e nova tentativa após falha de gravação', () => {
    const storage = memoryStorage({
        cx2: JSON.stringify({ ph: [validPhone()], mov: [] }),
    });
    const cx = loadScripts(
        ['utils.js', 'storage.js', 'core.js', 'inventory.js', 'forms.js'],
        storage,
    );
    cx.S = cx.loadStoredState();

    let fail = true;
    cx.saveStoredState = () => {
        if (fail) return false;
        return true;
    };
    const candidate = JSON.parse(JSON.stringify(cx.S));
    const target = candidate.ph.find((p) => p.id === 'phone1');
    target.cost = 16;
    assert.equal(cx.saveStoredState(candidate), false);
    assert.equal(cx.S.ph[0].cost, 1500);

    fail = false;
    assert.equal(cx.saveStoredState(candidate), true);
    cx.S = candidate;
    assert.equal(cx.S.ph[0].cost, 16);

    candidate.ph[0].cost = 17;
    assert.equal(cx.validateState(candidate), true);
});

test('exclusão não altera o estado original antes da persistência', () => {
    const cx = loadScripts(['utils.js', 'storage.js', 'core.js']);
    cx.S = { ph: [validPhone()], mov: [] };
    cx.saveStoredState = () => false;
    let operationRan = false;
    assert.equal(
        cx.ask('confirmar', (candidate) => {
            operationRan = true;
            candidate.ph = [];
        }),
        false,
    );
    assert.equal(operationRan, true);
    assert.equal(cx.S.ph.length, 1);
});

test('JSON inválido preserva o conteúdo bruto e bloqueia gravações', () => {
    const raw = '{"ph":';
    const storage = memoryStorage({ cx2: raw });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);
    const loaded = cx.loadStoredState();
    assert.deepEqual(Array.from(loaded.ph), []);
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'invalid-json');
    assert.equal(cx.window.__CX2_STORAGE_ORIGINAL_RAW__, raw);
    assert.equal(cx.saveStoredState({ ph: [], mov: [] }), false);
});

test('ph inválida não é convertida silenciosamente em lista vazia', () => {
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
    const storage = memoryStorage({
        cx2: JSON.stringify({ ph: [validPhone()], mov: [] }),
    });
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
    assert.equal(
        storage.getItem('cx2'),
        JSON.stringify({ ph: [validPhone()], mov: [] }),
    );
    assert.equal(storage.getItem('cx2-backup-previous'), null);
});

test('restauração válida preserva a chave anterior e restauração inválida é rejeitada', () => {
    const previous = { ph: [validPhone()], mov: [] };
    const storage = memoryStorage({ cx2: JSON.stringify(previous) });
    const cx = loadScripts(['utils.js', 'storage.js'], storage);
    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    class ReaderValid {
        readAsText() {
            this.result = JSON.stringify({ ph: [], mov: [] });
            this.onload();
        }
    }
    cx.FileReader = ReaderValid;
    cx.restoreBackup({ size: 100 });
    assert.equal(
        storage.getItem('cx2-backup-previous'),
        JSON.stringify(previous),
    );
    assert.equal(storage.getItem('cx2'), JSON.stringify({ ph: [], mov: [] }));

    cx.confirm = () => true;
    cx.window.confirm = cx.confirm;
    class ReaderInvalid {
        readAsText() {
            this.result = '{"ph":"quebrado"}';
            this.onload();
        }
    }
    cx.FileReader = ReaderInvalid;
    cx.restoreBackup({ size: 100 });
    assert.equal(storage.getItem('cx2'), JSON.stringify({ ph: [], mov: [] }));
});

test('exportação durante corrupção não exporta estado vazio', () => {
    const raw = '{"ph":"quebrado"}';
    const cx = loadScripts(
        ['utils.js', 'storage.js'],
        memoryStorage({ cx2: raw }),
    );
    cx.loadStoredState();
    cx.confirm = () => false;
    cx.window.confirm = cx.confirm;
    cx.S = { ph: [], mov: [] };
    assert.doesNotThrow(() => cx.exportBackup());
    assert.equal(cx.window.__CX2_STORAGE_LOAD_ERROR__.kind, 'corrupted-state');
});
