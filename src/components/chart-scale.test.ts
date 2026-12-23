// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { describe, expect, it } from 'vitest';

import { valueScale } from './chart-scale';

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
