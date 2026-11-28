/* ================================================================
   SISTEMA DE TEMAS
   Gerencia claro, escuro e automático sem alterar os dados do sistema.
   ================================================================ */

const THEME_KEY = 'cx2-theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

/** Aplica um tema e, opcionalmente, salva a preferência do usuário. */
function applyTheme(mode, savePreference = false) {
    const preference = ['light', 'dark', 'auto'].includes(mode) ? mode : 'auto';
    const effective =
        preference === 'auto'
            ? systemTheme.matches
                ? 'dark'
                : 'light'
            : preference;

    document.documentElement.dataset.theme = effective;
    document.documentElement.dataset.themeMode = preference;

    if (savePreference) {
        try {
            localStorage.setItem(THEME_KEY, preference);
        } catch (error) {
            console.warn(
                'Não foi possível salvar a preferência de tema.',
                error,
            );
            if (typeof toast === 'function')
                toast(
                    'Tema aplicado, mas a preferência não pôde ser salva',
                    'error',
                );
        }
    }

    document.querySelectorAll('[data-theme-option]').forEach((button) => {
        const active = button.dataset.themeOption === preference;
        button.classList.toggle('on', active);
        button.setAttribute('aria-pressed', String(active));
    });

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute(
            'content',
            effective === 'dark' ? '#0b1120' : '#eef2f7',
        );
    }
}

let initialTheme = 'auto';
try {
    initialTheme = localStorage.getItem(THEME_KEY) || 'auto';
} catch (error) {
    console.warn('Não foi possível ler a preferência de tema.', error);
}
applyTheme(initialTheme);

document.querySelectorAll('[data-theme-option]').forEach((button) => {
    button.addEventListener('click', () =>
        applyTheme(button.dataset.themeOption, true),
    );
});

const updateAutoTheme = () => {
    if (document.documentElement.dataset.themeMode === 'auto') {
        applyTheme('auto');
    }
};

if (systemTheme.addEventListener) {
    systemTheme.addEventListener('change', updateAutoTheme);
} else if (systemTheme.addListener) {
    systemTheme.addListener(updateAutoTheme);
}
