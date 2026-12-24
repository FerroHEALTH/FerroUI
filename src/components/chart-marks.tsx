// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { DotItemDotProps } from 'recharts';

/**
 * How a stated value differs from a measured one: the real value lies `under` it or at it, as in
 * "< 5.0 mg/L" and "<= 5.0 mg/L", `over` it or at it, as in "> 100 mg/L" and ">= 100 mg/L", or it is
 * only `about` it. These are the kinds of the openEHR Reference Model (Data Types,
 * DV_QUANTIFIED.magnitude_status) that a chart has to tell from a measured value.
 */
export type PointBound = 'under' | 'over' | 'about';

/** The bound of a drawn row, if its value has one. */
export type BoundOf = (row: unknown) => PointBound | undefined;

const RADIUS = 3;
const POINTED = 4;
const STROKE = 6;
const MARK = 'recharts-line-dot';

// The sides of the stated value the real one can lie on, 1 for down and -1 for up.
const SIDES = { under: [1], over: [-1], about: [1, -1] } as const;

// An open circle with a stroke towards each side the real value can lie on.
function BoundMark({
    x,
    y,
    bound,
    colour,
    active = false,
    className,
}: Readonly<{ x: number; y: number; bound: PointBound; colour: string; active?: boolean; className?: string }>) {
    const radius = active ? POINTED : RADIUS;
    return (
        <g data-slot="chart-bound" data-bound={bound} stroke={colour} strokeWidth={1.5}>
            {SIDES[bound].map((side) => (
                <line key={side} x1={x} x2={x} y1={y + side * radius} y2={y + side * (radius + STROKE)} />
            ))}
            <circle className={className} cx={x} cy={y} r={radius} fill="var(--card)" />
        </g>
    );
}

/** The mark of a measured value, larger when pointed at: a filled one, or an open one with a stroke down, up or both for a stated one. */
export function PointMark({
    cx,
    cy,
    payload,
    colour,
    boundOf,
    active = false,
}: Readonly<
    { colour: string; boundOf: BoundOf; active?: boolean } & Partial<Pick<DotItemDotProps, 'cx' | 'cy' | 'payload'>>
>) {
    if (typeof cx !== 'number' || typeof cy !== 'number') return null;
    const bound = boundOf(payload);
    const className = active ? undefined : MARK;
    if (bound) return <BoundMark x={cx} y={cy} bound={bound} colour={colour} active={active} className={className} />;
    return (
        <circle
            className={className}
            cx={cx}
            cy={cy}
            r={active ? POINTED : RADIUS}
            fill={colour}
            stroke="var(--card)"
        />
    );
}

/**
 * The mark of a value that stands alone, with none before and none after it, for an area. An area is
 * drawn between two points, so without a mark such a value would not show at all.
 */
export function LoneMark({
    cx,
    cy,
    index = 0,
    points = [],
    colour,
}: Readonly<{ colour: string } & Partial<Pick<DotItemDotProps, 'cx' | 'cy' | 'index' | 'points'>>>) {
    if (typeof cx !== 'number' || typeof cy !== 'number') return null;
    const drawn = (at: number) => typeof points[at]?.y === 'number';
    if (drawn(index - 1) || drawn(index + 1)) return null;
    return <circle className={MARK} cx={cx} cy={cy} r={RADIUS} fill={colour} stroke="var(--card)" />;
}

type LinePoint = { x?: number | null; y?: number | null; payload?: unknown };

/** The straight lines between measured values, dashed where one of the two is only a bound. */
export function MeasuredLine({
    points = [],
    colour,
    boundOf,
}: Readonly<{ points?: readonly LinePoint[]; colour: string; boundOf: BoundOf }>) {
    const paths = { solid: '', dashed: '' };
    let last: keyof typeof paths | undefined;
    for (const [index, to] of points.entries()) {
        const from = points[index - 1];
        if (typeof from?.x !== 'number' || typeof from.y !== 'number') last = undefined;
        else if (typeof to.x === 'number' && typeof to.y === 'number') {
            const kind = boundOf(from.payload) || boundOf(to.payload) ? 'dashed' : 'solid';
            paths[kind] += `${last === kind ? '' : `M${from.x},${from.y}`}L${to.x},${to.y}`;
            last = kind;
        }
    }
    return (
        <g className="recharts-line-curve" fill="none" stroke={colour} strokeWidth={2}>
            {paths.solid ? <path data-slot="chart-measured" d={paths.solid} /> : null}
            {paths.dashed ? <path data-slot="chart-bounded" d={paths.dashed} strokeDasharray="4 4" /> : null}
        </g>
    );
}

function BoundIcon({ bound }: Readonly<{ bound: PointBound }>) {
    return (
        // The span keeps the legend from drawing the mark smaller than the chart does.
        <span aria-hidden="true" className="flex shrink-0">
            <svg viewBox="0 0 10 20" width={10} height={20}>
                <BoundMark x={5} y={10} bound={bound} colour="var(--foreground)" />
            </svg>
        </span>
    );
}

/** The mark of each bound as the legend draws it. */
export const BOUND_ICONS = {
    under: () => <BoundIcon bound="under" />,
    over: () => <BoundIcon bound="over" />,
    about: () => <BoundIcon bound="about" />,
} as const;
