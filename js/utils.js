/* ================================================================
   FUNÇÕES AUXILIARES
   Helpers puros reutilizados por telas, formulários e persistência.
   ================================================================ */

/** Retorna o primeiro elemento correspondente ao seletor informado. */
const $ = (selector) => document.querySelector(selector);

/** Remove caracteres especiais antes de inserir texto gerado no HTML. */
const esc = (value) =>
    String(value ?? '').replace(
        /[&<>"']/g,
        (character) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[character],
    );

/** Limite monetário seguro: até R$ 9.999.999.999,99 em centavos inteiros. */
const MAX_MONEY_CENTS = 999_999_999_999;

/** Soma valores inteiros em centavos com proteção contra estouro seguro. */
const sumCents = (items, getValue) => {
    let total = 0;
    for (const item of items) {
        const cents = getValue(item);
        if (!Number.isSafeInteger(cents) || Math.abs(cents) > MAX_MONEY_CENTS)
            throw new Error('total monetário fora do limite seguro');
        const next = total + cents;
        if (!Number.isSafeInteger(next) || Math.abs(next) > MAX_MONEY_CENTS)
            throw new Error('total monetário fora do limite seguro');
        total = next;
    }
    return total;
};

/** Soma os valores calculados de uma lista. */
const sum = (items, getValue) =>
    items.reduce((total, item) => total + getValue(item), 0);

/** Retorna a data local atual no formato YYYY-MM-DD. */
const td = () => {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

/** Valida uma data no formato ISO usada pela aplicação. */
const validDate = (value) => {
    if (
        typeof value !== 'string' ||
        /^\d{4}-\d{2}-\d{2}$/.test(value) === false
    )
        return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
};

/** Converte uma data ISO em apresentação brasileira. */
const fd = (date) =>
    validDate(date) ? date.split('-').reverse().join('/') : '';

/** Converte reais em centavos sem aceitar arredondamento mascarado. */
const moneyToCents = (value) => {
    let text;
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return NaN;
        text = String(value);
    } else if (typeof value === 'string') {
        text = value.trim().replace(',', '.');
    } else {
        return NaN;
    }

    if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return NaN;
    const [whole, fraction = ''] = text.split('.');
    const centsText = whole + fraction.padEnd(2, '0');
    if (!/^\d+$/.test(centsText)) return NaN;
    const cents = Number(centsText);
    return Number.isSafeInteger(cents) && cents >= 0 && cents <= MAX_MONEY_CENTS
        ? cents
        : NaN;
};

/** Converte centavos inteiros em reais dentro do limite monetário seguro. */
const centsToMoney = (cents) => {
    if (!Number.isSafeInteger(cents) || Math.abs(cents) > MAX_MONEY_CENTS)
        throw new Error('valor monetário fora do limite seguro');
    return cents / 100;
};

/** Formata reais brasileiros sem mascarar valores inválidos como zero. */
const R = (value) => {
    let reais;
    if (typeof value === 'number') {
        if (!Number.isFinite(value))
            throw new Error('valor monetário inválido');
        reais = value;
    } else if (typeof value === 'string') {
        const text = value.trim().replace(',', '.');
        if (!/^[-]?\d+(?:\.\d{1,2})?$/.test(text))
            throw new Error('valor monetário inválido');
        reais = Number(text);
    } else {
        throw new Error('valor monetário inválido');
    }

    if (!Number.isFinite(reais) || Math.abs(reais * 100) > MAX_MONEY_CENTS)
        throw new Error('valor monetário fora do limite seguro');

    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(reais);
};

const safeSubtractCents = (saleCents, costCents) => {
    if (!Number.isSafeInteger(saleCents) || !Number.isSafeInteger(costCents))
        throw new Error('valor monetário inválido');
    const result = saleCents - costCents;
    if (!Number.isSafeInteger(result) || Math.abs(result) > MAX_MONEY_CENTS)
        throw new Error('total monetário fora do limite seguro');
    return result;
};

let toastTimer = null;
/** Exibe uma notificação acessível e substitui notificações anteriores. */
function toast(message, type = 'success') {
    const element = $('#toast');
    if (!element) return;
    if (toastTimer) window.clearTimeout(toastTimer);

    element.textContent = String(message ?? '');
    element.className = `toast-${type}`;
    element.style.display = 'flex';
    element.setAttribute('role', type === 'error' ? 'alert' : 'status');
    element.setAttribute(
        'aria-live',
        type === 'error' ? 'assertive' : 'polite',
    );
    toastTimer = window.setTimeout(() => {
        element.style.display = 'none';
        element.className = '';
        element.textContent = '';
        toastTimer = null;
    }, 4000);
}

/** Solicita confirmação e grava uma cópia transacional. */
function ask(message, operation, successMessage = 'Operação concluída') {
    if (!window.confirm(message)) return false;

    const previous = JSON.parse(JSON.stringify(S));
    const candidate = JSON.parse(JSON.stringify(S));
    try {
        if (typeof operation === 'function') operation(candidate);
        if (!validateState(candidate))
            throw new Error('Os dados alterados são inválidos');
        if (!saveStoredState(candidate)) {
            S = previous;
            render();
            return false;
        }
        S = candidate;
        render();
        toast(successMessage, 'success');
        return true;
    } catch (error) {
        S = previous;
        toast('Não foi possível concluir: ' + error.message, 'error');
        render();
        return false;
    }
}

/** Valida que um identificador não pode fugir para atributos ou código HTML. */
const validId = (value) =>
    typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);

/** Aceita apenas fotos JPEG/PNG/WebP codificadas em data URI. */
const validPhoto = (value) => {
    if (value === '' || value == null) return true;
    if (typeof value !== 'string') return false;
    if (value.length > 2_000_000) return false;
    return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
};
