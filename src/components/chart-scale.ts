// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** A value axis: where it starts and ends, and the round values it writes between them. */
export type ValueScale = { low: number; high: number; ticks: number[] };

const MOST_TICKS = 5;
// A value keeps this share of the span from the axis's ends, so its mark and a limit's number fit.
const AIR = 0.06;

/**
 * The scale of measured values: from just under the lowest value to just over the highest, with two
 * to five round values in steps of 1, 2 or 5 times a power of ten. It starts at zero only where the
 * values reach it, and goes below zero only for a value below zero.
 */
export function valueScale(values: readonly number[]): ValueScale {
    const known = values.filter(Number.isFinite);
    if (known.length === 0) return { low: 0, high: 1, ticks: [0, 1] };
    const least = Math.min(...known);
    const most = Math.max(...known);
    const air = most > least ? (most - least) * AIR : Math.abs(most) * 0.1 || 1;
    const low = least >= 0 ? Math.max(0, least - air) : least - air;
    const high = most + air;
    for (let power = Math.floor(Math.log10((high - low) / MOST_TICKS)); ; power += 1) {
        for (const digit of [1, 2, 5]) {
            // A step under one is a quotient: 5 / 100 is the nearest number to 0.05, 5 * 0.01 is not always.
            const at = (count: number) => (power < 0 ? (count * digit) / 10 ** -power : count * digit * 10 ** power);
            const first = Math.ceil(low / at(1));
            const count = Math.floor(high / at(1)) - first + 1;
            if (count > MOST_TICKS) continue;
            return { low, high, ticks: Array.from({ length: count }, (_, index) => at(first + index)) };
        }
    }
}

const LEAST_GAP = 0.035;

/**
 * The places of moments across the plot, from 0 to 1, in the order given, which is the order of time.
 * Neighbours keep a small gap and share the rest of the width by the time between them, so six
 * results of one day stay six marks beside a gap of three weeks. Moments an equal time apart stand
 * an equal way apart. One moment alone stands in the middle.
 */
export function timePlaces(times: readonly number[]): number[] {
    const first = times[0];
    const last = times.at(-1);
    if (first === undefined || last === undefined) return [];
    const gaps = times.length - 1;
    if (gaps === 0) return [0.5];
    const span = last - first;
    const gap = span > 0 ? Math.min(LEAST_GAP, 0.5 / gaps) : 1 / gaps;
    const rest = 1 - gap * gaps;
    return times.map((time, index) => gap * index + (span > 0 ? (rest * (time - first)) / span : 0));
}
