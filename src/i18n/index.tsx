// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { en, type Messages } from './en';
import { nl } from './nl';

/** A language the package ships its words in, as the server shares it in the `locale` prop. */
export type Locale = 'en' | 'nl';

const catalogs: Record<Locale, Messages> = { en, nl };

/** Every language the package ships, each named in itself. */
export const locales = (Object.keys(catalogs) as Locale[]).map((code) => ({
    code,
    name: catalogs[code].language.name,
}));

/** Tells whether a value names a language the package ships. */
export function isLocale(value: string): value is Locale {
    return Object.hasOwn(catalogs, value);
}

const LocaleContext = createContext<Locale>('en');

/** Gives every component below it the page's language, which the server chose. */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
    return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** The page's language. */
export function useLocale(): Locale {
    return useContext(LocaleContext);
}

/** The package's words in the page's language. */
export function useMessages(): Messages {
    return catalogs[useLocale()];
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
