// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { en, type Messages } from './en';
import { nl } from './nl';
import { readStated } from './stated';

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

/** How a date is written: the locale's medium or short form, or ISO 8601. */
export type DateFormat = 'medium' | 'short' | 'iso';

/** Every date format a person can choose, in the order the preferences offer them. */
export const dateFormats: readonly DateFormat[] = ['medium', 'short', 'iso'];

/** Tells whether a value names a date format. */
export function isDateFormat(value: string): value is DateFormat {
    return (dateFormats as readonly string[]).includes(value);
}

type Regional = { locale: string; timeZone: string; dateFormat: DateFormat };

const RegionalContext = createContext<Regional>({ locale: 'en', timeZone: 'UTC', dateFormat: 'medium' });

/**
 * Gives every component below it the page's language, a BCP 47 tag, and the person's time zone (an
 * IANA name) and date format, all three chosen on the server so a server render and a browser
 * render agree. Numbers and dates follow them; the package's own words follow the language, or
 * English.
 */
export function I18nProvider({
    locale,
    timeZone,
    dateFormat,
    children,
}: Readonly<{ locale: string; timeZone: string; dateFormat: DateFormat; children: ReactNode }>) {
    const value = useMemo(() => ({ locale, timeZone, dateFormat }), [locale, timeZone, dateFormat]);
    return <RegionalContext value={value}>{children}</RegionalContext>;
}

/** The page's language, as a BCP 47 tag. */
export function useLocale(): string {
    return useContext(RegionalContext).locale;
}

/** The package's words in the page's language. */
export function useMessages(): Messages {
    return catalogFor(useLocale());
}

type Written = 'date' | 'dayMonth' | 'moment' | 'time' | 'shortTime';

function isoWriter(timeZone: string, written: Written) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone,
        numberingSystem: 'latn',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    return (value: Date) => {
        const all = parts.formatToParts(value);
        const part = (type: Intl.DateTimeFormatPartTypes) => all.find((entry) => entry.type === type)?.value ?? '';
        const day = `${part('year')}-${part('month')}-${part('day')}`;
        if (written === 'date') return day;
        if (written === 'dayMonth') return `${part('month')}-${part('day')}`;
        if (written === 'moment') return `${day} ${part('hour')}:${part('minute')}`;
        if (written === 'shortTime') return `${part('hour')}:${part('minute')}`;
        return `${part('hour')}:${part('minute')}:${part('second')}`;
    };
}

/**
 * The locale a date is written in: British English for every English tag, so English dates read
 * day, month, year on a 24-hour clock ("30 Dec 2026, 10:42") as the family's consoles show them, and
 * the tag itself for every other language. No specification governs this: our own design.
 */
function dateLocale(tag: string): string {
    return tag.split('-')[0]?.toLowerCase() === 'en' ? 'en-GB' : tag;
}

/**
 * Writes dates, days of the month without their year (for a chart's axis), moments and times of
 * day, with or without seconds, in a language, a time zone and a date format. English is written
 * day, month, year on a 24-hour clock, whatever its region. A day of the month reads "18 Dec" in
 * the medium format, "18/12" in the short one and "12-18", the month and day of the ISO date, in
 * the `iso` one. No specification governs the day of the month: our own design.
 */
export function dateWriter(locale: string, timeZone: string, dateFormat: DateFormat) {
    if (dateFormat === 'iso') {
        return {
            date: isoWriter(timeZone, 'date'),
            dayMonth: isoWriter(timeZone, 'dayMonth'),
            moment: isoWriter(timeZone, 'moment'),
            time: isoWriter(timeZone, 'time'),
            shortTime: isoWriter(timeZone, 'shortTime'),
        };
    }
    const written = dateLocale(locale);
    const date = new Intl.DateTimeFormat(written, { timeZone, dateStyle: dateFormat });
    const dayMonth = new Intl.DateTimeFormat(written, {
        timeZone,
        day: 'numeric',
        month: dateFormat === 'short' ? 'numeric' : 'short',
    });
    const moment = new Intl.DateTimeFormat(written, { timeZone, dateStyle: dateFormat, timeStyle: 'short' });
    const time = new Intl.DateTimeFormat(written, { timeZone, timeStyle: 'medium' });
    const shortTime = new Intl.DateTimeFormat(written, { timeZone, timeStyle: 'short' });
    return {
        date: (value: Date) => date.format(value),
        dayMonth: (value: Date) => dayMonth.format(value),
        moment: (value: Date) => moment.format(value),
        time: (value: Date) => time.format(value),
        shortTime: (value: Date) => shortTime.format(value),
    };
}

