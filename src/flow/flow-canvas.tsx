// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    Background,
    BackgroundVariant,
    Controls,
    MarkerType,
    MiniMap,
    ReactFlow,
    getViewportForBounds,
    type Edge,
    type EdgeTypes,
    type Node,
    type NodeTypes,
    type OnConnect,
    type OnEdgesChange,
    type OnNodesChange,
    type ReactFlowInstance,
    type Rect,
    type Viewport,
} from '@xyflow/react';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import { flowEdgeTypes } from '@/flow/edges';
import { isScenery } from '@/flow/layout';
import { flowNodeTypes } from '@/flow/nodes';
import { useMessages } from '@/i18n';

/** Whether the reader looks at the flow or changes it. */
export type FlowMode = 'read' | 'edit';

/**
 * How the canvas fits a graph: a margin of 24 pixels on every side, room for the connection points
 * that stand out of a node, and never above the graph's own size.
 */
export const flowFit = { padding: '24px', maxZoom: 1 } as const;

/** The least zoom a canvas starts at, so a card's 13 px title still reads at about 11 px. */
export const readableZoom = 0.85;

// The space above the top row when a graph opens at the readable zoom, the same as the fit's margin.
const startMargin = 24;

// The space between an overlay and the graph laid out beside it.
const overlayGap = 16;

/** The room the overlays take from a canvas's left and right edges, in pixels. */
export type FlowInsets = { left: number; right: number };

/**
 * The room a canvas's overlays take: the controls on the left, the minimap and an open details
 * panel on the right, each with a 16 px gap, and never under the fit's 24 px margin.
 */
export function overlayInsets(canvas: HTMLElement): FlowInsets {
    const box = canvas.getBoundingClientRect();
    const insets = { left: startMargin, right: startMargin };
    for (const panel of canvas.querySelectorAll<HTMLElement>('.react-flow__panel:not(.react-flow__attribution)')) {
        const taken = panel.getBoundingClientRect();
        if (taken.width === 0) continue;
        if (panel.classList.contains('left')) {
            insets.left = Math.max(insets.left, taken.right - box.left + overlayGap);
        } else if (panel.classList.contains('right')) {
            insets.right = Math.max(insets.right, box.right - taken.left + overlayGap);
        }
    }
    return insets;
}

/** The fit options that lay a graph out in the room the overlays leave. */
export function fitInside(insets: FlowInsets) {
    return {
        padding: {
            top: `${startMargin}px`,
            bottom: `${startMargin}px`,
            left: `${insets.left}px`,
            right: `${insets.right}px`,
        },
        maxZoom: flowFit.maxZoom,
    } as const;
}

/**
 * The view a canvas starts at, inside the room its overlays leave: the whole graph fitted when it
 * fits at `readableZoom` or more, else that zoom with the graph's top row 24 px below the top edge,
 * centred across when it fits the room's width and on `anchor` when it does not, so the text stays
 * readable, the reader starts where the flow starts and pans down to the rest.
 */
export function startingViewport(
    bounds: Rect,
    anchor: Rect | undefined,
    width: number,
    height: number,
    insets: FlowInsets = { left: startMargin, right: startMargin },
): Viewport {
    const fit = fitInside(insets);
    const fitted = getViewportForBounds(bounds, width, height, 0.25, fit.maxZoom, fit.padding);
    if (fitted.zoom >= readableZoom || anchor === undefined) return fitted;
    const room = width - insets.left - insets.right;
    const across = bounds.width * readableZoom <= room ? bounds : anchor;
    return {
        x: insets.left + room / 2 - (across.x + across.width / 2) * readableZoom,
        y: startMargin - bounds.y * readableZoom,
        zoom: readableZoom,
    };
}

/**
 * The height a canvas needs to open with the whole of a laid-out graph in view at `readableZoom`,
 * its margins included, where its width allows that zoom.
 */
export function readableHeight(nodes: readonly Node[]): number {
    const laid = nodes.filter((node) => !node.parentId);
    if (laid.length === 0) return 0;
    const top = Math.min(...laid.map((node) => node.position.y));
    const foot = Math.max(...laid.map((node) => node.position.y + (node.height ?? 0)));
    return Math.ceil((foot - top) * readableZoom) + 2 * startMargin;
}

/**
 * Moves a canvas to its starting view: the graph's top-level nodes fitted, or at the readable zoom
 * from the graph's top, centred across on the node nearest its middle, such as the `columns` gateway.
 */
export function showStart(flow: ReactFlowInstance, element: HTMLElement | null | undefined) {
    // The column headings count toward the top edge, never as the anchor.
    const all = flow.getNodes().filter((node) => !node.parentId);
    const nodes = all.filter((node) => !isScenery(node));
    if (!element || nodes.length === 0) return;
    const bounds = flow.getNodesBounds(all);
    const middle = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const boxes = nodes.map((node) => flow.getNodesBounds([node]));
    const distance = (box: Rect) => Math.hypot(box.x + box.width / 2 - middle.x, box.y + box.height / 2 - middle.y);
    const anchor = boxes.reduce<Rect | undefined>(
        (best, box) => (best === undefined || distance(box) < distance(best) ? box : best),
        undefined,
    );
    void flow.setViewport(
        startingViewport(bounds, anchor, element.clientWidth, element.clientHeight, overlayInsets(element)),
    );
}

