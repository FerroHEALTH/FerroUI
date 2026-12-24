// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** How much of a moment a text states: a date of ISO 8601 can stop at its year or its month. */
export type Precision = 'year' | 'month' | 'day' | 'moment';

/** What an ISO 8601 text states, and whether it names its offset from UTC. `at` counts from UTC. */
export type Stated = { precision: Precision; at: Date; zoned: boolean };

// The extended form (`2026-12-18T10:42`) and the compact one (`20261218T1042`), whole or cut off.
const iso =
    /^(\d{4})(?:-?(\d{2})(?:-?(\d{2})(?:T(\d{2}):?(\d{2})(?::?(\d{2})(?:[.,](\d+))?)?(Z|[+-](?:[01]\d|2[0-3])(?::?[0-5]\d)?)?)?)?)?$/;

// The minutes an offset such as `+01:00`, `+0100` or `-10` lies from UTC.
function minutesOf(offset: string): number {
    if (offset === 'Z') return 0;
    const digits = offset.slice(1).replace(':', '').padEnd(4, '0');
    const minutes = Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2));
    return offset.startsWith('-') ? -minutes : minutes;
}

/**
 * Reads a year, a month, a day or a moment of ISO 8601, and nothing else: `undefined` is a text that is
 * none of them, or one that names a day or a time that does not exist, such as 30 February.
 */
export function readStated(text: string): Stated | undefined {
    const match = iso.exec(text);
    if (!match) return undefined;
    const [, year, month, day, hour, minute, second = '0', fraction = '', offset] = match;
    const at = new Date(0);
    at.setUTCFullYear(Number(year), Number(month ?? 1) - 1, Number(day ?? 1));
    if (at.getUTCMonth() !== Number(month ?? 1) - 1 || at.getUTCDate() !== Number(day ?? 1)) return undefined;
    if (hour === undefined) return { precision: day ? 'day' : month ? 'month' : 'year', at, zoned: false };
    if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return undefined;
    const milliseconds = Number(fraction.slice(0, 3).padEnd(3, '0'));
    at.setUTCHours(Number(hour), Number(minute) - (offset ? minutesOf(offset) : 0), Number(second), milliseconds);
    return { precision: 'moment', at, zoned: offset !== undefined };
}
