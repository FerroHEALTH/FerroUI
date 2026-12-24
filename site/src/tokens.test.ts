// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { accents, brands, contrast, themes, tokensCss } from './tokens.ts';

describe.each(brands)('the colours of %s', (brand) => {
    // WCAG 2.2 SC 1.4.3: 4.5:1 for text. SC 1.4.11: 3:1 for what a control is known by.
    it.each(['light', 'dark'] as const)('reach the contrast of text in %s', (name) => {
        const t = themes(brand)[name];
        const pairs = {
            'text on the page': [t.ink, t.ground],
            'soft text on the page': [t.soft, t.ground],
            'soft text on a drawing': [t.soft, t.quiet],
            'a link on the page': [t.link, t.ground],
            'text at the shaded edge of a table': [t.ink, t.quiet],
            'a link at the shaded edge of a table': [t.link, t.quiet],
            'text on white': [t.ink, t.paper],
            'soft text on white': [t.soft, t.paper],
            'a link on white': [t.link, t.paper],
            'text on the opening': ['#ffffff', t.block],
            'soft text on the opening': [t.deepSoft, t.block],
            'the name on the opening': [t.tint, t.block],
            'the button on the opening': [t.act, t.block],
            'the text of the button': [t.on, t.act],
        } as const;
        const low = Object.entries(pairs).filter(([, [a, b]]) => contrast(a, b) < 4.5);
        expect(low.map(([pair, [a, b]]) => `${pair} ${contrast(a, b).toFixed(2)}`)).toEqual([]);
    });

    it('stand in the style sheet once per theme', () => {
        expect(tokensCss(brand).match(/--ground:#[0-9a-f]{6}/g)).toHaveLength(2);
    });
});

const value = (css: string, name: string) => new RegExp(`--fh-${name}: (#[0-9a-f]{6})`).exec(css)?.[1];

// The consoles and the sites show one brand, so the accents here are those of the console themes.
it.each(Object.entries(accents))('the accents of %s are those of its console', (brand, accent) => {
    const css = readFileSync(`src/styles/themes/${brand}.css`, 'utf8');
    const [light = '', dark = ''] = css.split('.dark {');
    expect(accent).toEqual({
        fill: value(light, 'fill'),
        text: value(light, 'accent'),
        bright: value(dark, 'accent'),
    });
});
