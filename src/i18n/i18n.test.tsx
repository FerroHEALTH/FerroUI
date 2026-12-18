// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider, isLocale, locales, useMessages } from '.';
import { en } from './en';
import { nl } from './nl';

function Rows({ n }: { n: number }) {
    return <p>{useMessages().dataTable.rows(n)}</p>;
}

describe('the catalogs', () => {
    it('ships English and Dutch, each named in itself', () => {
        expect(locales).toEqual([
            { code: 'en', name: 'English' },
            { code: 'nl', name: 'Nederlands' },
        ]);
        expect(isLocale('nl')).toBe(true);
        expect(isLocale('de')).toBe(false);
        expect(isLocale('constructor')).toBe(false);
    });

    it('picks the plural form by the language', () => {
        expect(en.dataTable.rows(1)).toBe('1 row');
        expect(en.dataTable.rows(2)).toBe('2 rows');
        expect(nl.dataTable.rows(1)).toBe('1 rij');
        expect(nl.dataTable.rows(1200)).toBe('1.200 rijen');
    });

    it('groups the numbers of a range in the language', () => {
        expect(en.dataTable.range(1, 25, 1312)).toBe('1 to 25 of 1,312');
        expect(nl.dataTable.range(1, 25, 1312)).toBe('1 tot 25 van 1.312');
    });

    it('gives a component the words of the language the server chose', () => {
        render(
            <I18nProvider locale="nl">
                <Rows n={3} />
            </I18nProvider>,
        );
        expect(screen.getByText('3 rijen')).toBeVisible();
    });

    it('falls back to English with no provider', () => {
        render(<Rows n={3} />);
        expect(screen.getByText('3 rows')).toBeVisible();
    });
});
