/* ================================================================
   ARMAZENAMENTO E BACKUP
   Centraliza leitura, validação, exportação e restauração segura.
   ================================================================ */

const STORAGE_KEY = 'cx2';
const BACKUP_PRESERVE_KEY = 'cx2-backup-previous';

/** Carrega dados distinguindo primeiro acesso, dados válidos e diferentes formas de falha. */
function loadStoredState() {
    window.__CX2_STORAGE_LOAD_ERROR__ = null;
    window.__CX2_STORAGE_ORIGINAL_RAW__ = null;

    let raw;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
        const loadError = {
            kind: 'storage-unavailable',
            message: 'O armazenamento do navegador não pôde ser acessado.',
            raw: null,
        };
        window.__CX2_STORAGE_LOAD_ERROR__ = loadError;
        console.warn(loadError.message, error);
        return { ph: [], mov: [] };
    }

    if (raw === null) return { ph: [], mov: [] };

    let stored;
    try {
        stored = JSON.parse(raw);
    } catch (error) {
        const loadError = {
            kind: 'invalid-json',
            message: 'Os dados armazenados não são JSON válido.',
            raw,
        };
        window.__CX2_STORAGE_LOAD_ERROR__ = loadError;
        window.__CX2_STORAGE_ORIGINAL_RAW__ = raw;
        console.warn(loadError.message, error);
        return { ph: [], mov: [] };
    }

    try {
        const normalized = normalizeLoadedState(stored);
        if (!validateState(normalized))
            throw new Error('Estrutura armazenada inválida');
        return normalized;
    } catch (error) {
        const loadError = {
            kind: 'corrupted-state',
            message: 'A estrutura dos dados armazenados está corrompida.',
            raw,
        };
        window.__CX2_STORAGE_LOAD_ERROR__ = loadError;
        window.__CX2_STORAGE_ORIGINAL_RAW__ = raw;
        console.warn(loadError.message, error);
        return { ph: [], mov: [] };
    }
}

/** Salva somente estados válidos e não altera o valor anterior em caso de falha. */
function saveStoredState(state) {
    if (window.__CX2_STORAGE_LOAD_ERROR__) {
        toast(
            'Dados armazenados corrompidos foram preservados. Restaure um backup válido antes de salvar.',
            'error',
        );
        return false;
    }
    if (!validateState(state)) {
        toast('Não foi possível salvar: dados inválidos', 'error');
        return false;
    }
    try {
        const serialized = JSON.stringify(state);
        localStorage.setItem(STORAGE_KEY, serialized);
        return localStorage.getItem(STORAGE_KEY) === serialized;
    } catch (error) {
        console.warn('Falha ao gravar no localStorage.', error);
        toast(
            'Não foi possível salvar os dados: armazenamento indisponível ou cheio',
            'error',
        );
        return false;
    }
}

/** Validação completa usada no carregamento e na restauração. */
function validateState(state) {
    if (!state || typeof state !== 'object' || !Array.isArray(state.ph))
        return false;
    if (state.mov !== undefined && !Array.isArray(state.mov)) return false;

    const ids = new Set();
    let grandTotal = 0;
    for (const phone of state.ph) {
        if (!phone || typeof phone !== 'object') return false;
        if (!validId(phone.id) || ids.has(phone.id)) return false;
        ids.add(phone.id);
        if (typeof phone.model !== 'string' || !phone.model.trim())
            return false;
        if (typeof phone.cond !== 'string' || !phone.cond.trim()) return false;
        if (!validDate(phone.date)) return false;

        const costCents = moneyToCents(phone.cost);
        if (!Number.isSafeInteger(costCents) || costCents < 0) return false;
        grandTotal += costCents;
        if (
            !Number.isSafeInteger(grandTotal) ||
            Math.abs(grandTotal) > MAX_MONEY_CENTS
        )
            return false;

        if (phone.cap != null && typeof phone.cap !== 'string') return false;
        if (phone.color != null && typeof phone.color !== 'string')
            return false;
        if (phone.acc != null && typeof phone.acc !== 'string') return false;
        if (phone.obs != null && typeof phone.obs !== 'string') return false;
        if (
            phone.bat !== '' &&
            phone.bat != null &&
            (!Number.isFinite(phone.bat) || phone.bat < 0 || phone.bat > 100)
        )
            return false;
        if (!validPhoto(phone.photo)) return false;
        if (!Array.isArray(phone.exp)) return false;

        for (const expense of phone.exp) {
            if (!expense || typeof expense !== 'object') return false;
            if (typeof expense.desc !== 'string' || !expense.desc.trim())
                return false;
            const expenseCents = moneyToCents(expense.v);
            if (!Number.isSafeInteger(expenseCents) || expenseCents < 0)
                return false;
            grandTotal += expenseCents;
            if (
                !Number.isSafeInteger(grandTotal) ||
                Math.abs(grandTotal) > MAX_MONEY_CENTS
            )
                return false;
            if (expense.d !== '' && expense.d != null && !validDate(expense.d))
                return false;
        }

        if (phone.sale != null) {
            if (typeof phone.sale !== 'object' || !validDate(phone.sale.date))
                return false;
            if (phone.sale.date < phone.date) return false;
            const saleCents = moneyToCents(phone.sale.v);
            if (!Number.isSafeInteger(saleCents) || saleCents < 0) return false;
            grandTotal += saleCents;
            if (
                !Number.isSafeInteger(grandTotal) ||
                Math.abs(grandTotal) > MAX_MONEY_CENTS
            )
                return false;
            if (phone.sale.pay != null && typeof phone.sale.pay !== 'string')
                return false;
            if (phone.sale.obs != null && typeof phone.sale.obs !== 'string')
                return false;
        }
    }
    return true;
}

