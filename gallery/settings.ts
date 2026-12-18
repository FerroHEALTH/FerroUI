// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Density } from '@/components/theme-provider';
import { isLocale, type Locale } from '@/i18n';

import { brands, defaultBrand, type Brand } from './brands';

/** What a gallery address chooses: the page, the brand, light or dark, the language, the density, and whether the shell draws for a visitor. */
export type Settings = {
    page: string;
    brand: Brand;
    dark: boolean;
    locale: Locale;
    density: Density;
    visitor: boolean;
};

/** Reads the settings from the query string, falling back to the first of each. */
export function readSettings(search: string): Settings {
    const query = new URLSearchParams(search);
    const brand = brands.find((name) => name === query.get('brand')) ?? defaultBrand;
    const lang = query.get('lang') ?? 'en';
    return {
        page: query.get('page') ?? '',
        brand,
        dark: query.get('theme') === 'dark',
        locale: isLocale(lang) ? lang : 'en',
        density: query.get('density') === 'compact' ? 'compact' : 'comfortable',
        visitor: query.get('viewer') === 'visitor',
    };
}

/** The address of the same view with some settings changed. */
export function hrefFor(settings: Settings, change: Partial<Settings>): string {
    const next = { ...settings, ...change };
    const query = new URLSearchParams({ brand: next.brand, theme: next.dark ? 'dark' : 'light', lang: next.locale });
    if (next.page) query.set('page', next.page);
    if (next.density === 'compact') query.set('density', 'compact');
    if (next.visitor) query.set('viewer', 'visitor');
    return `?${query.toString()}`;
}
