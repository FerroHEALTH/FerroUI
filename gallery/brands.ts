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

/** The brand the gallery draws in when the address names none, and the one CI photographs. */
export const defaultBrand: Brand = 'ferropix';

/** The product name each brand themes, for the gallery's invented frame. */
export const brandNames: Record<Brand, string> = {
    ferrobridge: 'FerroBRIDGE',
    ferroehr: 'FerroEHR',
    ferrofed: 'FerroFED',
    ferropix: 'FerroPIX',
    ferrosmart: 'FerroSMART',
    ferrotask: 'FerroTASK',
    ferroterm: 'FerroTERM',
};
