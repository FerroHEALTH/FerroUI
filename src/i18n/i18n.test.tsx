// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
    I18nProvider,
    numberWriter,
    bytesWriter,
    dateWriter,
    dayRangeWriter,
    durationWriter,
    isDateFormat,
    isLocale,
    locales,
    recentWriter,
    useFormat,
    useMessages,
    utcDay,
} from '.';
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

    it('writes every English tag day, month, year on a 24-hour clock', () => {
        expect(dateWriter('en', 'UTC', 'medium').date(moment)).toBe('18 Dec 2026');
        expect(dateWriter('en-US', 'UTC', 'medium').date(moment)).toBe('18 Dec 2026');
        expect(dateWriter('en', 'UTC', 'medium').moment(moment)).toBe('18 Dec 2026, 23:30');
        expect(dateWriter('en', 'UTC', 'short').date(moment)).toBe('18/12/2026');
        expect(dateWriter('nl', 'UTC', 'medium').date(moment)).toBe('18 dec 2026');
    });

    it('writes a day of the month day first in English and Dutch, in the time zone', () => {
        expect(dateWriter('en', 'UTC', 'medium').dayMonth(moment)).toBe('18 Dec');
        expect(dateWriter('en-US', 'UTC', 'medium').dayMonth(moment)).toBe('18 Dec');
        expect(dateWriter('nl', 'UTC', 'medium').dayMonth(moment)).toBe('18 dec');
        expect(dateWriter('nl', 'Europe/Amsterdam', 'medium').dayMonth(moment)).toBe('19 dec');
    });

    it('writes a day of the month in the short form and as the month and day of the ISO date', () => {
        expect(dateWriter('en', 'UTC', 'short').dayMonth(moment)).toBe('18/12');
        expect(dateWriter('nl', 'UTC', 'short').dayMonth(moment)).toBe('18-12');
        expect(dateWriter('en', 'UTC', 'iso').dayMonth(moment)).toBe('12-18');
        expect(dateWriter('nl', 'Asia/Tokyo', 'iso').dayMonth(moment)).toBe('12-19');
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
        expect(dateWriter('en-US', 'UTC', 'medium').time(seconds)).toBe('12:58:02');
    });

    it('writes the time of day to the minute on a 24-hour clock under ISO 8601', () => {
        const seconds = new Date('2026-12-18T23:30:07Z');
        expect(dateWriter('en', 'UTC', 'iso').shortTime(seconds)).toBe('23:30');
        expect(dateWriter('en', 'Europe/Amsterdam', 'iso').shortTime(seconds)).toBe('00:30');
    });

    it('writes the time of day to the minute in the language and the time zone', () => {
        const seconds = new Date('2026-12-18T08:41:59Z');
        expect(dateWriter('nl', 'Europe/Amsterdam', 'medium').shortTime(seconds)).toBe('09:41');
        expect(dateWriter('en-GB', 'UTC', 'short').shortTime(seconds)).toBe('08:41');
        expect(dateWriter('en-US', 'UTC', 'medium').shortTime(seconds)).toBe('08:41');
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

function ShortTime({ iso }: { iso: string }) {
    return <p>{useFormat().shortTime(iso)}</p>;
}

function DayMonth({ iso }: { iso: string }) {
    return <p>{useFormat().dayMonth(iso)}</p>;
}

function Recent({ iso }: { iso: string }) {
    return <p>{useFormat().recent(iso, '2026-12-20T09:00:00Z')}</p>;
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

    it('writes the time of day to the minute in the time zone the provider names', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <ShortTime iso="2026-12-18T08:41:59Z" />
            </I18nProvider>,
        );
        expect(screen.getByText('09:41')).toBeVisible();
    });

    it('writes a day of the month for a chart axis in the language the provider names', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <DayMonth iso="2026-12-18T12:00:00Z" />
            </I18nProvider>,
        );
        expect(screen.getByText('18 dec')).toBeVisible();
    });

    it('writes in UTC with the medium form when no provider names them', () => {
        render(<When iso="2026-12-18T23:30:00Z" />);
        expect(screen.getByText('18 Dec 2026, 23:30')).toBeVisible();
    });
});