/** The props of the canvas: the laid-out graph, what it may do, and the console's own types. */
export type FlowCanvasProps = {
    label: string;
    nodes: Node[];
    edges: Edge[];
    mode: FlowMode;
    nodeTypes?: NodeTypes;
    edgeTypes?: EdgeTypes;
    onSelect?: (id: string | null) => void;
    onNodesChange?: OnNodesChange;
    onEdgesChange?: OnEdgesChange;
    onConnect?: OnConnect;
    children?: ReactNode;
};

/**
 * One flow on React Flow in the family theme: left to right, dots behind, the zoom controls, the
 * minimap and the attribution. In `read` mode nothing moves; in `edit`
 * mode the console owns the changes through the `on*Change` and `onConnect` callbacks.
 */
export function FlowCanvas({
    label,
    nodes,
    edges,
    mode,
    nodeTypes,
    edgeTypes,
    onSelect,
    onNodesChange,
    onEdgesChange,
    onConnect,
    children,
}: Readonly<FlowCanvasProps>) {
    const t = useMessages();
    const figure = useRef<HTMLElement>(null);
    const instance = useRef<ReactFlowInstance>(undefined);
    const editing = mode === 'edit';
    const allNodeTypes = useMemo(() => ({ ...flowNodeTypes, ...nodeTypes }), [nodeTypes]);
    const allEdgeTypes = useMemo(() => ({ ...flowEdgeTypes, ...edgeTypes }), [edgeTypes]);
    // The canvas keeps the pick itself, so a canvas whose console takes no node changes still
    // marks and reports it; a console that changes which nodes it marks selected sets the pick.
    const markedKey = nodes
        .filter((node) => node.selected)
        .map((node) => node.id)
        .join('\n');
    const [pick, setPick] = useState<{ from: string; ids: ReadonlySet<string> }>();
    const picked = useMemo(
        () => (pick?.from === markedKey ? pick.ids : new Set(markedKey ? markedKey.split('\n') : [])),
        [pick, markedKey],
    );
    const shown = useMemo(
        () =>
            nodes.map((node) =>
                Boolean(node.selected) === picked.has(node.id) ? node : { ...node, selected: picked.has(node.id) },
            ),
        [nodes, picked],
    );
    const changeNodes = useCallback<OnNodesChange>(
        (changes) => {
            const ids = changes
                .applyTo(shown)
                .filter((node) => node.selected)
                .map((node) => node.id);
            setPick({ from: markedKey, ids: new Set(ids) });
            onNodesChange?.(changes);
        },
        [shown, markedKey, onNodesChange],
    );
    const ariaLabelConfig = useMemo(
        () => ({
            'node.a11yDescription.default': editing ? t.flow.nodeEdit : t.flow.nodeRead,
            'node.a11yDescription.keyboardDisabled': t.flow.nodeRead,
            'node.a11yDescription.ariaLiveMessage': ({
                direction,
                x,
                y,
            }: {
                direction: string;
                x: number;
                y: number;
            }) => t.flow.moved(direction, x, y),
            'edge.a11yDescription.default': t.flow.edge,
            'controls.ariaLabel': t.flow.controls,
            'controls.zoomIn.ariaLabel': t.flow.zoomIn,
            'controls.zoomOut.ariaLabel': t.flow.zoomOut,
            'controls.fitView.ariaLabel': t.flow.fitView,
            'controls.interactive.ariaLabel': t.flow.lock,
            'minimap.ariaLabel': t.flow.minimap,
            'handle.ariaLabel': t.flow.handle,
        }),
        [editing, t],
    );
    return (
        <figure ref={figure} aria-label={label} className="ferrohealth-flow m-0 size-full min-h-80">
            <ReactFlow
                nodes={shown}
                edges={edges}
                nodeTypes={allNodeTypes}
                edgeTypes={allEdgeTypes}
                defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 } }}
                nodesDraggable={editing}
                nodesConnectable={editing}
                edgesReconnectable={editing}
                deleteKeyCode={editing ? ['Backspace', 'Delete'] : null}
                elementsSelectable
                nodesFocusable
                edgesFocusable
                onNodesChange={changeNodes}
                onEdgesChange={onEdgesChange}
                onConnect={editing ? onConnect : undefined}
                onSelectionChange={({ nodes: chosen }) => onSelect?.(chosen[0]?.id ?? null)}
                onPaneClick={() => onSelect?.(null)}
                ariaLabelConfig={ariaLabelConfig}
                onInit={(flow) => {
                    instance.current = flow as ReactFlowInstance;
                    showStart(instance.current, figure.current);
                }}
                minZoom={0.25}
            >
                <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
                <Controls
                    fitViewOptions={flowFit}
                    onFitView={() => {
                        // Fit view lays the graph out in the room the overlays leave, as the opening view does.
                        if (figure.current) void instance.current?.fitView(fitInside(overlayInsets(figure.current)));
                    }}
                    showInteractive={editing}
                    position="bottom-left"
                />
                <MiniMap
                    pannable
                    zoomable
                    position="bottom-right"
                    style={{ width: 132, height: 84 }}
                    nodeClassName={(node) => node.type ?? ''}
                />
                {children}
            </ReactFlow>
        </figure>
    );
}
