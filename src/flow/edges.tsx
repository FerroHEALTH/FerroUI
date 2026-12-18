// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    BaseEdge,
    EdgeLabelRenderer,
    getSmoothStepPath,
    type Edge,
    type EdgeProps,
    type EdgeTypes,
} from '@xyflow/react';
import { cn } from 'cn';

import type { Tone } from '@/components/status-badge';

/** The data of a connection: its tone when it carries an exception, and an optional short word. */
export type StateEdgeData = { tone?: Tone; word?: string };

/** The data of one branch out of a gateway: the answer it stands for, such as "Yes". */
export type BranchEdgeData = { answer: string };

/** A connection between two nodes. */
export type StateEdgeType = Edge<StateEdgeData, 'state'>;

/** A branch out of a gateway. */
export type BranchEdgeType = Edge<BranchEdgeData, 'branch'>;

// An exception is drawn in its colour and dashed, so it never rests on colour alone.
const stroke: Partial<Record<Tone, string>> = { bad: 'var(--color-bad)', warn: 'var(--color-warn)' };

function Word({ x, y, children }: Readonly<{ x: number; y: number; children: string }>) {
    return (
        <EdgeLabelRenderer>
            <span
                className="nodrag nopan pointer-events-none absolute rounded-sm bg-background px-1 text-xs text-muted-foreground"
                style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
            >
                {children}
            </span>
        </EdgeLabelRenderer>
    );
}

/** A connection: a muted line with rounded corners, coloured and dashed only for an exception. */
export function StateEdge({ id, data, selected, markerEnd, ...geometry }: EdgeProps<StateEdgeType>) {
    const [path, x, y] = getSmoothStepPath({ ...geometry, borderRadius: 8 });
    const tone = data?.tone ? stroke[data.tone] : undefined;
    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                markerEnd={markerEnd}
                className={cn(selected && '!stroke-ring')}
                style={tone ? { stroke: tone, strokeDasharray: '6 4' } : undefined}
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
    const [path, x, y] = getSmoothStepPath({ ...geometry, borderRadius: 8 });
    return (
        <>
            <BaseEdge id={id} path={path} markerEnd={markerEnd} className={cn(selected && '!stroke-ring')} />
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
