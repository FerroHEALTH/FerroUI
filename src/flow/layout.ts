// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Edge, Node } from '@xyflow/react';
import ELK, { type ElkNode, type LayoutOptions } from 'elkjs/lib/elk.bundled.js';
import { useEffect, useMemo, useState } from 'react';

/** The size every node of one kind takes, so a graph reads as a grid: wide enough for a short label. */
export const nodeSize = { width: 156, height: 68 } as const;

// The space between two nodes of one column, and between two rows of a lane.
const rowGap = 20;

// The least space between two columns, and the room an edge's word keeps from the nodes on each side.
const columnGap = 40;
const labelClearance = 16;

// The width of an edge's word as `Word` draws it, 12 px text with 4 px on each side: 7 px a
// character is wider than the sans faces' average at that size, so the estimate never clips.
function labelWidth(label: string): number {
    return label.length * 7 + 8;
}

/**
 * One node as the console describes it. `label` is its accessible name, read by a screen reader
 * and listed by the outline; `type` names one of the canvas's node types; `parentId` puts it in a
 * container; `partition` places it left (0), centre (1) or right (2) in the `hub` preset; `place`
 * places it in the `columns` preset; `lane` puts a top-level node in one of the graph's lanes.
 */
export type FlowNodeSpec<Data extends Record<string, unknown> = Record<string, unknown>> = {
    id: string;
    type: string;
    label: string;
    data: Data;
    parentId?: string;
    width?: number;
    height?: number;
    partition?: number;
    place?: ColumnPlace;
    lane?: string;
};

/**
 * One edge as the console describes it. `label` is the word it draws, such as a branch's answer or
 * a mapping's relationship, which the layout makes room for and which names the edge for a screen
 * reader; `ariaLabel` names it instead when the reader needs more than the word.
 */
export type FlowEdgeSpec<Data extends Record<string, unknown> = Record<string, unknown>> = {
    id: string;
    source: string;
    target: string;
    type?: string;
    label?: string;
    ariaLabel?: string;
    data?: Data;
};

/**
 * Where a node lies in the `columns` preset: in the row on top, in the centre column below it, or
 * in the column on its left or its right. A node with no place lies in the centre.
 */
export type ColumnPlace = 'top' | 'centre' | 'left' | 'right';

/** The side of a node an edge leaves or enters by, which names the node's handle on that side. */
export type Side = 'top' | 'right' | 'bottom' | 'left';

/** One lane of a graph, such as a performer's: its id and the name drawn on its band. */
export type FlowLane = { id: string; label: string };

/**
 * A graph to lay out: its nodes, parents before children, and its edges. With `lanes`, each lane
 * is a band across the graph, in the order given, holding the top-level nodes that name it; a
 * top-level node that names no lane lies in the first. With `headings`, the `columns` preset draws
 * the words above its left and its right column.
 */
export type FlowGraph = {
    nodes: readonly FlowNodeSpec[];
    edges: readonly FlowEdgeSpec[];
    lanes?: readonly FlowLane[];
    headings?: { left?: string; right?: string };
};

/**
 * How a graph is laid out: left to right, `pipeline` for a chain of steps, `nested` for a plan
 * whose containers hold their steps and `hub` for one centre between two mirrored sides; top to
 * bottom, `columns` for a row above one centre with a column on each side of it.
 */
export type LayoutPreset = 'pipeline' | 'nested' | 'hub' | 'columns';

/** A laid-out graph, ready for the canvas; `ready` is false until the first layout lands. */
export type FlowLayout = { nodes: Node[]; edges: Edge[]; ready: boolean; error?: Error };

const spacing: LayoutOptions = {
    'elk.algorithm': 'layered',
    'elk.direction': 'RIGHT',
    'elk.spacing.nodeNode': String(rowGap),
    'elk.layered.spacing.nodeNodeBetweenLayers': String(columnGap),
    'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
};

/** The presets ELK lays out; `columns` has a fixed shape and needs no search. */
export type ElkPreset = Exclude<LayoutPreset, 'columns'>;

/** The ELK options of each preset ELK lays out (the ELK layered algorithm's own option names). */
export const presets: Record<ElkPreset, LayoutOptions> = {
    pipeline: { ...spacing },
    nested: {
        ...spacing,
        'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
        'elk.edgeRouting': 'ORTHOGONAL',
        'elk.padding': '[top=40,left=16,bottom=16,right=16]',
    },
    hub: { ...spacing, 'elk.partitioning.activate': 'true', 'elk.spacing.nodeNode': '16' },
};

/** A node's place and size, relative to its container. */
export type Box = { x: number; y: number; width: number; height: number };

