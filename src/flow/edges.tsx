// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
    getSmoothStepPath,
    type Edge,
    type EdgeProps,
    type EdgeTypes,
} from '@xyflow/react';
import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

import type { Tone } from '@/components/status-badge';

/**
 * The data of a connection: its tone when it carries an exception, and `reached: false` for a path
 * no run has taken. The word it draws is the edge's `label`. With `bus`, it runs in square steps
 * with round corners: down to the bus at `y`, along it, and down into its target `shift` pixels
 * off the handle's centre.
 */
export type StateEdgeData = { tone?: Tone; reached?: boolean; bus?: Bus };

/** The horizontal run of a stepped edge: its height, and how far right of the handle it lands. */
export type Bus = { y: number; shift: number };

// The radius of a stepped edge's corners.
const corner = 8;

/** The data of one branch out of a gateway: whether it was taken. The answer it draws, such as "Yes", is its `label`. */
export type BranchEdgeData = { reached?: boolean };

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

// React Flow lifts a picked node and its edges to z-index 1000, so the word sits above that, over its edge.
function Word({ x, y, children }: Readonly<{ x: number; y: number; children: ReactNode }>) {
    return (
        <EdgeLabelRenderer>
            <span
                className="nodrag nopan pointer-events-none absolute rounded-sm bg-card px-1 text-xs whitespace-nowrap text-muted-foreground"
                style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)`, zIndex: 1001 }}
            >
                {children}
            </span>
        </EdgeLabelRenderer>
    );
}

/**
 * A connection: a muted curve with its label, or square steps along its `bus`, dashed for an
 * exception (in its colour) or a path not taken.
 */
export function StateEdge({ id, data, label, selected, markerEnd, ...geometry }: EdgeProps<StateEdgeType>) {
    const bus = data?.bus;
    const [path, x, y] = bus
        ? getSmoothStepPath({
              ...geometry,
              targetX: geometry.targetX + bus.shift,
              borderRadius: corner,
              centerY: bus.y,
          })
        : getBezierPath(geometry);
    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                markerEnd={markerEnd}
                className={cn(selected && '!stroke-primary')}
                style={edgeStyle(data)}
            />
            {label ? (
                <Word x={x} y={y}>
                    {label}
                </Word>
            ) : null}
        </>
    );
}

/** A branch out of a gateway, with its answer, its label, beside it. */
export function BranchEdge({ id, data, label, selected, markerEnd, ...geometry }: EdgeProps<BranchEdgeType>) {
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
            {label ? (
                <Word x={x} y={y}>
                    {label}
                </Word>
            ) : null}
        </>
    );
}

/** The edge types of the flow layer by name; a console adds its own beside them. */
export const flowEdgeTypes = { state: StateEdge, branch: BranchEdge } satisfies EdgeTypes;