const isoDay = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The calendar day an ISO day (`YYYY-MM-DD`) names, as midnight UTC.
 *
 * @throws RangeError when the text is not an ISO day.
 */
export function utcDay(day: string): Date {
    const match = isoDay.exec(day);
    if (!match) throw new RangeError('a day is written YYYY-MM-DD');
    const [, year, month, date] = match.map(Number);
    return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1));
}

/**
 * Writes a range of calendar days given as ISO days in a language and a date format: the language's
 * own range form ("1 – 18 Dec 2026"), or both ISO days under the `iso` format. A day has no time
 * zone, so none applies.
 *
 * @throws RangeError when either end is not an ISO day.
 */
export function dayRangeWriter(locale: string, dateFormat: DateFormat) {
    if (dateFormat === 'iso') {
        const words = catalogFor(locale).dataTable.dayRange;
        return (from: string, to: string) => {
            utcDay(from);
            utcDay(to);
            return from === to ? from : words(from, to);
        };
    }
    const range = new Intl.DateTimeFormat(dateLocale(locale), { timeZone: 'UTC', dateStyle: dateFormat });
    return (from: string, to: string) => range.formatRange(utcDay(from), utcDay(to));
}

/**
 * Writes a moment against the page's now: "Today 10:42" or "Yesterday 16:05" when it falls on
 * that calendar day in the time zone, and the moment's date and time otherwise. The now comes
 * from the server, so a server render and a browser render agree.
 *
 * @throws RangeError when either value is not a valid date.
 */
export function recentWriter(locale: string, timeZone: string, dateFormat: DateFormat) {
    const writer = dateWriter(locale, timeZone, dateFormat);
    const day = isoWriter(timeZone, 'date');
    const words = catalogFor(locale).format;
    return (value: Date, now: Date) => {
        const on = day(value);
        const today = day(now);
        if (on === today) return words.today(writer.shortTime(value));
        const yesterday = new Date(utcDay(today).getTime() - 86_400_000).toISOString().slice(0, 10);
        if (on === yesterday) return words.yesterday(writer.shortTime(value));
        return writer.moment(value);
    };
}

// The most decimals `Intl.NumberFormat` writes (ECMA-402, SetNumberFormatDigitOptions).
const MOST_DECIMALS = 100;