// The part of a graph its layout depends on; a change of data alone keeps the layout.
function shapeKey(graph: FlowGraph, preset: LayoutPreset): string {
    return JSON.stringify([
        preset,
        graph.nodes.map((node) => [node.id, node.parentId, node.width, node.height, node.partition, node.place]),
        graph.edges.map((edge) => [edge.id, edge.source, edge.target, edge.label]),
        graph.headings?.left !== undefined,
        graph.headings?.right !== undefined,
    ]);
}

// The space between two columns of at least `least`, wide enough that the widest word on the
// graph's edges sits whole between the two nodes it joins.
function wordGap(graph: FlowGraph, least: number): number {
    const longest = Math.max(0, ...graph.edges.map((edge) => (edge.label ? labelWidth(edge.label) : 0)));
    return Math.max(least, longest + 2 * labelClearance);
}

function elkTree(graph: FlowGraph, preset: ElkPreset): ElkNode {
    const options: LayoutOptions = {
        ...presets[preset],
        'elk.layered.spacing.nodeNodeBetweenLayers': String(wordGap(graph, columnGap)),
    };
    const children = new Map<string | undefined, FlowNodeSpec[]>();
    for (const node of graph.nodes) {
        const siblings = children.get(node.parentId) ?? [];
        siblings.push(node);
        children.set(node.parentId, siblings);
    }
    const toElk = (node: FlowNodeSpec): ElkNode => {
        const inner = children.get(node.id);
        const layoutOptions: LayoutOptions = {
            ...(inner ? options : {}),
            ...(node.partition === undefined ? {} : { 'elk.partitioning.partition': String(node.partition) }),
        };
        return inner
            ? { id: node.id, layoutOptions, children: inner.map(toElk) }
            : {
                  id: node.id,
                  layoutOptions,
                  width: node.width ?? nodeSize.width,
                  height: node.height ?? nodeSize.height,
              };
    };
    return {
        id: 'root',
        layoutOptions: options,
        children: (children.get(undefined) ?? []).map(toElk),
        edges: graph.edges.map((edge) => ({ id: edge.id, sources: [edge.source], targets: [edge.target] })),
    };
}

function boxes(node: ElkNode, into: Map<string, Box>) {
    for (const child of node.children ?? []) {
        into.set(child.id, { x: child.x ?? 0, y: child.y ?? 0, width: child.width ?? 0, height: child.height ?? 0 });
        boxes(child, into);
    }
    return into;
}

const elk = new ELK();
const cache = new Map<string, Promise<Map<string, Box>>>();
const cacheSize = 32;

/**
 * Lays a graph out with ELK and answers each node's box, relative to its container as React Flow
 * places a child. Layouts are kept by the graph's shape, so drawing the same graph again is free.
 *
 * # Errors
 *
 * Rejects when ELK refuses the graph, such as an edge to a node it does not hold.
 */
export function layoutGraph(graph: FlowGraph, preset: LayoutPreset): Promise<Map<string, Box>> {
    if (preset === 'columns') return Promise.resolve(columnBoxes(graph));
    const key = shapeKey(graph, preset);
    const known = cache.get(key);
    if (known) return known;
    const next = elk.layout(elkTree(graph, preset)).then((laid) => boxes(laid, new Map()));
    next.catch(() => cache.delete(key));
    cache.set(key, next);
    if (cache.size > cacheSize) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
    }
    return next;
}

// The room above a lane's nodes for its name, and the room around them.
const laneHead = 28;
const lanePad = 16;

type Member = { id: string; lane: string; box: Box };

// A lane's nodes from the top of the lane, the empty rows between them closed: a gap no node
// spans shrinks to the spacing between nodes, so the order stays and no two nodes come to overlap.
function stacked(members: readonly Member[]): { rows: Member[]; height: number } {
    const sorted = members.toSorted((a, b) => a.box.y - b.box.y);
    let shift = sorted[0]?.box.y ?? 0;
    let bottom = 0;
    const rows = sorted.map((member) => {
        const free = member.box.y - shift - (bottom + rowGap);
        if (free > 0) shift += free;
        const y = member.box.y - shift;
        bottom = Math.max(bottom, y + member.box.height);
        return { ...member, box: { ...member.box, y } };
    });
    return { rows, height: bottom };
}

