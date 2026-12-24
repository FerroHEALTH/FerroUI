// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// The colours of the public sites. No specification governs the rule that derives them: our own
// design. WCAG 2.2 SC 1.4.3 governs the contrast they must reach, and tokens.test.ts holds it.

/** The sites that share the design: the family's own and one per product. */
export const brands = [
    'ferrohealth',
    'ferroehr',
    'ferroterm',
    'ferrobridge',
    'ferrofed',
    'ferropix',
    'ferrosmart',
    'ferrotask',
] as const;

export type Brand = (typeof brands)[number];
type Product = Exclude<Brand, 'ferrohealth'>;

/** Whether a brand's mark brings its own ground. A product's mark is drawn for a light one. */
export const bringsGround = (brand: Brand): boolean => brand === 'ferrohealth';

/** The colours of one theme: the page, its white surfaces, and the deep opening. */
export interface Theme {
    ground: string;
    quiet: string;
    line: string;
    rule: string;
    paper: string;
    ink: string;
    soft: string;
    link: string;
    block: string;
    deepSoft: string;
    deepLine: string;
    /** The second half of the name in the bar, and the arrows of a drawing in the opening. */
    tint: string;
    /** The button in the opening, and the text on it. */
    act: string;
    on: string;
}

type Triple = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const channel = (colour: string, at: number) => toLinear(Number.parseInt(colour.slice(at, at + 2), 16) / 255);
const rgb = (colour: string): Triple => [channel(colour, 1), channel(colour, 3), channel(colour, 5)];

/** Lightness, chroma and hue of a colour in OKLCH (CSS Color 4 §9.4). */
export function lch(colour: string): Triple {
    const [r, g, b] = rgb(colour);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const hue = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), hue];
}

function linearOf(lightness: number, chroma: number, hue: number): Triple {
    const a = chroma * Math.cos((hue * Math.PI) / 180);
    const b = chroma * Math.sin((hue * Math.PI) / 180);
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
}

/** The sRGB colour of an OKLCH one, its chroma lowered until sRGB can show it. */
export function hex(lightness: number, chroma: number, hue: number): string {
    let c = chroma;
    while (c > 0 && linearOf(lightness, c, hue).some((x) => x < -1e-4 || x > 1.0001)) c -= 0.001;
    const parts = linearOf(lightness, Math.max(c, 0), hue).map((x) => {
        const value = Math.round(toGamma(Math.min(1, Math.max(0, x))) * 255);
        return Math.min(255, Math.max(0, value)).toString(16).padStart(2, '0');
    });
    return `#${parts.join('')}`;
}

const luminance = (colour: string) => {
    const [r, g, b] = rgb(colour);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The contrast ratio of two colours (WCAG 2.2, "contrast ratio"). */
export function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
    return (light + 0.05) / (dark + 0.05);
}

const white = '#ffffff';
const family: { light: Theme; dark: Theme } = {
    light: {
        ground: '#c3d7de',
        quiet: '#abc4ce',
        line: '#98b4c0',
        rule: '#d6e2e7',
        paper: white,
        ink: '#0f172a',
        soft: '#374651',
        link: '#2e4a57',
        block: '#274856',
        deepSoft: '#d9e5ea',
        deepLine: '#6c8794',
        tint: '#bfd6df',
        act: white,
        on: '#1e333d',
    },
    dark: {
        ground: '#1d2e38',
        quiet: '#2b404b',
        line: '#3b515d',
        rule: '#2a3b45',
        paper: '#121e25',
        ink: '#eef3f6',
        soft: '#b3c2cb',
        link: '#a5c6d2',
        block: '#2c4855',
        deepSoft: '#d9e5ea',
        deepLine: '#6c8794',
        tint: '#bfd6df',
        act: white,
        on: '#1e333d',
    },
};

