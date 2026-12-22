// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Handle, Position, type Node, type NodeProps, type NodeTypes } from '@xyflow/react';
import { cn } from 'cn';
import type { ReactNode } from 'react';

import type { Tone } from '@/components/status-badge';
import { StateLine } from '@/flow/state-line';

/**
 * The data of a step: its kind, its short title, and either one line or its state as a tone and
 * a word. With no kind the card has two rows: the title with the state's dot at its end, and the
 * line. `reached: false` draws a step that is planned or that no run has reached.
 */
export type StatusNodeData = {
    kind?: string;
    title: string;
    line?: string;
    tone?: Tone;
    state?: string;
    reached?: boolean;
    badges?: ReactNode;
    repeat?: string;
};

/** The data of a container: its tag, such as "Parallel group · all", and the state of what it holds. */
export type ContainerNodeData = { tag: string; tone?: Tone; state?: string };

/** The data of a gateway: the question it asks, drawn above the diamond, and the tone of its outcome. */
export type GatewayNodeData = { question: string; mark?: ReactNode; tone?: Tone };

/** The data of a start or an end. */
export type EventNodeData = { event: 'start' | 'end' };

/** The data of a lane: the name of the performer whose steps lie in it. */
export type LaneNodeData = { lane: string };

/** A step node. */
export type StatusNodeType = Node<StatusNodeData, 'status'>;

/** A container node. */
export type ContainerNodeType = Node<ContainerNodeData, 'container'>;

/** A gateway node. */
export type GatewayNodeType = Node<GatewayNodeData, 'gateway'>;

/** A start or end node. */
export type EventNodeType = Node<EventNodeData, 'event'>;

/** A lane node, which the layout places behind its steps. */
export type LaneNodeType = Node<LaneNodeData, 'lane'>;

/** The data of a column's heading: the words drawn above it. */
export type HeadingNodeData = { heading: string };

/** A column's heading, which the `columns` layout places above the column. */
export type HeadingNodeType = Node<HeadingNodeData, 'heading'>;

const handle = '!size-2 !border !border-muted-foreground !bg-card';

/**
 * The height of a step card: three rows with a kind, two without. Each is the rows' line heights,
 * the 2 px between them, the padding and a picked card's 2 px border, so the text never runs out.
 */
export const statusNodeHeight = { full: 72, short: 56 } as const;

const dot: Record<Tone, string> = {
    ok: 'bg-ok',
    warn: 'bg-warn',
    bad: 'bg-bad',
    info: 'bg-info',
    neutral: 'bg-neutral',
};

/** The look of a picked node: the accent border and a soft ring of it. */
export const pickedNode = 'border-2 border-primary ring-[3px] ring-primary/20';

const gatewayBorder: Record<Tone, string> = {
    ok: 'border-ok',
    warn: 'border-warn',
    bad: 'border-bad',
    info: 'border-info',
    neutral: 'border-muted-foreground',
};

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
                className="absolute inset-0 translate-x-2 -translate-y-2 rounded-[10px] border bg-card"
            />
            <span
                aria-hidden="true"
                className="absolute inset-0 translate-x-1 -translate-y-1 rounded-[10px] border bg-card"
            />
            <div className="relative size-full">{children}</div>
            <span className="absolute -top-3 right-0 rounded-sm border bg-card px-1 text-[11px] text-muted-foreground">
                {repeat}
            </span>
        </div>
    );
}

// The handles beyond the drawn pair, for an edge a layout sends in or out by another side: a
// target and a source on every side, each named by its side and drawn with no dot.
const sides = [Position.Top, Position.Right, Position.Bottom, Position.Left] as const;

function SideHandles() {
    return (
        <>
            {sides.map((side) =>
                side === Position.Left ? null : (
                    <Handle
                        key={`target-${side}`}
                        id={side}
                        type="target"
                        position={side}
                        isConnectable={false}
                        className={`${handle} opacity-0`}
                    />
                ),
            )}
            {sides.map((side) =>
                side === Position.Right ? null : (
                    <Handle
                        key={`source-${side}`}
                        id={side}
                        type="source"
                        position={side}
                        isConnectable={false}
                        className={`${handle} opacity-0`}
                    />
                ),
            )}
        </>
    );
}