// Moves each top-level node into its lane's band, keeping the places ELK gave within the lane,
// and answers the bands as lane nodes to draw behind the graph.
function inLanes(graph: FlowGraph, laid: Map<string, Box>): { moved: Map<string, Box>; bands: Node[] } {
    const lanes = graph.lanes ?? [];
    const first = lanes[0];
    if (first === undefined) return { moved: laid, bands: [] };
    const top = graph.nodes.flatMap((node) => {
        const box = laid.get(node.id);
        return box && node.parentId === undefined ? [{ id: node.id, lane: node.lane ?? first.id, box }] : [];
    });
    const width = Math.max(0, ...top.map(({ box }) => box.x + box.width)) + lanePad;
    const moved = new Map(laid);
    let cursor = 0;
    const bands = lanes.map((lane): Node => {
        const { rows, height: inner } = stacked(top.filter((member) => member.lane === lane.id));
        for (const { id, box } of rows) moved.set(id, { ...box, y: box.y + cursor + laneHead + lanePad });
        const height = inner + laneHead + 2 * lanePad;
        const y = cursor;
        cursor += height;
        return {
            id: `lane:${lane.id}`,
            type: 'lane',
            data: { lane: lane.label },
            position: { x: 0, y },
            width,
            height,
            zIndex: -2,
            selectable: false,
            focusable: false,
            draggable: false,
        };
    });
    return { moved, bands };
}

// The `columns` preset's spacing: between two nodes of the top row, from the top row down to the
// centre, from a side column to the centre, from the centre down to the side columns, and the
// height of a column's heading with the space below it.
const topGap = 24;
const topDrop = 68;
const sideGap = 64;
const sideDrop = 40;
const headingHeight = 16;
const headingGap = 8;

// The width of a heading's words as `HeadingNode` draws them, 11 px capitals spaced wider: 9 px a
// character is wider than their average, so the estimate never cuts a word.
function headingWidth(text: string): number {
    return text.length * 9;
}

const columnOrder: Record<ColumnPlace, number> = { left: 0, top: 1, centre: 1, right: 2 };

// The boxes of one column's nodes stacked from `y` down, each at `x`.
function stack(nodes: readonly FlowNodeSpec[], x: number, y: number, into: Map<string, Box>) {
    let cursor = y;
    for (const node of nodes) {
        const height = node.height ?? nodeSize.height;
        into.set(node.id, { x, y: cursor, width: node.width ?? nodeSize.width, height });
        cursor += height + rowGap;
    }
}

// The width of the widest node and the height of the tallest, 0 for none.
function widest(nodes: readonly FlowNodeSpec[]): number {
    return Math.max(0, ...nodes.map((node) => node.width ?? nodeSize.width));
}

function tallest(nodes: readonly FlowNodeSpec[]): number {
    return Math.max(0, ...nodes.map((node) => node.height ?? nodeSize.height));
}

/**
 * The boxes of the `columns` preset: the top row centred over the centre column, the centre column
 * below it, and the left and right columns below the centre, each in the order of the graph's
 * nodes. The gap beside the centre fits the widest word on an edge.
 */
function columnBoxes(graph: FlowGraph): Map<string, Box> {
    const at = (place: ColumnPlace) => graph.nodes.filter((node) => (node.place ?? 'centre') === place);
    const top = at('top');
    const centre = at('centre');
    const left = at('left');
    const right = at('right');
    const gap = wordGap(graph, sideGap);
    const centreX = left.length > 0 ? widest(left) + gap : 0;
    const centreWidth = widest(centre);
    const rightX = centreX + centreWidth + gap;
    const centreY = top.length > 0 ? tallest(top) + topDrop : 0;
    const centreHeight = centre.reduce((sum, node) => sum + (node.height ?? nodeSize.height) + rowGap, -rowGap);
    const headed = graph.headings?.left !== undefined || graph.headings?.right !== undefined;
    const sideY = centreY + Math.max(0, centreHeight) + sideDrop + (headed ? headingHeight + headingGap : 0);
    const rowWidth = top.reduce((sum, node) => sum + (node.width ?? nodeSize.width) + topGap, -topGap);
    const rowX = centreX + centreWidth / 2 - rowWidth / 2;
    const found = new Map<string, Box>();
    let cursor = rowX;
    for (const node of top) {
        const width = node.width ?? nodeSize.width;
        found.set(node.id, { x: cursor, y: 0, width, height: node.height ?? nodeSize.height });
        cursor += width + topGap;
    }
    stack(centre, centreX, centreY, found);
    stack(left, centreX - gap - widest(left), sideY, found);
    stack(right, rightX, sideY, found);
    // A top row wider than the columns below it moves them right, so no box lies left of zero.
    const shift = Math.max(0, -Math.min(0, ...[...found.values()].map((box) => box.x)));
    return new Map([...found].map(([id, box]) => [id, { ...box, x: box.x + shift }]));
}

