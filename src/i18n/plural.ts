// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** The forms of a counted word, by the CLDR plural category `Intl.PluralRules` names. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** Picks the form of a counted word for `n` in `locale`, falling back to `other`. */
export function plural(locale: string, n: number, forms: PluralForms): string {
    return forms[new Intl.PluralRules(locale).select(n)] ?? forms.other;
}

/** Writes `n` with the digit grouping of `locale`. */
export function grouped(locale: string, n: number): string {
    return new Intl.NumberFormat(locale).format(n);
}