/**
 * A step: its kind in small capitals, its title, then its state as a dot and a word or one line.
 * A step not reached is dashed and faded; the picked one takes the accent. It takes an edge on any
 * side: by default in at the left and out at the right, and by the handle named `top`, `right`,
 * `bottom` or `left` on that side.
 */
export function StatusNode({ data, selected }: NodeProps<StatusNodeType>) {
    const unreached = data.reached === false;
    return (
        <RepeatStack repeat={data.repeat}>
            <div
                data-reached={unreached ? 'false' : undefined}
                className={cn(
                    'flex size-full min-w-0 flex-col justify-center gap-0.5 overflow-hidden rounded-[10px] border bg-card px-3 py-2 text-left text-card-foreground shadow-xs',
                    unreached && 'border-dashed border-muted-foreground opacity-70',
                    selected && pickedNode,
                )}
            >
                <Handle id="left" type="target" position={Position.Left} className={handle} />
                {data.kind === undefined ? null : (
                    <span className="flex min-w-0 items-center gap-2">
                        <span
                            title={data.kind}
                            className="min-w-0 truncate text-[11px] leading-3.5 font-semibold tracking-wider text-muted-foreground uppercase"
                        >
                            {data.kind}
                        </span>
                        {data.badges ? <span className="ml-auto flex flex-none gap-1">{data.badges}</span> : null}
                    </span>
                )}
                <span className="flex min-w-0 items-center gap-2">
                    <span title={data.title} className="min-w-0 truncate text-[13px] leading-[18px] font-semibold">
                        {data.title}
                    </span>
                    {data.kind === undefined && data.tone && !unreached ? (
                        <span
                            aria-hidden="true"
                            className={cn('ml-auto size-2 flex-none rounded-full', dot[data.tone])}
                        />
                    ) : null}
                </span>
                {data.state && data.kind !== undefined ? (
                    <StateLine tone={unreached ? undefined : data.tone}>{data.state}</StateLine>
                ) : (
                    <span
                        title={data.state ?? data.line}
                        className="min-w-0 truncate text-xs leading-4 text-muted-foreground"
                    >
                        {data.state ?? data.line}
                    </span>
                )}
                <Handle id="right" type="source" position={Position.Right} className={handle} />
                <SideHandles />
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
                selected && pickedNode,
            )}
        >
            <Handle type="target" position={Position.Left} className={handle} />
            <div className="flex items-center gap-2 px-3 pt-2">
                <span className="truncate text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {data.tag}
                </span>
                {data.state ? (
                    <StateLine tone={data.tone} className="ml-auto">
                        {data.state}
                    </StateLine>
                ) : null}
            </div>
            <Handle type="source" position={Position.Right} className={handle} />
        </div>
    );
}

/** A gateway: a diamond with its question above it, its border in the tone of the branch taken. */
export function GatewayNode({ data, selected }: NodeProps<GatewayNodeType>) {
    return (
        <div className="relative flex size-full items-center justify-center">
            <Handle type="target" position={Position.Left} className={handle} />
            <span className="absolute bottom-full mb-1 w-32 text-center text-xs text-muted-foreground">
                {data.question}
            </span>
            <span
                className={cn(
                    'flex size-7 rotate-45 items-center justify-center rounded-sm border-[1.5px] bg-card',
                    gatewayBorder[data.tone ?? 'neutral'],
                    selected && pickedNode,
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
                selected && 'ring-[3px] ring-primary/20',
            )}
        >
            {data.event === 'end' ? null : <Handle type="source" position={Position.Right} className={handle} />}
            {data.event === 'start' ? null : <Handle type="target" position={Position.Left} className={handle} />}
        </span>
    );
}

/** A lane: a band across the graph with its performer's name in small capitals, a rule below it. */
export function LaneNode({ data }: NodeProps<LaneNodeType>) {
    return (
        <div className="pointer-events-none size-full border-b">
            <span className="block px-2.5 pt-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {data.lane}
            </span>
        </div>
    );
}

/** A column's heading in small capitals, drawn above its first node and never picked. */
export function HeadingNode({ data }: NodeProps<HeadingNodeType>) {
    return (
        <span className="pointer-events-none block truncate text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {data.heading}
        </span>
    );
}

/** The node types of the flow layer by name; a console adds its own beside them. */
export const flowNodeTypes = {
    status: StatusNode,
    container: ContainerNode,
    gateway: GatewayNode,
    event: EventNode,
    lane: LaneNode,
    heading: HeadingNode,
} satisfies NodeTypes;
