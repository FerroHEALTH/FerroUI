// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { expect, it } from 'vitest';

import { bookCss } from './book.ts';
import { brands } from './tokens.ts';

it.each(brands)('the book of %s puts its mark on white unless the mark brings its own ground', (brand) => {
    const [, mark = ''] = /\.menu-title::before \{([^}]*)\}/.exec(bookCss(brand, 'mark.svg')) ?? [];
    expect(mark).toContain('url("mark.svg")');
    expect(mark.includes('background-color: #ffffff')).toBe(brand !== 'ferrohealth');
});
