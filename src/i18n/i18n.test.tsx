// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider, dateWriter, isDateFormat, isLocale, locales, useFormat, useMessages } from '.';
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
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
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

const moment = new Date('2026-12-18T23:30:00Z');

describe('dateWriter', () => {
    it('writes ISO 8601 in the time zone', () => {
        expect(dateWriter('nl', 'UTC', 'iso').moment(moment)).toBe('2026-12-18 23:30');
        expect(dateWriter('nl', 'Europe/Amsterdam', 'iso').moment(moment)).toBe('2026-12-19 00:30');
        expect(dateWriter('en', 'Europe/Amsterdam', 'iso').date(moment)).toBe('2026-12-19');
    });

    it('writes the medium and short forms of the language in the time zone', () => {
        expect(dateWriter('en-GB', 'UTC', 'medium').date(moment)).toBe('18 Dec 2026');
        expect(dateWriter('en-GB', 'Asia/Tokyo', 'medium').date(moment)).toBe('19 Dec 2026');
        expect(dateWriter('en-GB', 'UTC', 'short').date(moment)).toBe('18/12/2026');
        expect(dateWriter('nl', 'Asia/Tokyo', 'short').date(moment)).toBe('19-12-2026');
    });

    it('writes the time of day with seconds on a 24-hour clock under ISO 8601', () => {
        const seconds = new Date('2026-12-18T23:30:07Z');
        expect(dateWriter('en', 'UTC', 'iso').time(seconds)).toBe('23:30:07');
        expect(dateWriter('en', 'Europe/Amsterdam', 'iso').time(seconds)).toBe('00:30:07');
    });

    it('writes the time of day with seconds in the language and the time zone', () => {
        const seconds = new Date('2026-12-18T12:58:02Z');
        expect(dateWriter('nl', 'Europe/Amsterdam', 'medium').time(seconds)).toBe('13:58:02');
        expect(dateWriter('en-GB', 'UTC', 'short').time(seconds)).toBe('12:58:02');
        expect(dateWriter('en-US', 'UTC', 'medium').time(seconds)).toMatch(/^12:58:02\sPM$/u);
    });

    it('knows the three date formats and nothing else', () => {
        expect(['medium', 'short', 'iso'].every(isDateFormat)).toBe(true);
        expect(isDateFormat('d MMM y')).toBe(false);
    });
});

function When({ iso }: { iso: string }) {
    return <p>{useFormat().moment(iso)}</p>;
}

function Time({ iso }: { iso: string }) {
    return <p>{useFormat().time(iso)}</p>;
}

describe('useFormat', () => {
    it('follows the time zone and the date format the provider names', () => {
        render(
            <I18nProvider locale="nl" timeZone="America/New_York" dateFormat="iso">
                <When iso="2026-12-18T23:30:00Z" />
            </I18nProvider>,
        );
        expect(screen.getByText('2026-12-18 18:30')).toBeVisible();
    });

    it('writes the time of day in the time zone the provider names', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Time iso="2026-12-18T12:58:02Z" />
            </I18nProvider>,
        );
        expect(screen.getByText('13:58:02')).toBeVisible();
    });

    it('writes in UTC with the medium form when no provider names them', () => {
        render(<When iso="2026-12-18T23:30:00Z" />);
        expect(screen.getByText(/18, 2026/)).toBeVisible();
    });
});
