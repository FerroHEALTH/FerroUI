// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** The most decimals `Intl.NumberFormat` writes (ECMA-402, SetNumberFormatDigitOptions). */
export const MOST_DECIMALS = 100;

/** The decimals of the shortest text that reads back as `value`, which is the number a page handed in. */
export function decimalsOf(value: number): number {
    const [mantissa = '', exponent = '0'] = String(value).split('e');
    return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}
