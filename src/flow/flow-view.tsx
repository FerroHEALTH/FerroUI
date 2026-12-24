// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Panel, ReactFlowProvider, useReactFlow, type ReactFlowInstance } from '@xyflow/react';
import { ListTreeIcon, WorkflowIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FlowCanvas, readableHeight, showStart, type FlowCanvasProps } from '@/flow/flow-canvas';
import { FlowDetailClose } from '@/flow/flow-detail-panel';
import { FlowOutline, outlineFrom, type OutlineItem } from '@/flow/flow-outline';
import { useMessages } from '@/i18n';

/**
 * The props of a flow view: the canvas's, the node the console shows as picked, whether the
 * layout landed, the outline's items in the order the console reads its graph (by default the
 * graph's nodes by place), the legend above the graph and the picked node's details.
 */
export type FlowViewProps = FlowCanvasProps & {
    selected?: string | null;
    ready?: boolean;
    outline?: readonly OutlineItem[];
    legend?: ReactNode;
    detail?: ReactNode;
};

// The picked node's details in the graph's top right corner. Closing them by their Close button
// or Escape clears the pick and moves focus back to the node; whenever the pick clears, the
// canvas returns to its starting view.
function GraphDetail({
    selected,
    onSelect,
    children,
}: Readonly<{ selected?: string | null; onSelect?: (id: string | null) => void; children?: ReactNode }>) {
    const instance = useReactFlow();
    // A mark that stays in the canvas while the details come and go, to find the canvas by.
    const mark = useRef<HTMLSpanElement>(null);
    const was = useRef(selected);
    useEffect(() => {
        if (was.current && !selected) {
            showStart(instance as ReactFlowInstance, mark.current?.closest<HTMLElement>('.react-flow'));
        }
        was.current = selected;
    }, [selected, instance]);
    const shown = Boolean(selected && children);
    const close = useCallback(() => {
        const flow = mark.current?.closest<HTMLElement>('.react-flow');
        onSelect?.(null);
        if (selected) flow?.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(selected)}"]`)?.focus();
    }, [onSelect, selected]);
    useEffect(() => {
        const flow = mark.current?.closest<HTMLElement>('.react-flow');
        if (!flow || !shown) return undefined;
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
        };
        flow.addEventListener('keydown', escape);
        return () => flow.removeEventListener('keydown', escape);
    }, [shown, close]);
    if (!selected || !children) return <span ref={mark} hidden />;
    return (
        <Panel position="top-right" className="flex max-h-[calc(100%-2rem)] w-80 max-w-[calc(100%-2rem)] flex-col">
            <span ref={mark} hidden />
            <div className="flex min-h-0 flex-col">
                <FlowDetailClose value={close}>{children}</FlowDetailClose>
            </div>
        </Panel>
    );
}

/**
 * A flow as a graph or as its outline, the reader's choice, with its legend above. Nothing is
 * picked at first and the whole graph is in view, in a box as high as a graph to read needs, from
 * 32 rem up to what the window leaves under a console's top bar; picking a node opens its details
 * over the graph's top right corner, and the pane, their Close button or Escape closes them. Below 40 rem
 * only the outline shows, since a graph that narrow cannot be read, and the details follow below
 * it. The outline lists the same nodes as the graph, in the console's order when it gives one.
 */
export function FlowView({ selected, ready = true, outline, legend, detail, ...canvas }: Readonly<FlowViewProps>) {
    const t = useMessages();
    const [view, setView] = useState<'graph' | 'list'>('graph');
    const items = useMemo(() => outline ?? outlineFrom(canvas.nodes), [outline, canvas.nodes]);
    // The console's pick is the canvas's, so closing the details clears the node's mark too.
    const nodes = useMemo(
        () =>
            selected === undefined
                ? canvas.nodes
                : canvas.nodes.map((node) =>
                      Boolean(node.selected) === (node.id === selected)
                          ? node
                          : { ...node, selected: node.id === selected },
                  ),
        [canvas.nodes, selected],
    );
    // The box's own border stands outside the canvas. An edited flow keeps one height, so the box does
    // not change size under a step the author moves.
    const height =
        canvas.mode === 'read' ? `max(32rem, min(${readableHeight(canvas.nodes) + 2}px, 100dvh - 5rem))` : undefined;
    const onSelect = canvas.onSelect;
    const closeListed = useCallback(() => onSelect?.(null), [onSelect]);
    if (!ready) return <Skeleton aria-label={t.flow.laying} className="h-80 w-full" />;
    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
                {legend}
                <ToggleGroup
                    aria-label={t.flow.view}
                    variant="outline"
                    size="sm"
                    spacing={0}
                    className="ml-auto hidden sm:flex"
                    value={[view]}
                    onValueChange={(value: string[]) => setView(value[0] === 'list' ? 'list' : 'graph')}
                >
                    <ToggleGroupItem value="graph">
                        <WorkflowIcon aria-hidden="true" />
                        {t.flow.graph}
                    </ToggleGroupItem>
                    <ToggleGroupItem value="list">
                        <ListTreeIcon aria-hidden="true" />
                        {t.flow.list}
                    </ToggleGroupItem>
                </ToggleGroup>
            </div>
            {view === 'graph' ? (
                <div
                    data-slot="flow-graph"
                    className="hidden h-[32rem] overflow-hidden rounded-xl border bg-card shadow-xs sm:block"
                    style={{ height }}
                >
                    <ReactFlowProvider>
                        <FlowCanvas {...canvas} nodes={nodes}>
                            {canvas.children}
                            <GraphDetail selected={selected} onSelect={onSelect}>
                                {detail}
                            </GraphDetail>
                        </FlowCanvas>
                    </ReactFlowProvider>
                </div>
            ) : null}
            <div className={view === 'graph' ? 'flex flex-col gap-4 sm:hidden' : 'flex flex-col gap-4'}>
                <FlowOutline label={canvas.label} items={items} selected={selected} onSelect={(id) => onSelect?.(id)} />
                {detail && selected ? <FlowDetailClose value={closeListed}>{detail}</FlowDetailClose> : null}
            </div>
        </div>
    );
}
