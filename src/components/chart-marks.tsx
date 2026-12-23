// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { DotItemDotProps } from 'recharts';

/**
 * What a stated value bounds: the real one lies `under` it, as in "< 5.0 mg/L", or `over` it, as in
 * "> 100 mg/L". A laboratory states these where a value is outside what it can measure.
 */
export type PointBound = 'under' | 'over';

/** The bound of a drawn row, if its value has one. */
export type BoundOf = (row: unknown) => PointBound | undefined;

const RADIUS = 3;
const POINTED = 4;
const STROKE = 6;
const MARK = 'recharts-line-dot';

// An open circle with a stroke towards the side the real value lies on.
function BoundMark({
    x,
    y,
    bound,
    colour,
    active = false,
    className,
}: Readonly<{ x: number; y: number; bound: PointBound; colour: string; active?: boolean; className?: string }>) {
    const radius = active ? POINTED : RADIUS;
    const side = bound === 'under' ? 1 : -1;
    return (
        <g data-slot="chart-bound" data-bound={bound} stroke={colour} strokeWidth={1.5}>
            <line x1={x} x2={x} y1={y + side * radius} y2={y + side * (radius + STROKE)} />
            <circle className={className} cx={x} cy={y} r={radius} fill="var(--card)" />
        </g>
    );
}

/** The mark of a measured value, larger when pointed at: a filled one, or an open one with a stroke down or up for a bound. */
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
        <svg aria-hidden="true" viewBox="0 0 12 20" className="h-4 w-2.5 shrink-0">
            <BoundMark x={6} y={10} bound={bound} colour="var(--foreground)" />
        </svg>
    );
}

/** The mark of each bound as the legend draws it. */
export const BOUND_ICONS = {
    under: () => <BoundIcon bound="under" />,
    over: () => <BoundIcon bound="over" />,
} as const;