// The decimals of the shortest text that reads back as `value`, which is the number a page handed in.
function decimalsOf(value: number): number {
    const [mantissa = '', exponent = '0'] = String(value).split('e');
    return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

/**
 * Writes what an ISO 8601 text states, and nothing it does not. A moment with its offset is written in
 * the time zone. A day alone is that day in every time zone, a month or a year alone is written as a
 * month or a year, and a moment with no offset stands as it was written, since nothing says where. A
 * text that names no time of day gets none. A text that is no ISO date, or names one that does not
 * exist, is given back as it stands. No specification governs how a page writes one: our own design.
 */
export function dateTextWriter(locale: string, timeZone: string, dateFormat: DateFormat) {
    const there = dateWriter(locale, timeZone, dateFormat);
    // What names no offset is read as UTC and written in UTC, so no zone moves it.
    const stated = dateWriter(locale, 'UTC', dateFormat);
    const month = new Intl.DateTimeFormat(dateLocale(locale), {
        timeZone: 'UTC',
        year: 'numeric',
        month: dateFormat === 'short' ? '2-digit' : 'short',
    });
    const recent = recentWriter(locale, timeZone, dateFormat);
    const writer = (written: Written) => (text: string) => {
        const read = readStated(text);
        if (!read) return text;
        const { precision, at, zoned } = read;
        if (precision === 'year') return text;
        if (precision === 'month') return dateFormat === 'iso' ? at.toISOString().slice(0, 7) : month.format(at);
        if (precision === 'moment') return (zoned ? there : stated)[written](at);
        return written === 'dayMonth' ? stated.dayMonth(at) : stated.date(at);
    };
    const moment = writer('moment');
    return {
        date: writer('date'),
        dayMonth: writer('dayMonth'),
        moment,
        time: writer('time'),
        shortTime: writer('shortTime'),
        recent: (text: string, now: string) => {
            const then = readStated(text);
            const present = readStated(now);
            return then?.zoned && present?.zoned ? recent(then.at, present.at) : moment(text);
        },
    };
}

/**
 * Writes a number exactly in a language: every digit it has, with no rounding, no exponent and the
 * language's own separators ("0.0000001", "1.234.567,89"). A number does not say which decimals its
 * source stated, so a page that knows "5.0" writes that text itself.
 */
export function numberWriter(locale: string) {
    const writers = new Map<number, Intl.NumberFormat>();
    // A number too small for the decimals `Intl` writes keeps its digits in the scientific form, never "0".
    const tiny = new Intl.NumberFormat(locale, { notation: 'scientific', maximumFractionDigits: 20 });
    return (value: number) => {
        const decimals = decimalsOf(value);
        if (decimals > MOST_DECIMALS) return tiny.format(value);
        let writer = writers.get(decimals);
        if (!writer) {
            writer = new Intl.NumberFormat(locale, { maximumFractionDigits: decimals });
            writers.set(decimals, writer);
        }
        return writer.format(value);
    };
}

const largerUnits = [
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
] as const;

/**
 * Writes a duration given in seconds as one unit, the largest that is at least one, rounded down,
 * in a language's short unit form ("4 min", "2 sec").
 *
 * @throws RangeError when the duration is negative or not finite.
 */
export function durationWriter(locale: string) {
    const short = (unit: string) => new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' });
    const larger = largerUnits.map(([unit, size]) => [short(unit), size] as const);
    const second = short('second');
    return (seconds: number) => {
        if (!Number.isFinite(seconds) || seconds < 0) {
            throw new RangeError('a duration is a finite number of seconds, zero or more');
        }
        const unit = larger.find(([, size]) => seconds >= size);
        return unit ? unit[0].format(Math.floor(seconds / unit[1])) : second.format(Math.floor(seconds));
    };
}

const byteUnits = [
    ['terabyte', 1e12],
    ['gigabyte', 1e9],
    ['megabyte', 1e6],
    ['kilobyte', 1e3],
] as const;

/**
 * Writes a size given in bytes in the largest decimal unit it reaches, with at most one decimal
 * under 10 and none above, in a language's short unit form ("612 MB", "3.1 GB", "48 kB"). A size
 * under a kilobyte is written in the long form, whose plural CLDR gives ("1 byte", "19 bytes"),
 * since the short form is "byte" for every count in English.
 *
 * @throws RangeError when the size is negative or not finite.
 */
export function bytesWriter(locale: string) {
    const short = (unit: string, digits: number) =>
        new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: digits });
    const larger = byteUnits.map(([unit, size]) => [short(unit, 1), short(unit, 0), size] as const);
    const byte = new Intl.NumberFormat(locale, { style: 'unit', unit: 'byte', unitDisplay: 'long' });
    return (bytes: number) => {
        if (!Number.isFinite(bytes) || bytes < 0) {
            throw new RangeError('a size is a finite number of bytes, zero or more');
        }
        const unit = larger.find(([, , size]) => bytes >= size);
        if (!unit) return byte.format(Math.floor(bytes));
        const [tenths, whole, size] = unit;
        const value = bytes / size;
        return value < 10 ? tenths.format(Math.floor(value * 10) / 10) : whole.format(Math.floor(value));
    };
}

/**
 * Formatters for numbers (exact, as `numberWriter` writes them), durations, sizes in bytes, dates, days
 * of the month, moments, recent moments, times of day and ranges of days in the page's language, time
 * zone and date format. A date is given as its ISO 8601 text and written as `dateTextWriter` says.
 */
export function useFormat() {
    const { locale, timeZone, dateFormat } = useContext(RegionalContext);
    return useMemo(() => {
        const number = numberWriter(locale);
        const duration = durationWriter(locale);
        const bytes = bytesWriter(locale);
        const { date, dayMonth, moment, time, shortTime, recent } = dateTextWriter(locale, timeZone, dateFormat);
        const dayRange = dayRangeWriter(locale, dateFormat);
        return {
            number,
            duration,
            bytes,
            date,
            dayMonth,
            moment,
            time,
            shortTime,
            dayRange,
            recent,
        };
    }, [locale, timeZone, dateFormat]);
}

export type { Messages };
