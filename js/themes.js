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
            if (typeof toast === 'function') {
                toast(
                    'Tema aplicado, mas a preferência não pôde ser salva',
                    'error',
                );
            }
        }
    }

    document.querySelectorAll('[data-theme-option]').forEach((button) => {
        const active = button.dataset.themeOption === preference;
        button.classList.toggle('on', active);
        button.setAttribute('aria-checked', String(active));
    });

    const triggerIcon = document.querySelector('.theme-trigger-icon');
    if (triggerIcon) {
        triggerIcon.setAttribute('data-theme-mode', preference);
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute(
            'content',
            effective === 'dark' ? '#0b1120' : '#eef2f7',
        );
    }

    const trigger = document.querySelector('.theme-trigger');
    if (trigger) trigger.dataset.themeMode = preference;
}

let initialTheme = 'auto';
try {
    initialTheme = localStorage.getItem(THEME_KEY) || 'auto';
} catch (error) {
    console.warn('Não foi possível ler a preferência de tema.', error);
}
const iconSvg = {
    light:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>',
    dark:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.1A9 9 0 0 1 8.9 4a9 9 0 1 0 11.1 11.1Z"></path></svg>',
    auto:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 20h8M12 17v3"></path></svg>',
};

function syncThemeControl() {
    const mode = document.documentElement.dataset.themeMode || 'auto';
    document.querySelectorAll('.theme-control').forEach((control) => {
        control.querySelectorAll('[data-theme-option]').forEach((button) => {
            const active = button.dataset.themeOption === mode;
            button.classList.toggle('on', active);
            button.setAttribute('aria-checked', String(active));
        });
        const trigger = control.querySelector('.theme-trigger');
        const icon = control.querySelector('.theme-trigger-icon');
        if (icon) icon.innerHTML = iconSvg[mode] || iconSvg.auto;
        if (trigger) {
            trigger.dataset.themeMode = mode;
            trigger.setAttribute(
                'aria-label',
                mode === 'light'
                    ? 'Alterar tema — claro'
                    : mode === 'dark'
                      ? 'Alterar tema — escuro'
                      : 'Alterar tema — automático',
            );
        }
    });
}

function closeThemeMenu(restoreFocus = false) {
    let triggerToFocus = null;
    document.querySelectorAll('.theme-control.open').forEach((control) => {
        triggerToFocus = control.querySelector('.theme-trigger') || triggerToFocus;
        control.classList.remove('open');
        triggerToFocus?.setAttribute('aria-expanded', 'false');
    });
    if (restoreFocus) triggerToFocus?.focus();
}

applyTheme(initialTheme);

if (!window.__CX2_THEME_EVENTS__) {
    window.__CX2_THEME_EVENTS__ = true;

    document.addEventListener('click', (event) => {
        const trigger = event.target.closest('.theme-trigger');
        if (trigger) {
            const control = trigger.closest('.theme-control');
            const open = !control.classList.contains('open');

            document.querySelectorAll('.theme-control.open').forEach((item) => {
                if (item !== control) {
                    item.classList.remove('open');
                    item.querySelector('.theme-trigger')?.setAttribute('aria-expanded', 'false');
                }
            });

            control.classList.toggle('open', open);
            trigger.setAttribute('aria-expanded', String(open));
            if (open) {
                const active = control.querySelector('[aria-checked="true"]');
                (active || control.querySelector('[data-theme-option]'))?.focus();
            }
            return;
        }

        const option = event.target.closest('[data-theme-option]');
        if (option) {
            applyTheme(option.dataset.themeOption, true);
            syncThemeControl();
            closeThemeMenu(true);
            return;
        }

        if (!event.target.closest('.theme-control')) closeThemeMenu();
    });

    document.addEventListener('keydown', (event) => {
        const openControl = document.querySelector('.theme-control.open');
        if (event.key === 'Escape' && openControl) {
            closeThemeMenu(true);
            return;
        }

        if (openControl && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            const buttons = Array.from(openControl.querySelectorAll('[data-theme-option]'));
            const current = buttons.indexOf(document.activeElement);
            const offset = event.key === 'ArrowDown' ? 1 : -1;
            const next = (current + offset + buttons.length) % buttons.length;
            buttons[next]?.focus();
        }
    });
}

syncThemeControl();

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
