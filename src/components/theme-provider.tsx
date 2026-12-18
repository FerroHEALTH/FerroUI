// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/** The themes a person picks from, in the order the menus list them. */
export const themes = ['light', 'dark', 'system'] as const;

/** A theme a person picks. */
export type Theme = (typeof themes)[number];

/** How dense lists, tables and items are drawn; comfortable is the default. */
export type Density = 'comfortable' | 'compact';

/** The `localStorage` key that holds the chosen theme, and nothing else. */
export const themeStorageKey = 'ferrohealth-theme';

/**
 * The script a console's root view runs before the first paint, with the response's CSP nonce, so
 * the page never flashes the wrong theme.
 */
export const themeScript = `(()=>{try{const t=localStorage.getItem('${themeStorageKey}');const d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch{}})()`;

/** Tells a stored value apart from anything else. */
export function isTheme(value: string | null): value is Theme {
    return (themes as readonly (string | null)[]).includes(value);
}

function stored(): Theme {
    const value = typeof localStorage === 'undefined' ? null : localStorage.getItem(themeStorageKey);
    return isTheme(value) ? value : 'system';
}

function apply(theme: Theme) {
    const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
}

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
    theme: 'system',
    setTheme: () => undefined,
});

/**
 * Keeps the chosen theme in `localStorage` and the `dark` class on `<html>`, as shadcn's Vite dark
 * mode does. `onChange` lets a console save the choice to the person's preferences as well.
 * `density`, the person's saved choice from the server, sets `data-density` on `<html>`, which the
 * stylesheet reads.
 */
export function ThemeProvider({
    children,
    onChange,
    density = 'comfortable',
}: Readonly<{ children: ReactNode; onChange?: (theme: Theme) => void; density?: Density }>) {
    const [theme, setTheme] = useState<Theme>(stored);
    useEffect(() => {
        document.documentElement.dataset.density = density;
    }, [density]);

    useEffect(() => {
        apply(theme);
        if (theme !== 'system') return;
        const media = matchMedia('(prefers-color-scheme: dark)');
        const onSystemChange = () => apply('system');
        media.addEventListener('change', onSystemChange);
        return () => media.removeEventListener('change', onSystemChange);
    }, [theme]);

    const choose = useCallback(
        (next: Theme) => {
            localStorage.setItem(themeStorageKey, next);
            setTheme(next);
            onChange?.(next);
        },
        [onChange],
    );
    const value = useMemo(() => ({ theme, setTheme: choose }), [theme, choose]);

    return <ThemeContext value={value}>{children}</ThemeContext>;
}

/** The chosen theme and the way to change it. */
export function useTheme() {
    return useContext(ThemeContext);
}
