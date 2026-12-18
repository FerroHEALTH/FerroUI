// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { describe, expect, it } from 'vitest';

import { pages } from '.';
import { slugs } from './slugs';

describe('the gallery page list', () => {
    it('has one page per address Playwright visits, in the same order', () => {
        expect(pages.map((page) => page.slug)).toEqual([...slugs]);
    });

    it('keeps the addresses in alphabetical order', () => {
        expect([...slugs]).toEqual([...slugs].toSorted());
    });
});
