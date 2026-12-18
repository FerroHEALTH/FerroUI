// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Handle, Position, type Node, type NodeProps, type NodeTypes } from '@xyflow/react';
import { cn } from 'cn';
import type { ReactNode } from 'react';

import { StatusBadge, type Tone } from '@/components/status-badge';

/** The data of a step: its kind, its short title, one line, and its state as a tone and a word. */
export type StatusNodeData = {
    kind: string;
    title: string;
    line?: string;
    tone?: Tone;
    state?: string;
    badges?: ReactNode;
    repeat?: string;
};

/** The data of a container: its tag, such as "Parallel group · all", and the state of what it holds. */
export type ContainerNodeData = { tag: string; tone?: Tone; state?: string };

/** The data of a gateway: the question it asks, drawn beside the diamond. */
export type GatewayNodeData = { question: string; mark?: ReactNode };

/** The data of a start or an end. */
export type EventNodeData = { event: 'start' | 'end' };

/** A step node. */
export type StatusNodeType = Node<StatusNodeData, 'status'>;

/** A container node. */
export type ContainerNodeType = Node<ContainerNodeData, 'container'>;

/** A gateway node. */
export type GatewayNodeType = Node<GatewayNodeData, 'gateway'>;

/** A start or end node. */
export type EventNodeType = Node<EventNodeData, 'event'>;

const handle = '!size-2 !border !border-muted-foreground !bg-card';

// Colour marks an exception only: a step that failed or needs a person, never a healthy one.
const exception: Partial<Record<Tone, string>> = { bad: 'border-bad', warn: 'border-warn' };

/**
 * The stacked cards behind a step that repeats, with the word for how often (such as "× 3" or
 * "per order") in the corner. A console's own node can wrap itself in it too.
 */
export function RepeatStack({ repeat, children }: Readonly<{ repeat?: string; children: ReactNode }>) {
    if (repeat === undefined) return children;
    return (
        <div className="relative size-full">
            <span
                aria-hidden="true"
                className="absolute inset-0 translate-x-2 -translate-y-2 rounded-lg border bg-card"
            />
            <span
                aria-hidden="true"
                className="absolute inset-0 translate-x-1 -translate-y-1 rounded-lg border bg-card"
            />
            <div className="relative size-full">{children}</div>
            <span className="absolute -top-3 right-0 rounded-sm border bg-card px-1 text-[11px] text-muted-foreground">
                {repeat}
            </span>
        </div>
    );
}

/** A step: its kind in small capitals, its title, one line, its state chip and the console's badges. */
export function StatusNode({ data, selected }: NodeProps<StatusNodeType>) {
    return (
        <RepeatStack repeat={data.repeat}>
            <div
                className={cn(
                    'flex size-full flex-col gap-1 rounded-lg border bg-card px-2.5 py-2 text-left text-card-foreground',
                    data.tone ? exception[data.tone] : undefined,
                    selected && 'ring-2 ring-ring',
                )}
            >
                <Handle type="target" position={Position.Left} className={handle} />
                <span className="flex items-center gap-2">
                    <span className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {data.kind}
                    </span>
                    {data.badges ? <span className="ml-auto flex gap-1">{data.badges}</span> : null}
                </span>
                <span className="truncate text-sm font-semibold">{data.title}</span>
                {data.state && data.tone ? (
                    <StatusBadge tone={data.tone} className="h-5 self-start text-[11px]">
                        {data.state}
                    </StatusBadge>
                ) : (
                    <span className="truncate text-xs text-muted-foreground">{data.line}</span>
                )}
                <Handle type="source" position={Position.Right} className={handle} />
            </div>
        </RepeatStack>
    );
}

/** A container: a dashed frame, its tag and the state of what it holds; never a coloured frame. */
export function ContainerNode({ data, selected }: NodeProps<ContainerNodeType>) {
    return (
        <div
            className={cn(
                'size-full rounded-xl border-[1.5px] border-dashed border-muted-foreground bg-muted/50',
                selected && 'ring-2 ring-ring',
            )}
        >
            <Handle type="target" position={Position.Left} className={handle} />
            <div className="flex items-center gap-2 px-3 pt-2">
                <span className="truncate text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {data.tag}
                </span>
                {data.state && data.tone ? (
                    <StatusBadge tone={data.tone} className="ml-auto h-5 text-[11px]">
                        {data.state}
                    </StatusBadge>
                ) : null}
            </div>
            <Handle type="source" position={Position.Right} className={handle} />
        </div>
    );
}

/** A gateway: a diamond with its question above it. */
export function GatewayNode({ data, selected }: NodeProps<GatewayNodeType>) {
    return (
        <div className="relative flex size-full items-center justify-center">
            <Handle type="target" position={Position.Left} className={handle} />
            <span className="absolute bottom-full mb-1 w-32 text-center text-xs text-muted-foreground">
                {data.question}
            </span>
            <span
                className={cn(
                    'flex size-7 rotate-45 items-center justify-center rounded-sm border-2 border-muted-foreground bg-card',
                    selected && 'ring-2 ring-ring',
                )}
            >
                <span className="-rotate-45 [&_svg]:size-3">{data.mark}</span>
            </span>
            <Handle type="source" position={Position.Right} className={handle} />
        </div>
    );
}

/** A start, a thin circle, or an end, a thick one. */
export function EventNode({ data, selected }: NodeProps<EventNodeType>) {
    return (
        <span
            className={cn(
                'flex size-full rounded-full border-muted-foreground bg-card',
                data.event === 'end' ? 'border-4' : 'border-2',
                selected && 'ring-2 ring-ring',
            )}
        >
            {data.event === 'end' ? null : <Handle type="source" position={Position.Right} className={handle} />}
            {data.event === 'start' ? null : <Handle type="target" position={Position.Left} className={handle} />}
        </span>
    );
}

/** The node types of the flow layer by name; a console adds its own beside them. */
export const flowNodeTypes = {
    status: StatusNode,
    container: ContainerNode,
    gateway: GatewayNode,
    event: EventNode,
} satisfies NodeTypes;
