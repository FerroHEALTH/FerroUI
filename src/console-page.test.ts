// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { describe, expect, it } from 'vitest';

import { withConsolePage } from './console-page';

describe('withConsolePage', () => {
    it('names the path and the query of the page a visit leaves, without its fragment', () => {
        const page = new URL('https://console.example.org/mappings/42/edit?tab=rules#row');
        expect(withConsolePage(undefined, page)).toEqual({ 'Console-Page': '/mappings/42/edit?tab=rules' });
    });

    it('keeps the headers the visit carries', () => {
        const page = new URL('https://console.example.org/');
        expect(withConsolePage({ 'X-Invented': '1' }, page)).toEqual({ 'X-Invented': '1', 'Console-Page': '/' });
    });
});
