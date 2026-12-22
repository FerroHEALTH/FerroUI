// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ReactFlowProvider } from '@xyflow/react';
import { ListTreeIcon, WorkflowIcon } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FlowCanvas, type FlowCanvasProps } from '@/flow/flow-canvas';
import { FlowOutline, outlineFrom, type OutlineItem } from '@/flow/flow-outline';
import { useMessages } from '@/i18n';

/**
 * The props of a flow view: the canvas's, the node the console shows as picked, whether the
 * layout landed, the outline's items in the order the console reads its graph (by default the
 * graph's nodes by place), the legend above the graph and the picked node's details beside it.
 */
export type FlowViewProps = FlowCanvasProps & {
    selected?: string | null;
    ready?: boolean;
    outline?: readonly OutlineItem[];
    legend?: ReactNode;
    detail?: ReactNode;
};

/**
 * A flow as a graph or as its outline, the reader's choice, with its legend above and the picked
 * node's details beside it. Below 40 rem only the outline shows, since a graph that narrow cannot
 * be read, and the details follow below it. The outline lists the same nodes as the graph, in the
 * console's order when it gives one.
 */
export function FlowView({ selected, ready = true, outline, legend, detail, ...canvas }: Readonly<FlowViewProps>) {
    const t = useMessages();
    const [view, setView] = useState<'graph' | 'list'>('graph');
    const items = useMemo(() => outline ?? outlineFrom(canvas.nodes), [outline, canvas.nodes]);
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
            <div className="flex flex-wrap items-stretch gap-4">
                <div className="flex min-w-0 flex-[3_1_600px] flex-col">
                    {view === 'graph' ? (
                        <div className="hidden h-[32rem] overflow-hidden rounded-xl border bg-card shadow-xs sm:block">
                            <ReactFlowProvider>
                                <FlowCanvas {...canvas} />
                            </ReactFlowProvider>
                        </div>
                    ) : null}
                    <div className={view === 'graph' ? 'sm:hidden' : undefined}>
                        <FlowOutline
                            label={canvas.label}
                            items={items}
                            selected={selected}
                            onSelect={(id) => canvas.onSelect?.(id)}
                        />
                    </div>
                </div>
                {detail ? <div className="flex min-w-0 flex-[1_1_280px] flex-col">{detail}</div> : null}
            </div>
        </div>
    );
}