/** The headings above the `columns` preset's side columns, each over the first node of its column. */
function columnHeadings(graph: FlowGraph, laid: ReadonlyMap<string, Box>): Node[] {
    return (['left', 'right'] as const).flatMap((side): Node[] => {
        const text = graph.headings?.[side];
        const first = graph.nodes.find((node) => node.place === side);
        const box = first ? laid.get(first.id) : undefined;
        if (text === undefined || box === undefined) return [];
        return [
            {
                id: `heading:${side}`,
                type: 'heading',
                data: { heading: text },
                position: { x: box.x, y: box.y - headingHeight - headingGap },
                width: Math.max(box.width, headingWidth(text)),
                height: headingHeight,
                selectable: false,
                focusable: false,
                draggable: false,
            },
        ];
    });
}

/**
 * The handles an edge between two placed nodes takes: down from the top row, sideways between two
 * columns, down within one column. No handle is named when either end has no place.
 */
function facingSides(
    from: ColumnPlace | undefined,
    to: ColumnPlace | undefined,
): { sourceHandle: Side; targetHandle: Side } | Record<string, never> {
    if (from === undefined || to === undefined) return {};
    if (from === 'top' && to !== 'top') return { sourceHandle: 'bottom', targetHandle: 'top' };
    if (to === 'top' && from !== 'top') return { sourceHandle: 'top', targetHandle: 'bottom' };
    const step = columnOrder[to] - columnOrder[from];
    if (step < 0) return { sourceHandle: 'left', targetHandle: 'right' };
    if (step > 0 || from === 'top') return { sourceHandle: 'right', targetHandle: 'left' };
    return { sourceHandle: 'bottom', targetHandle: 'top' };
}

/**
 * Whether a canvas node is scenery, a lane's band behind the graph or a column's heading: drawn,
 * never picked, and listed by no outline.
 */
export function isScenery(node: Node): boolean {
    return node.type === 'lane' || node.type === 'heading';
}

/**
 * The canvas's nodes and edges for a graph and its boxes, the lanes' bands and the columns'
 * headings first. An edge between two placed nodes leaves and enters by the sides facing each other.
 */
export function placed(graph: FlowGraph, laid: Map<string, Box>): { nodes: Node[]; edges: Edge[] } {
    const parents = new Set(graph.nodes.flatMap((node) => (node.parentId ? [node.parentId] : [])));
    const places = new Map(graph.nodes.flatMap((node) => (node.place ? [[node.id, node.place] as const] : [])));
    const { moved, bands } = inLanes(graph, laid);
    return {
        nodes: [
            ...bands,
            ...columnHeadings(graph, moved),
            ...graph.nodes.map((node) => {
                const box = moved.get(node.id) ?? { x: 0, y: 0, width: nodeSize.width, height: nodeSize.height };
                return {
                    id: node.id,
                    type: node.type,
                    data: node.data,
                    ariaLabel: node.label,
                    position: { x: box.x, y: box.y },
                    width: box.width,
                    height: box.height,
                    ...(node.parentId ? { parentId: node.parentId, extent: 'parent' as const } : {}),
                    ...(parents.has(node.id) ? { zIndex: -1 } : {}),
                };
            }),
        ],
        edges: graph.edges.map((edge) => {
            const name = edge.ariaLabel ?? edge.label;
            return {
                id: edge.id,
                source: edge.source,
                target: edge.target,
                type: edge.type ?? 'state',
                data: edge.data ?? {},
                ...(edge.label ? { label: edge.label } : {}),
                ...(name ? { ariaLabel: name } : {}),
                ...facingSides(places.get(edge.source), places.get(edge.target)),
            };
        }),
    };
}

/**
 * The graph laid out by a preset, for `FlowCanvas`. The layout runs off the render, in ELK; until
 * it lands `ready` is false and the nodes have no place yet.
 */
export function useElkLayout(graph: FlowGraph, preset: LayoutPreset): FlowLayout {
    const key = shapeKey(graph, preset);
    const [laid, setLaid] = useState<{ key: string; boxes: Map<string, Box> } | { key: string; error: Error }>();
    useEffect(() => {
        let live = true;
        layoutGraph(graph, preset).then(
            (found) =>
                live &&
                setLaid((was) =>
                    was?.key === key && 'boxes' in was && was.boxes === found ? was : { key, boxes: found },
                ),
            (error: unknown) =>
                live && setLaid({ key, error: error instanceof Error ? error : new Error(String(error)) }),
        );
        return () => {
            live = false;
        };
    }, [graph, preset, key]);
    return useMemo(() => {
        if (laid?.key !== key) return { nodes: [], edges: [], ready: false };
        if ('error' in laid) return { nodes: [], edges: [], ready: false, error: laid.error };
        return { ...placed(graph, laid.boxes), ready: true };
    }, [graph, key, laid]);
}