function normalizeLoadedState(stored) {
    if (!stored || typeof stored !== 'object' || Array.isArray(stored))
        throw new Error('Estado armazenado deve ser um objeto');
    if (!Array.isArray(stored.ph))
        throw new Error('A propriedade ph precisa ser uma lista');

    if (stored.mov !== undefined && !Array.isArray(stored.mov))
        throw new Error('A propriedade mov precisa ser uma lista');

    return {
        ...stored,
        ph: stored.ph,
        mov: Array.isArray(stored.mov) ? stored.mov : [],
    };
}

/** Restaura um backup somente após validação completa e confirmação. */
function restoreBackup(file) {
    if (!file) return;
    if (file.size > 10_000_000) {
        toast('Arquivo de backup excessivamente grande', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        let restored;
        try {
            restored = JSON.parse(reader.result);
            restored = normalizeLoadedState(restored);
            if (!validateState(restored))
                throw new Error('backup contém dados inválidos');
        } catch (error) {
            toast('Backup rejeitado: ' + error.message, 'error');
            return;
        }

        if (
            !window.confirm(
                'Restaurar este backup? Os dados atuais serão substituídos.',
            )
        ) {
            toast(
                'Restauração cancelada; nenhuma alteração foi feita',
                'success',
            );
            return;
        }

        let previousRaw;
        let existingRecovery = null;
        try {
            previousRaw = localStorage.getItem(STORAGE_KEY);
        } catch (error) {
            toast(
                'Não foi possível ler os dados anteriores. Restauração cancelada.',
                'error',
            );
            return;
        }

        if (previousRaw !== null) {
            try {
                existingRecovery = localStorage.getItem(BACKUP_PRESERVE_KEY);
            } catch (error) {
                toast(
                    'Não foi possível verificar a cópia de recuperação. Restauração cancelada.',
                    'error',
                );
                return;
            }

            if (
                existingRecovery !== null &&
                !window.confirm(
                    'Já existe uma cópia de recuperação. Substituí-la pelos dados atuais antes desta restauração?',
                )
            ) {
                toast(
                    'Restauração cancelada; a cópia existente não foi alterada',
                    'success',
                );
                return;
            }

            try {
                localStorage.setItem(BACKUP_PRESERVE_KEY, previousRaw);
                if (localStorage.getItem(BACKUP_PRESERVE_KEY) !== previousRaw)
                    throw new Error(
                        'verificação da cópia de recuperação falhou',
                    );
            } catch (error) {
                try {
                    if (existingRecovery === null)
                        localStorage.removeItem(BACKUP_PRESERVE_KEY);
                    else
                        localStorage.setItem(
                            BACKUP_PRESERVE_KEY,
                            existingRecovery,
                        );
                } catch (rollbackError) {
                    console.warn(
                        'Não foi possível restaurar completamente a cópia anterior.',
                        rollbackError,
                    );
                }

                const download = window.confirm(
                    'Não há espaço seguro para guardar uma cópia anterior. Deseja baixar os dados anteriores antes da restauração?',
                );
                if (download)
                    downloadText(
                        previousRaw,
                        'cx2-dados-anteriores.json',
                        'application/json',
                    );
                toast(
                    'Restauração cancelada: dados anteriores não foram preservados',
                    'error',
                );
                return;
            }
        }

        try {
            const serialized = JSON.stringify(restored);
            localStorage.setItem(STORAGE_KEY, serialized);
            if (localStorage.getItem(STORAGE_KEY) !== serialized)
                throw new Error('não foi possível confirmar a gravação');
        } catch (error) {
            try {
                if (previousRaw === null) localStorage.removeItem(STORAGE_KEY);
                else localStorage.setItem(STORAGE_KEY, previousRaw);

                if (existingRecovery === null)
                    localStorage.removeItem(BACKUP_PRESERVE_KEY);
                else
                    localStorage.setItem(BACKUP_PRESERVE_KEY, existingRecovery);
            } catch (rollbackError) {
                console.warn(
                    'Falha ao desfazer parcialmente uma restauração.',
                    rollbackError,
                );
            }
            toast(
                'Falha na restauração; os dados originais e o bloqueio de proteção foram preservados.',
                'error',
            );
            return;
        }

        S = restored;
        window.__CX2_STORAGE_LOAD_ERROR__ = null;
        window.__CX2_STORAGE_ORIGINAL_RAW__ = null;
        render();
        toast('Backup restaurado com sucesso', 'success');
    };

    reader.onerror = () =>
        toast('Não foi possível ler o arquivo de backup', 'error');
    reader.readAsText(file);
}

function downloadText(content, filename, type = 'application/json') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function exportBackup() {
    const loadError = window.__CX2_STORAGE_LOAD_ERROR__;
    if (loadError) {
        const original = window.__CX2_STORAGE_ORIGINAL_RAW__;
        toast(
            'Exportação normal bloqueada: os dados armazenados estão corrompidos.',
            'error',
        );
        if (
            original != null &&
            window.confirm(
                'Exportar separadamente o conteúdo original para recuperação?',
            )
        ) {
            downloadText(
                original,
                'cx2-conteudo-original-recuperacao.json',
                'application/json',
            );
            toast('Conteúdo original exportado integralmente', 'success');
        }
        return;
    }

    try {
        if (!validateState(S)) throw new Error('estado atual inválido');
        downloadText(JSON.stringify(S, null, 2), 'backup.json');
        toast('Backup exportado com sucesso', 'success');
    } catch (error) {
        toast('Não foi possível exportar o backup: ' + error.message, 'error');
    }
}

/** Função para download */
function dl() {
    exportBackup();
}