describe('durationWriter', () => {
    it('writes seconds below a minute', () => {
        expect(durationWriter('en')(0)).toBe('0 sec');
        expect(durationWriter('en')(59.9)).toBe('59 sec');
    });

    it('writes whole minutes from a minute up', () => {
        expect(durationWriter('en')(60)).toBe('1 min');
        expect(durationWriter('en')(270)).toBe('4 min');
    });

    it('writes whole hours from an hour up and whole days from a day up', () => {
        expect(durationWriter('en')(3_600)).toBe('1 hr');
        expect(durationWriter('en')(86_399)).toBe('23 hr');
        expect(durationWriter('en')(86_400)).toBe('1 day');
    });

    it('writes the units in Dutch', () => {
        expect(durationWriter('nl')(2)).toBe('2 sec');
        expect(durationWriter('nl')(7_200)).toBe('2 uur');
        expect(durationWriter('nl')(259_200)).toBe('3 dagen');
    });

    it('refuses a negative or non-finite duration', () => {
        expect(() => durationWriter('en')(-1)).toThrow(RangeError);
        expect(() => durationWriter('en')(Number.NaN)).toThrow(RangeError);
        expect(() => durationWriter('en')(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    });
});

describe('bytesWriter', () => {
    it('writes bytes below a kilobyte with their plural', () => {
        expect(bytesWriter('en')(0)).toBe('0 bytes');
        expect(bytesWriter('en')(1)).toBe('1 byte');
        expect(bytesWriter('en')(19)).toBe('19 bytes');
        expect(bytesWriter('en')(999)).toBe('999 bytes');
    });

    it('writes bytes below a kilobyte in Dutch', () => {
        expect(bytesWriter('nl')(1)).toBe('1 byte');
        expect(bytesWriter('nl')(999)).toBe('999 byte');
    });

    it('writes the largest decimal unit reached, one decimal under ten, rounded down', () => {
        expect(bytesWriter('en')(48_000)).toBe('48 kB');
        expect(bytesWriter('en')(612_400_000)).toBe('612 MB');
        expect(bytesWriter('en')(3_190_000_000)).toBe('3.1 GB');
        expect(bytesWriter('en')(1_000_000_000_000)).toBe('1 TB');
    });

    it('writes a decimal comma in Dutch', () => {
        expect(bytesWriter('nl')(3_190_000_000)).toBe('3,1 GB');
    });

    it('refuses a negative or non-finite size', () => {
        expect(() => bytesWriter('en')(-1)).toThrow(RangeError);
        expect(() => bytesWriter('en')(Number.NaN)).toThrow(RangeError);
        expect(() => bytesWriter('en')(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    });
});

function Lag({ seconds }: { seconds: number }) {
    return <p>{useFormat().duration(seconds)}</p>;
}

describe('useFormat duration', () => {
    it('writes a lag in the language the provider names', () => {
        render(
            <I18nProvider locale="nl" timeZone="UTC" dateFormat="medium">
                <Lag seconds={7_200} />
            </I18nProvider>,
        );
        expect(screen.getByText('2 uur')).toBeVisible();
    });
});

describe('numberWriter', () => {
    it.each([
        [0.0004, '0.0004', '0,0004'],
        [0.0000001, '0.0000001', '0,0000001'],
        [1234567.89, '1,234,567.89', '1.234.567,89'],
        [1.23456, '1.23456', '1,23456'],
        [-0.05, '-0.05', '-0,05'],
        [5, '5', '5'],
        [0, '0', '0'],
        [1e21, '1,000,000,000,000,000,000,000', '1.000.000.000.000.000.000.000'],
        [1.5e-10, '0.00000000015', '0,00000000015'],
    ])('writes %d with every digit it has', (value, english, dutch) => {
        expect(numberWriter('en')(value)).toBe(english);
        expect(numberWriter('nl')(value)).toBe(dutch);
    });

    it('never writes a number that is not zero as zero', () => {
        expect(numberWriter('en')(Number.MIN_VALUE)).toBe('5E-324');
    });

    it('keeps the digits of each number, whichever came before it', () => {
        const write = numberWriter('en');
        expect([0.25, 0.0004, 7, 0.25].map(write)).toEqual(['0.25', '0.0004', '7', '0.25']);
    });
});

describe('dayRangeWriter', () => {
    it('writes a range of days in the language own range form', () => {
        expect(dayRangeWriter('en', 'medium')('2026-12-01', '2026-12-18')).toMatch(/^1\s–\s18 Dec 2026$/);
        expect(dayRangeWriter('nl', 'medium')('2026-12-01', '2026-12-18')).toBe('1–18 dec 2026');
    });

    it('writes one day once', () => {
        expect(dayRangeWriter('en', 'medium')('2026-12-18', '2026-12-18')).toBe('18 Dec 2026');
    });

    it('writes both ISO days under the iso format', () => {
        expect(dayRangeWriter('en', 'iso')('2026-12-01', '2026-12-18')).toBe('2026-12-01 to 2026-12-18');
        expect(dayRangeWriter('nl', 'iso')('2026-12-01', '2026-12-18')).toBe('2026-12-01 t/m 2026-12-18');
        expect(dayRangeWriter('en', 'iso')('2026-12-18', '2026-12-18')).toBe('2026-12-18');
    });

    it('refuses an end that is not an ISO day', () => {
        expect(() => dayRangeWriter('en', 'medium')('18 Dec', '2026-12-18')).toThrow(RangeError);
        expect(() => dayRangeWriter('en', 'iso')('2026-12-01', '2026-12-1')).toThrow(RangeError);
    });

    it('reads an ISO day as midnight UTC', () => {
        expect(utcDay('2026-12-01').toISOString()).toBe('2026-12-01T00:00:00.000Z');
    });
});

describe('recentWriter', () => {
    const now = new Date('2026-12-20T09:00:00Z');

    it('writes a moment of today as Today and its time', () => {
        expect(recentWriter('en-GB', 'Europe/Amsterdam', 'medium')(new Date('2026-12-20T09:42:00Z'), now)).toBe(
            'Today 10:42',
        );
        expect(recentWriter('en', 'Europe/Amsterdam', 'medium')(new Date('2026-12-20T09:42:00Z'), now)).toBe(
            'Today 10:42',
        );
        expect(recentWriter('nl', 'Europe/Amsterdam', 'medium')(new Date('2026-12-20T09:42:00Z'), now)).toBe(
            'Vandaag 10:42',
        );
    });

    it('writes a moment of yesterday as Yesterday and its time', () => {
        expect(recentWriter('en-GB', 'Europe/Amsterdam', 'medium')(new Date('2026-12-19T15:05:00Z'), now)).toBe(
            'Yesterday 16:05',
        );
        expect(recentWriter('nl', 'Europe/Amsterdam', 'medium')(new Date('2026-12-19T15:05:00Z'), now)).toBe(
            'Gisteren 16:05',
        );
    });

    it('writes an older moment with its date and time', () => {
        expect(recentWriter('en', 'Europe/Amsterdam', 'iso')(new Date('2026-12-18T15:05:00Z'), now)).toBe(
            '2026-12-18 16:05',
        );
        expect(recentWriter('en-GB', 'Europe/Amsterdam', 'medium')(new Date('2026-12-18T15:05:00Z'), now)).toBe(
            '18 Dec 2026, 16:05',
        );
    });

    it('takes the day boundary from the time zone, not UTC', () => {
        const late = new Date('2026-12-19T23:30:00Z');
        expect(recentWriter('en', 'Europe/Amsterdam', 'iso')(late, now)).toBe('Today 00:30');
        expect(recentWriter('en', 'UTC', 'iso')(late, now)).toBe('Yesterday 23:30');
    });

    it('counts yesterday by the calendar across a month, a year and a short day', () => {
        const newYear = new Date('2027-01-01T09:00:00Z');
        expect(recentWriter('en', 'Europe/Amsterdam', 'iso')(new Date('2026-12-31T12:00:00Z'), newYear)).toBe(
            'Yesterday 13:00',
        );
        // The night after the clocks go forward in Amsterdam, 24 hours back is two days back.
        const afterSpring = new Date('2027-03-28T22:30:00Z');
        expect(recentWriter('en', 'Europe/Amsterdam', 'iso')(new Date('2027-03-28T10:00:00Z'), afterSpring)).toBe(
            'Yesterday 12:00',
        );
    });

    it('writes the time in the language own form', () => {
        expect(recentWriter('en-US', 'UTC', 'medium')(new Date('2026-12-20T08:41:00Z'), now)).toBe('Today 08:41');
    });

    it('refuses a value that is not a date', () => {
        expect(() => recentWriter('en', 'UTC', 'iso')(new Date('yesterday'), now)).toThrow(RangeError);
    });

    it('is the recent writer of useFormat, against the now the page gives', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Recent iso="2026-12-19T15:05:00Z" />
            </I18nProvider>,
        );
        expect(screen.getByText('Gisteren 16:05')).toBeVisible();
    });
});
