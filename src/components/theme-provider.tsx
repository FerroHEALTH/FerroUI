// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/** The themes a person picks from: the system setting, light or dark. */
export const themes = ['system', 'light', 'dark'] as const;

/** A theme a person picks. */
export type Theme = (typeof themes)[number];

/** The `localStorage` key that holds the chosen theme, and nothing else. */
export const themeStorageKey = 'ferrohealth-theme';

/**
 * The script a console's root view runs before the first paint, with the response's CSP nonce, so
 * the page never flashes the wrong theme.
 */
export const themeScript = `(()=>{try{const t=localStorage.getItem('${themeStorageKey}');const d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch{}})()`;

/** Tells a stored value apart from anything else. */
export function isTheme(value: string | null): value is Theme {
    return themes.some((theme) => theme === value);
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

/** Keeps the chosen theme in `localStorage` and the `dark` class on `<html>`, as shadcn's Vite dark mode does. */
export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setTheme] = useState<Theme>(stored);

    useEffect(() => {
        apply(theme);
        if (theme !== 'system') return;
        const media = matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => apply('system');
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, [theme]);

    const choose = (next: Theme) => {
        localStorage.setItem(themeStorageKey, next);
        setTheme(next);
    };

    return <ThemeContext value={{ theme, setTheme: choose }}>{children}</ThemeContext>;
}

/** The chosen theme and the way to change it. */
export function useTheme() {
    return useContext(ThemeContext);
}
