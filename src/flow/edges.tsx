// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type Edge, type EdgeProps, type EdgeTypes } from '@xyflow/react';
import { cn } from 'cn';
import type { CSSProperties } from 'react';

import type { Tone } from '@/components/status-badge';

/**
 * The data of a connection: its tone when it carries an exception, an optional short word, and
 * `reached: false` for a path no run has taken.
 */
export type StateEdgeData = { tone?: Tone; word?: string; reached?: boolean };

/** The data of one branch out of a gateway: the answer it stands for, such as "Yes", and whether it was taken. */
export type BranchEdgeData = { answer: string; reached?: boolean };

/** A connection between two nodes. */
export type StateEdgeType = Edge<StateEdgeData, 'state'>;

/** A branch out of a gateway. */
export type BranchEdgeType = Edge<BranchEdgeData, 'branch'>;

// An exception is drawn in its colour and dashed, so it never rests on colour alone.
const exception: Partial<Record<Tone, string>> = { bad: 'var(--color-bad)', warn: 'var(--color-warn)' };

/** The stroke of an edge: dashed in its colour for an exception, dashed and faded for a path not taken. */
export function edgeStyle(data: { tone?: Tone; reached?: boolean } | undefined): CSSProperties | undefined {
    const tone = data?.tone ? exception[data.tone] : undefined;
    if (tone) return { stroke: tone, strokeDasharray: '5 4' };
    if (data?.reached === false) return { strokeDasharray: '5 4', opacity: 0.7 };
    return undefined;
}

function Word({ x, y, children }: Readonly<{ x: number; y: number; children: string }>) {
    return (
        <EdgeLabelRenderer>
            <span
                className="nodrag nopan pointer-events-none absolute rounded-sm bg-card px-1 text-xs text-muted-foreground"
                style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
            >
                {children}
            </span>
        </EdgeLabelRenderer>
    );
}

/** A connection: a muted curve, dashed for an exception (in its colour) or a path not taken. */
export function StateEdge({ id, data, selected, markerEnd, ...geometry }: EdgeProps<StateEdgeType>) {
    const [path, x, y] = getBezierPath(geometry);
    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                markerEnd={markerEnd}
                className={cn(selected && '!stroke-primary')}
                style={edgeStyle(data)}
            />
            {data?.word ? (
                <Word x={x} y={y}>
                    {data.word}
                </Word>
            ) : null}
        </>
    );
}

/** A branch out of a gateway, with its answer beside it. */
export function BranchEdge({ id, data, selected, markerEnd, ...geometry }: EdgeProps<BranchEdgeType>) {
    const [path, x, y] = getBezierPath(geometry);
    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                markerEnd={markerEnd}
                className={cn(selected && '!stroke-primary')}
                style={edgeStyle(data)}
            />
            {data ? (
                <Word x={x} y={y}>
                    {data.answer}
                </Word>
            ) : null}
        </>
    );
}

/** The edge types of the flow layer by name; a console adds its own beside them. */
export const flowEdgeTypes = { state: StateEdge, branch: BranchEdge } satisfies EdgeTypes;
