// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ReactFlowProvider } from '@xyflow/react';
import { ListTreeIcon, WorkflowIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FlowCanvas, type FlowCanvasProps } from '@/flow/flow-canvas';
import { FlowOutline, outlineFrom } from '@/flow/flow-outline';
import { useMessages } from '@/i18n';

/** The props of a flow view: the canvas's, the node the console shows as picked, and whether the layout landed. */
export type FlowViewProps = FlowCanvasProps & { selected?: string | null; ready?: boolean };

/**
 * A flow as a graph or as its outline, the reader's choice; below 40 rem only the outline, since
 * a graph that narrow cannot be read. The outline lists the same nodes as the graph.
 */
export function FlowView({ selected, ready = true, ...canvas }: Readonly<FlowViewProps>) {
    const t = useMessages();
    const [view, setView] = useState<'graph' | 'list'>('graph');
    const items = useMemo(() => outlineFrom(canvas.nodes), [canvas.nodes]);
    const outline = (
        <FlowOutline label={canvas.label} items={items} selected={selected} onSelect={(id) => canvas.onSelect?.(id)} />
    );
    if (!ready) return <Skeleton aria-label={t.flow.laying} className="h-80 w-full" />;
    return (
        <div className="flex flex-col gap-2">
            <ToggleGroup
                aria-label={t.flow.view}
                variant="outline"
                size="sm"
                spacing={0}
                className="hidden self-end sm:flex"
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
            {view === 'graph' ? (
                <div className="hidden h-[32rem] overflow-hidden rounded-lg border bg-card sm:block">
                    <ReactFlowProvider>
                        <FlowCanvas {...canvas} />
                    </ReactFlowProvider>
                </div>
            ) : null}
            <div className={view === 'graph' ? 'sm:hidden' : undefined}>{outline}</div>
        </div>
    );
}
