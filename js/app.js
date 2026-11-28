/* ================================================================
   CAIXA DOIS – INICIALIZAÇÃO E NAVEGAÇÃO
   Responsável por alternar telas e iniciar a aplicação.
   ================================================================ */

/* ---------------------------------------------------------------
   2. RENDERIZAÇÃO DA TELA ATIVA
   --------------------------------------------------------------- */
function render() {
    document.querySelectorAll('nav button[data-v]').forEach((button) => {
        button.classList.toggle('on', button.dataset.v === view);
    });

    $('#m').innerHTML = V[view]();

    document.querySelectorAll('[data-action]').forEach((button) => {
        button.addEventListener('click', () => {
            const id = button.dataset.id;
            if (!validId(id)) return;
            const action = button.dataset.action;
            if (action === 'edit-sale') editSale(id);
            if (action === 'sell') sellPh(id);
            if (action === 'expenses') listExp(id);
            if (action === 'edit') editPh(id);
            if (action === 'delete') deletePh(id);
        });
    });

    document.querySelectorAll('[data-app-action]').forEach((button) => {
        button.addEventListener('click', () => {
            if (button.dataset.appAction === 'buy') buyPh();
            if (button.dataset.appAction === 'sell') sellPh();
            if (button.dataset.appAction === 'backup') dl();
            if (button.dataset.appAction === 'restore')
                $('#backup-file')?.click();
        });
    });

    document.querySelectorAll('[data-filter]').forEach((button) => {
        button.addEventListener('click', () => {
            flt = button.dataset.filter;
            render();
        });
    });

    $('#backup-file')?.addEventListener('change', (event) => {
        restoreBackup(event.target.files[0]);
        event.target.value = '';
    });

    if (view === 'dash') {
        tip(CH.length - 1);
        bindChartInteractions();
    }
}

/* ---------------------------------------------------------------
   2. EVENTOS DE NAVEGAÇÃO
   --------------------------------------------------------------- */
document.querySelectorAll('nav button[data-v]').forEach((button) => {
    button.addEventListener('click', () => {
        view = button.dataset.v;
        location.hash = view;
        render();
        scrollTo(0, 0);
    });
});

/* ---------------------------------------------------------------
   3. RECUPERAÇÃO DA TELA NA URL
   --------------------------------------------------------------- */
try {
    const hash = location.hash.slice(1);

    if (V[hash]) {
        view = hash;
    }
} catch (error) {
    console.warn('Não foi possível ler a navegação da URL.', error);
}

/* ---------------------------------------------------------------
   4. INICIALIZAÇÃO
   --------------------------------------------------------------- */
render();
