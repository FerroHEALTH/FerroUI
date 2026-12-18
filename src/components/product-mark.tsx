// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { cn } from 'cn';
import type { ReactNode } from 'react';

/** The products of the FerroHEALTH family, by the id each console's site configuration names. */
export const familyProducts = [
    'ferrobridge',
    'ferroehr',
    'ferrofed',
    'ferropix',
    'ferrosmart',
    'ferrotask',
    'ferroterm',
] as const;

/** A product of the family. */
export type FamilyProduct = (typeof familyProducts)[number];

// The two colours each mark is drawn in: its strong one and its light one.
type Palette = { strong: string; light: string };

type Mark = { viewBox: string; light: Palette; dark: Palette; draw: (palette: Palette) => ReactNode };

const round = { strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

// NOTE: each mark is the product's own assets/brand/<product>-icon.svg and -icon-dark.svg, drawn
// on the tile ProductMark gives it, so a dark mark leaves out the dark tile of its file.
const marks: Record<FamilyProduct, Mark> = {
    ferrobridge: {
        viewBox: '0 0 64 64',
        light: { strong: '#4F46E5', light: '#818CF8' },
        dark: { strong: '#A5B4FC', light: '#C7D2FE' },
        draw: ({ strong, light }) => (
            <>
                <path d="M23.5 19 H57" fill="none" stroke={strong} strokeWidth="4.6" {...round} />
                <path d="M17.5 27 L28 46 H41" fill="none" stroke={strong} strokeWidth="4.6" {...round} />
                <path d="M29.1 13.4 L23.5 19 L29.1 24.6" fill="none" stroke={light} strokeWidth="4.6" {...round} />
                <path d="M51.4 13.4 L57 19 L51.4 24.6" fill="none" stroke={light} strokeWidth="4.6" {...round} />
                <circle cx="14" cy="19" r="8" fill={strong} />
                <rect x="39" y="37.6" width="17.4" height="17.4" rx="3.2" fill={light} />
                <path d="M39 43.4 V40.8 a3.2 3.2 0 0 1 3.2 -3.2 h11 a3.2 3.2 0 0 1 3.2 3.2 v2.6 Z" fill={strong} />
            </>
        ),
    },
    ferroehr: {
        viewBox: '0 0 64 64',
        light: { strong: '#B7431B', light: '#FFD9C2' },
        dark: { strong: '#B7431B', light: '#FFD9C2' },
        draw: ({ strong, light }) => (
            <>
                <rect x="2" y="2" width="60" height="60" rx="12" fill={strong} />
                <path
                    transform="translate(14.80 44.00)"
                    d="M2.20 0.00V-21.83H16.17V-18.53H6.11V-11.98H15.19V-8.73H6.11V0.00Z M25.93 0.34Q23.45 0.34 21.67 -0.70Q19.89 -1.74 18.93 -3.63Q17.97 -5.52 17.97 -8.09Q17.97 -10.61 18.92 -12.52Q19.86 -14.43 21.60 -15.51Q23.33 -16.58 25.68 -16.58Q27.67 -16.58 29.38 -15.71Q31.08 -14.84 32.12 -13.02Q33.16 -11.19 33.16 -8.32V-7.12H21.77Q21.84 -4.94 22.99 -3.79Q24.14 -2.65 25.97 -2.65Q27.23 -2.65 28.13 -3.19Q29.03 -3.74 29.41 -4.78L32.92 -4.06Q32.33 -2.08 30.49 -0.87Q28.65 0.34 25.93 0.34ZM21.78 -9.71H29.46Q29.28 -11.47 28.34 -12.53Q27.39 -13.59 25.69 -13.59Q23.95 -13.59 22.93 -12.47Q21.91 -11.35 21.78 -9.71Z"
                    fill="#FFF6F0"
                />
                <polyline
                    points="12,15 17,15 20,9 23,19 26,13 29,15 36,15"
                    fill="none"
                    stroke={light}
                    strokeWidth="2.6"
                    {...round}
                />
            </>
        ),
    },
    ferrofed: {
        viewBox: '0 0 64 64',
        light: { strong: '#0369A1', light: '#7DD3FC' },
        dark: { strong: '#38BDF8', light: '#7DD3FC' },
        draw: ({ strong, light }) => (
            <>
                <path d="M3 32 H16" stroke={strong} strokeWidth="4.6" {...round} />
                <path d="M11 26.5 L16.5 32 L11 37.5" fill="none" stroke={strong} strokeWidth="4.6" {...round} />
                <path d="M27 32 L48 14 M27 32 L50 32 M27 32 L48 50" stroke={strong} strokeWidth="4.2" {...round} />
                <circle cx="27" cy="32" r="8" fill={strong} />
                <rect x="45" y="7" width="14" height="14" rx="3.5" fill={light} />
                <rect x="47" y="25" width="14" height="14" rx="3.5" fill={light} />
                <rect x="45" y="43" width="14" height="14" rx="3.5" fill={light} />
            </>
        ),
    },
    ferropix: {
        viewBox: '0 0 64 64',
        light: { strong: '#6B21A8', light: '#C084FC' },
        dark: { strong: '#C084FC', light: '#F3E8FF' },
        draw: ({ strong, light }) => (
            <>
                <rect x="8" y="14" width="48" height="42" rx="6" fill="none" stroke={strong} strokeWidth="4.6" />
                <path d="M8 20 V14 a6 6 0 0 1 6 -6 h14 v12 Z" fill={strong} />
                <circle cx="22" cy="34" r="5" fill={light} />
                <path d="M14 48 a8 8 0 0 1 16 0" fill="none" stroke={light} strokeWidth="4.2" {...round} />
                <path d="M37 32 H48 M37 41 H48" fill="none" stroke={light} strokeWidth="4.2" {...round} />
            </>
        ),
    },
    ferrosmart: {
        viewBox: '0 0 64 64',
        light: { strong: '#78350F', light: '#FBBF24' },
        dark: { strong: '#FBBF24', light: '#FEF3C7' },
        draw: ({ strong, light }) => (
            <>
                <path
                    d="M32 6 L52 13 V30 C52 44 43 53 32 58 C21 53 12 44 12 30 V13 Z"
                    fill="none"
                    stroke={strong}
                    strokeWidth="4.6"
                    strokeLinejoin="round"
                />
                <circle cx="32" cy="28" r="5.5" fill={light} />
                <path d="M32 32 V42" stroke={light} strokeWidth="5" strokeLinecap="round" />
            </>
        ),
    },
    ferrotask: {
        viewBox: '0 0 64 64',
        light: { strong: '#065F46', light: '#34D399' },
        dark: { strong: '#34D399', light: '#D1FAE5' },
        draw: ({ strong, light }) => (
            <>
                <path
                    d="M32 6 L58 32 L32 58 L6 32 Z"
                    fill="none"
                    stroke={strong}
                    strokeWidth="4.6"
                    strokeLinejoin="round"
                />
                <path d="M21 32.5 L28.5 40 L43 25" fill="none" stroke={light} strokeWidth="4.6" {...round} />
            </>
        ),
    },
    ferroterm: {
        viewBox: '0 0 48 48',
        light: { strong: '#0F766E', light: '#22D3EE' },
        dark: { strong: '#2DD4BF', light: '#22D3EE' },
        draw: ({ strong, light }) => (
            <>
                <path
                    d="M24 24 V9 M24 24 L39 23 M24 24 L28 39 M24 24 L10 31"
                    fill="none"
                    stroke={strong}
                    strokeWidth="3.4"
                    {...round}
                />
                <circle cx="39" cy="23" r="5" fill={strong} />
                <circle cx="28" cy="39" r="5" fill={strong} />
                <circle cx="10" cy="31" r="5" fill={strong} />
                <circle cx="24" cy="24" r="6.6" fill={strong} />
                <circle cx="24" cy="9" r="5" fill={light} />
            </>
        ),
    },
};

/**
 * The mark of a product of the family on its own tile, for the product switcher: the product's
 * light icon in a light theme and its dark icon in a dark one. It is decorative; the switcher
 * names the product beside it.
 */
export function ProductMark({ product, className }: Readonly<{ product: FamilyProduct; className?: string }>) {
    const mark = marks[product];
    const svg = (palette: Palette, shown: string) => (
        <svg viewBox={mark.viewBox} aria-hidden="true" focusable="false" className={cn('size-[78%]!', shown)}>
            {mark.draw(palette)}
        </svg>
    );
    return (
        <span data-product={product} className={cn('flex size-full items-center justify-center bg-card', className)}>
            {svg(mark.light, 'dark:hidden')}
            {svg(mark.dark, 'hidden dark:block')}
        </span>
    );
}
