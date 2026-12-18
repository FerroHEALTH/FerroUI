// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { en, type Messages } from './en';
import { nl } from './nl';

/** A language the package ships its own words in. */
export type Locale = 'en' | 'nl';

const catalogs: Record<Locale, Messages> = { en, nl };

/** Every language the package ships its own words in, each named in itself. */
export const locales = (Object.keys(catalogs) as Locale[]).map((code) => ({
    code,
    name: catalogs[code].language.name,
}));

/** Tells whether a value names a language the package ships its own words in. */
export function isLocale(value: string): value is Locale {
    return Object.hasOwn(catalogs, value);
}

/** The catalog for a BCP 47 tag: its language's catalog, or English when the package has none. */
export function catalogFor(tag: string): Messages {
    const language = tag.split('-')[0]?.toLowerCase() ?? 'en';
    return isLocale(language) ? catalogs[language] : en;
}

const LocaleContext = createContext<string>('en');

/**
 * Gives every component below it the page's language, a BCP 47 tag the server chose. Numbers and
 * dates follow the tag; the package's own words follow its language, or English.
 */
export function I18nProvider({ locale, children }: Readonly<{ locale: string; children: ReactNode }>) {
    return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** The page's language, as a BCP 47 tag. */
export function useLocale(): string {
    return useContext(LocaleContext);
}

/** The package's words in the page's language. */
export function useMessages(): Messages {
    return catalogFor(useLocale());
}

/** Formatters for numbers, dates and moments in the page's language. */
export function useFormat() {
    const locale = useLocale();
    return useMemo(() => {
        const number = new Intl.NumberFormat(locale);
        const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
        const moment = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
        return {
            number: (value: number) => number.format(value),
            date: (iso: string) => date.format(new Date(iso)),
            moment: (iso: string) => moment.format(new Date(iso)),
        };
    }, [locale]);
}

export type { Messages };
