// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { describe, expect, it } from 'vitest';

import { timePlaces, valueScale } from './chart-scale';

describe('valueScale', () => {
    it.each([
        ['sodium with its range', [138, 141, 135, 145], [136, 138, 140, 142, 144]],
        ['potassium with its range', [4, 5.6, 3.5, 5], [3.5, 4, 4.5, 5, 5.5]],
        ['very small values', [0.0004, 0.0000001, 0.00125], [0, 0.0005, 0.001]],
        ['a value below zero', [-3, 2], [-2, 0, 2]],
        ['one value', [7], [6.5, 7, 7.5]],
        ['one zero', [0], [0, 0.5, 1]],
        ['large values', [180_000, 412_000], [200_000, 250_000, 300_000, 350_000, 400_000]],
    ])('writes round values for %s', (_, values, ticks) => {
        const scale = valueScale(values);
        expect(scale.ticks.length).toBeLessThanOrEqual(5);
        expect(scale.ticks.length).toBeGreaterThanOrEqual(2);
        expect(scale.low).toBeLessThanOrEqual(Math.min(...values));
        expect(scale.high).toBeGreaterThanOrEqual(Math.max(...values));
        expect(scale.ticks).toEqual(ticks);
    });

    it('has an axis when there is no value', () => {
        expect(valueScale([Number.NaN])).toEqual({ low: 0, high: 1, ticks: [0, 1] });
    });
});

const DAY = 24 * 60;

describe('timePlaces', () => {
    it('keeps six results of one day apart beside a gap of three weeks', () => {
        const day = 21 * DAY;
        const places = timePlaces([0, day, day + 120, day + 240, day + 360, day + 480, day + 600]);
        const gaps = places.slice(1).map((place, index) => place - (places[index] ?? 0));
        expect(places[0]).toBe(0);
        expect(places.at(-1)).toBeCloseTo(1);
        expect(gaps[0]).toBeGreaterThan(0.75);
        for (const gap of gaps.slice(1)) expect(gap).toBeGreaterThanOrEqual(0.035);
    });

    it('places moments an equal time apart an equal way apart', () => {
        expect(timePlaces([0, 7, 14, 21, 28])).toEqual([0, 0.25, 0.5, 0.75, 1].map((at) => expect.closeTo(at)));
    });

    it('keeps two results of one moment apart', () => {
        expect(timePlaces([5, 5])).toEqual([0, 1]);
    });

    it('keeps the order of many moments inside the plot', () => {
        const places = timePlaces(Array.from({ length: 200 }, (_, index) => index ** 2));
        expect(places.at(-1)).toBeCloseTo(1);
        expect(places.every((place, index) => index === 0 || place > (places[index - 1] ?? 0))).toBe(true);
    });

    it('stands one moment in the middle, and none nowhere', () => {
        expect(timePlaces([42])).toEqual([0.5]);
        expect(timePlaces([])).toEqual([]);
    });
});
