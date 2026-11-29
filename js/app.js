function render() {
    document.querySelectorAll('nav button[data-v]').forEach((button) => {
        button.classList.toggle('on', button.dataset.v === view);
    });

    $('#m').innerHTML = V[view]();
    if (typeof syncThemeControl === 'function') syncThemeControl();

    document.querySelectorAll('[data-action]').forEach((button) => {
        button.addEventListener('click', () => {
            const id = button.dataset.id;
            if (!validId(id)) return;

            const action = button.dataset.action;
            if (action === 'edit-sale') editSale(id);
            if (action === 'sell') registerSale(id);
            if (action === 'expenses') listExpenses(id);
            if (action === 'edit') editPhone(id);
            if (action === 'delete') deletePhone(id);
        });
    });

    document.querySelectorAll('[data-app-action]').forEach((button) => {
        button.addEventListener('click', () => {
            const action = button.dataset.appAction;
            if (action === 'buy') registerPurchase();
            if (action === 'sell') registerSale();
            if (action === 'backup') exportBackup();
            if (action === 'restore') $('#backup-file')?.click();
        });
    });

    document.querySelectorAll('[data-filter]').forEach((button) => {
        button.addEventListener('click', () => {
            currentFilter = button.dataset.filter;
            render();
        });
    });

    $('#backup-file')?.addEventListener('change', (event) => {
        restoreBackup(event.target.files[0]);
        event.target.value = '';
    });

    if (view === 'dash') {
        showChartTooltip(chartData.length - 1);
        bindChartInteractions();
    }
}

document.querySelectorAll('nav button[data-v]').forEach((button) => {
    button.addEventListener('click', () => {
        view = button.dataset.v;
        location.hash = view;
        render();
        scrollTo(0, 0);
    });
});

try {
    const hash = location.hash.slice(1);

    if (V[hash]) {
        view = hash;
    }
} catch (error) {
    console.warn('Não foi possível ler a navegação da URL.', error);
}

render();