// Of each product: the fill of its brand, its accent for text, and its accent on a dark page, as in
// src/styles/themes/<brand>.css. tokens.test.ts holds the two to each other.
export const accents: Record<Product, { fill: string; text: string; bright: string }> = {
    ferroehr: { fill: '#b7431b', text: '#b7431b', bright: '#d97742' },
    ferroterm: { fill: '#0f766e', text: '#0f766e', bright: '#2dd4bf' },
    ferrobridge: { fill: '#4f46e5', text: '#4f46e5', bright: '#a5b4fc' },
    ferrofed: { fill: '#0369a1', text: '#0369a1', bright: '#7dd3fc' },
    ferropix: { fill: '#6b21a8', text: '#6b21a8', bright: '#c084fc' },
    ferrosmart: { fill: '#fbbf24', text: '#78350f', bright: '#fbbf24' },
    ferrotask: { fill: '#065f46', text: '#065f46', bright: '#34d399' },
};

type Chroma = Partial<Record<keyof Theme, number>>;
const deepChroma: Chroma = { deepSoft: 0.028, deepLine: 0.06, tint: 0.13, act: 0.13, on: 0.05 };
const chroma: { light: Chroma; dark: Chroma } = {
    light: { ground: 0.036, quiet: 0.05, line: 0.055, rule: 0.025, soft: 0.03, link: 0.095, block: 0.1, ...deepChroma },
    dark: {
        ground: 0.035,
        quiet: 0.05,
        line: 0.05,
        rule: 0.03,
        paper: 0.02,
        soft: 0.03,
        link: 0.08,
        block: 0.08,
        ...deepChroma,
    },
};
/** The lightness of the tint and the button of a product's opening. */
const bright = lch('#c9dde5')[0];

// A pale rust reads as skin, so FerroEHR's paper leans to orange and holds less chroma.
const paperOf: Partial<Record<Product, { hue: number; chroma: number }>> = { ferroehr: { hue: 64, chroma: 0.62 } };
const paperTones: (keyof Theme)[] = ['ground', 'quiet', 'line', 'rule'];

/**
 * The two themes of a site. A product's token keeps the lightness of the family's and takes the
 * chroma named above: a light tone in the hue of the brand's light accent, a deep one in the hue
 * midway between the brand's fill and its accent for text.
 */
export function themes(brand: Brand): { light: Theme; dark: Theme } {
    if (brand === 'ferrohealth') return family;
    const accent = accents[brand];
    const deep = (lch(accent.fill)[2] + lch(accent.text)[2]) / 2;
    const light = lch(accent.bright)[2];
    const theme = (name: 'light' | 'dark'): Theme => {
        const out = { ...family[name] };
        for (const [key, c] of Object.entries(chroma[name]) as [keyof Theme, number][]) {
            const lightness = key === 'tint' || key === 'act' ? bright : lch(family[name][key])[0];
            const paper = name === 'light' && paperTones.includes(key) ? paperOf[brand] : undefined;
            out[key] = paper
                ? hex(lightness, c * paper.chroma, paper.hue)
                : hex(lightness, c, lightness < 0.5 ? deep : light);
        }
        return out;
    };
    return { light: theme('light'), dark: theme('dark') };
}

/** The colour that stands for a product on any site, on light and on dark. */
const productColours = (name: 'light' | 'dark') =>
    Object.entries(accents)
        .map(([product, { text, bright: onDark }]) => `--${product}:${name === 'light' ? text : onDark}`)
        .join(';');

const declare = (t: Theme) =>
    `--ground:${t.ground};--quiet:${t.quiet};--line0:${t.line};--rule:${t.rule};--paper:${t.paper};--ink0:${t.ink};` +
    `--soft0:${t.soft};--link0:${t.link};--block:${t.block};--deep-soft:${t.deepSoft};--deep-line:${t.deepLine};` +
    `--tint:${t.tint};--act:${t.act};--on:${t.on}`;

/** The custom properties of a site, light and dark by the visitor's system. */
export function tokensCss(brand: Brand): string {
    const { light, dark } = themes(brand);
    return (
        `:root{color-scheme:light dark;${declare(light)};${productColours('light')}}\n` +
        `@media (prefers-color-scheme:dark){:root{${declare(dark)};${productColours('dark')}}}\n`
    );
}
