// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** The seven brands, as the theme files name them. */
export const brands = [
    'ferrobridge',
    'ferroehr',
    'ferrofed',
    'ferropix',
    'ferrosmart',
    'ferrotask',
    'ferroterm',
] as const;

/** A brand of the family. */
export type Brand = (typeof brands)[number];
