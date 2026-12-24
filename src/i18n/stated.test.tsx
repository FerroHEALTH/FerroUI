// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { describe, expect, it } from 'vitest';

import { dateTextWriter, type DateFormat } from '.';

const zones = ['Pacific/Honolulu', 'Europe/Amsterdam', 'Pacific/Auckland'];

describe.each(zones)('dateTextWriter in %s', (zone) => {
    const write = (locale: string, format: DateFormat = 'medium') => dateTextWriter(locale, zone, format);

    it('writes a day alone as that day, and no time of day', () => {
        const { date, dayMonth, moment } = write('en');
        expect([date('2026-12-18'), moment('2026-12-18'), dayMonth('2026-12-18')]).toEqual([
            '18 Dec 2026',
            '18 Dec 2026',
            '18 Dec',
        ]);
        expect(write('nl').date('2026-12-18')).toBe('18 dec 2026');
        expect(write('en', 'short').date('2026-12-18')).toBe('18/12/2026');
        expect(write('en', 'iso').moment('2026-12-18')).toBe('2026-12-18');
        expect(write('en').recent('2026-12-18', '2026-12-18T09:00:00Z')).toBe('18 Dec 2026');
    });

    it('writes a month alone as a month and a year alone as a year', () => {
        expect(write('en').date('2027-03')).toBe('Mar 2027');
        expect(write('nl').date('2027-03')).toBe('mrt 2027');
        expect(write('en', 'short').date('2027-03')).toBe('03/2027');
        expect(write('nl', 'iso').date('2027-03')).toBe('2027-03');
        for (const format of ['medium', 'short', 'iso'] as const) {
            expect(write('en', format).moment('2027')).toBe('2027');
        }
    });

    it('writes a moment with no offset as it stands', () => {
        expect(write('en').moment('2026-12-18T23:30')).toBe('18 Dec 2026, 23:30');
        expect(write('en', 'iso').time('2026-12-18T23:30:07.25')).toBe('23:30:07');
        expect(write('en').recent('2026-12-18T23:30', '2026-12-18T23:40:00Z')).toBe('18 Dec 2026, 23:30');
    });

    it('gives a text back that names no date, or one that does not exist', () => {
        for (const text of [
            '18-12-2026',
            '2026-02-30',
            '2026-13',
            '2026-12-18T25:00',
            '2026-12-18T10:00+99:00',
            'unknown',
            '',
        ]) {
            const { date, dayMonth, moment, time, shortTime, recent } = write('en');
            expect([date, dayMonth, moment, time, shortTime].map((one) => one(text))).toEqual(
                Array.from({ length: 5 }, () => text),
            );
            expect(recent(text, '2026-12-18T09:00:00Z')).toBe(text);
        }
    });
});

describe('dateTextWriter', () => {
    it.each([
        ['Pacific/Honolulu', '18 Dec 2026, 13:30'],
        ['Europe/Amsterdam', '19 Dec 2026, 00:30'],
        ['Pacific/Auckland', '19 Dec 2026, 12:30'],
    ])('writes a moment that names its offset in %s', (zone, written) => {
        const { moment } = dateTextWriter('en', zone, 'medium');
        const same = ['2026-12-18T23:30:00Z', '2026-12-19T00:30+01:00', '2026-12-18T13:30:00,123456789-1000'];
        for (const text of [...same, '2026-12-19T00:30:00+01']) expect(moment(text)).toBe(written);
    });

    it('reads the compact form as the extended one', () => {
        const { date, moment } = dateTextWriter('en', 'Europe/Amsterdam', 'medium');
        expect([date('20261218'), date('202703'), moment('20261218T233000Z')]).toEqual([
            '18 Dec 2026',
            'Mar 2027',
            '19 Dec 2026, 00:30',
        ]);
        expect(dateTextWriter('en', 'UTC', 'iso').date('202703')).toBe('2027-03');
    });

    it('knows the leap day of its year', () => {
        const { date } = dateTextWriter('en', 'UTC', 'medium');
        expect([date('2028-02-29'), date('2027-02-29')]).toEqual(['29 Feb 2028', '2027-02-29']);
    });
});
