// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Reads the --fh- tokens of one block of a stylesheet: the block whose selector is exactly `selector`.
function tokens(css: string, selector: string): Record<string, string> {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const block = new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`).exec(css)?.[1];
    if (block === undefined) throw new Error(`no block ${selector}`);
    return Object.fromEntries([...block.matchAll(/(--fh-[a-z-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
}

// WCAG 2.2, the relative luminance and contrast ratio definitions.
function luminance(hex: string): number {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
}

const base = readFileSync(join(__dirname, 'ferrohealth.css'), 'utf8');
const themeDir = join(__dirname, 'themes');
const brands = readdirSync(themeDir)
    .filter((file) => file.endsWith('.css'))
    .map((file) => file.replace(/\.css$/, ''))
    .toSorted();

const palettes: { name: string; colours: Record<string, string> }[] = [
    { name: 'default light', colours: tokens(base, ':root') },
    { name: 'default dark', colours: { ...tokens(base, ':root'), ...tokens(base, '.dark') } },
    ...brands.flatMap((brand) => {
        const css = readFileSync(join(themeDir, `${brand}.css`), 'utf8');
        return [
            {
                name: `${brand} light`,
                colours: { ...tokens(base, ':root'), ...tokens(css, `:root[data-brand="${brand}"]`) },
            },
            {
                name: `${brand} dark`,
                colours: {
                    ...tokens(base, ':root'),
                    ...tokens(base, '.dark'),
                    ...tokens(css, `:root[data-brand="${brand}"].dark`),
                },
            },
        ];
    }),
];

// Text pairs need 4.5:1 (SC 1.4.3); a control edge and the focus ring need 3:1 (SC 1.4.11).
const text: [string, string][] = [
    ['--fh-ink', '--fh-surface'],
    ['--fh-ink', '--fh-surface-alt'],
    ['--fh-ink', '--fh-sunken'],
    ['--fh-ink', '--fh-accent-tint'],
    ['--fh-muted', '--fh-surface'],
    ['--fh-muted', '--fh-surface-alt'],
    ['--fh-muted', '--fh-sunken'],
    ['--fh-accent', '--fh-surface'],
    ['--fh-accent', '--fh-surface-alt'],
    ['--fh-fill-ink', '--fh-fill'],
    ...(['ok', 'warn', 'bad', 'info', 'neutral'] as const).flatMap((tone): [string, string][] => [
        [`--fh-${tone}`, `--fh-${tone}-ground`],
        [`--fh-${tone}`, '--fh-surface'],
    ]),
];
const edges: [string, string][] = [
    ['--fh-edge-control', '--fh-surface'],
    ['--fh-accent', '--fh-surface'],
    ['--fh-accent', '--fh-surface-alt'],
    // A progress bar's indicator on its track (shadcn's progress, drawn in the link colour on bg-muted).
    ['--fh-accent', '--fh-sunken'],
];

describe('every brand meets WCAG 2.2 AA in light and dark', () => {
    it('reads all seven brands', () => {
        expect(brands).toEqual([
            'ferrobridge',
            'ferroehr',
            'ferrofed',
            'ferropix',
            'ferrosmart',
            'ferrotask',
            'ferroterm',
        ]);
    });

    for (const { name, colours } of palettes) {
        for (const [fore, back] of text) {
            it(`${name}: ${fore} on ${back} is at least 4.5:1`, () => {
                const [f, b] = [colours[fore], colours[back]];
                expect(f).toBeDefined();
                expect(b).toBeDefined();
                expect(ratio(f ?? '', b ?? '')).toBeGreaterThanOrEqual(4.5);
            });
        }
        for (const [fore, back] of edges) {
            it(`${name}: ${fore} against ${back} is at least 3:1`, () => {
                expect(ratio(colours[fore] ?? '', colours[back] ?? '')).toBeGreaterThanOrEqual(3);
            });
        }
    }
});

// A translucent fill as the browser paints it: the colour at `alpha` over the ground, mixed per sRGB channel.
const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);

function over(colour: string, alpha: number, ground: string): string {
    return `#${[1, 3, 5]
        .map((i) => Math.round(channel(colour, i) * alpha + channel(ground, i) * (1 - alpha)))
        .map((c) => c.toString(16).padStart(2, '0'))
        .join('')}`;
}

// The text on an interactive ground, at rest and under the pointer, as `Button` and `Badge` draw it:
// an opaque token, or a translucent one (Tailwind's `/N` opacity) over the surface.
type Ground = string | { colour: string; alpha: number };
const interactive: { what: string; fore: string; ground: Ground; dark?: boolean }[] = [
    { what: 'primary', fore: '--fh-fill-ink', ground: '--fh-fill' },
    { what: 'primary under the pointer', fore: '--fh-fill-ink', ground: '--fh-fill-hover' },
    { what: 'link', fore: '--fh-accent', ground: '--fh-surface' },
    { what: 'outline and ghost under the pointer', fore: '--fh-ink', ground: '--fh-sunken' },
    { what: 'destructive', fore: '--fh-bad', ground: { colour: '--fh-bad', alpha: 0.1 } },
    { what: 'destructive under the pointer', fore: '--fh-bad', ground: { colour: '--fh-bad', alpha: 0.2 } },
    { what: 'dark destructive', fore: '--fh-bad', ground: { colour: '--fh-bad', alpha: 0.2 }, dark: true },
    {
        what: 'dark destructive under the pointer',
        fore: '--fh-bad',
        ground: { colour: '--fh-bad', alpha: 0.3 },
        dark: true,
    },
    { what: 'dark outline', fore: '--fh-ink', ground: { colour: '--fh-edge-control', alpha: 0.3 }, dark: true },
    {
        what: 'dark outline under the pointer',
        fore: '--fh-ink',
        ground: { colour: '--fh-edge-control', alpha: 0.5 },
        dark: true,
    },
    {
        what: 'dark ghost under the pointer',
        fore: '--fh-ink',
        ground: { colour: '--fh-sunken', alpha: 0.5 },
        dark: true,
    },
];

describe('every interactive state keeps 4.5:1 in every brand', () => {
    for (const { name, colours } of palettes) {
        const dark = name.endsWith(' dark');
        for (const { what, fore, ground, dark: darkOnly } of interactive) {
            if (darkOnly && !dark) continue;
            it(`${name}: ${what}`, () => {
                const f = colours[fore] ?? '';
                const g =
                    typeof ground === 'string'
                        ? (colours[ground] ?? '')
                        : over(colours[ground.colour] ?? '', ground.alpha, colours['--fh-surface'] ?? '');
                expect(f).toMatch(/^#[0-9a-f]{6}$/);
                expect(g).toMatch(/^#[0-9a-f]{6}$/);
                expect(ratio(f, g)).toBeGreaterThanOrEqual(4.5);
            });
        }
        it(`${name}: the primary changes under the pointer`, () => {
            expect(colours['--fh-fill-hover']).toBeDefined();
            expect(colours['--fh-fill-hover']).not.toBe(colours['--fh-fill']);
        });
    }
});

// A fill is no text colour (FerroSMART's amber is 1.67:1 on white), and a translucent primary under
// the pointer moves the fill toward the page and away from its contrast: neither class is drawn.
describe('no component draws text in the fill or a translucent primary under the pointer', () => {
    const sources = readdirSync(join(__dirname, '..'), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx'))
        .toSorted();

    it('reads the components', () => {
        expect(sources).toContain(join('components', 'ui', 'button.tsx'));
    });

    for (const file of sources) {
        it(`${file} draws neither`, () => {
            const code = readFileSync(join(__dirname, '..', file), 'utf8');
            expect(code).not.toMatch(/hover:bg-primary\//);
            expect(code).not.toMatch(/text-primary(?![-\w])/);
        });
    }
});
