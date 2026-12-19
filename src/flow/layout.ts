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
 * container; `partition` places it left (0), centre (1) or right (2) in the `hub` preset; `lane`
 * puts a top-level node in one of the graph's lanes.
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

/** One lane of a graph, such as a performer's: its id and the name drawn on its band. */
export type FlowLane = { id: string; label: string };

/**
 * A graph to lay out: its nodes, parents before children, and its edges. With `lanes`, each lane
 * is a band across the graph, in the order given, holding the top-level nodes that name it; a
 * top-level node that names no lane lies in the first.
 */
export type FlowGraph = {
    nodes: readonly FlowNodeSpec[];
    edges: readonly FlowEdgeSpec[];
    lanes?: readonly FlowLane[];
};

/**
 * How a graph is laid out, left to right in each: `pipeline` for a chain of steps, `nested` for a
 * plan whose containers hold their steps, `hub` for one centre between two mirrored sides.
 */
export type LayoutPreset = 'pipeline' | 'nested' | 'hub';

/** A laid-out graph, ready for the canvas; `ready` is false until the first layout lands. */
export type FlowLayout = { nodes: Node[]; edges: Edge[]; ready: boolean; error?: Error };

const spacing: LayoutOptions = {
    'elk.algorithm': 'layered',
    'elk.direction': 'RIGHT',
    'elk.spacing.nodeNode': String(rowGap),
    'elk.layered.spacing.nodeNodeBetweenLayers': String(columnGap),
    'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
};

/** The ELK options of each preset (the ELK layered algorithm's own option names). */
export const presets: Record<LayoutPreset, LayoutOptions> = {
    pipeline: { ...spacing },
    nested: {
        ...spacing,
        'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
        'elk.edgeRouting': 'ORTHOGONAL',
        'elk.padding': '[top=40,left=16,bottom=16,right=16]',
    },
    hub: { ...spacing, 'elk.partitioning.activate': 'true', 'elk.spacing.nodeNode': '16' },
};

type Box = { x: number; y: number; width: number; height: number };

// The part of a graph its layout depends on; a change of data alone keeps the layout.
function shapeKey(graph: FlowGraph, preset: LayoutPreset): string {
    return JSON.stringify([
        preset,
        graph.nodes.map((node) => [node.id, node.parentId, node.width, node.height, node.partition]),
        graph.edges.map((edge) => [edge.id, edge.source, edge.target, edge.label]),
    ]);
}

function elkTree(graph: FlowGraph, preset: LayoutPreset): ElkNode {
    // Every column gap fits the widest word, so a word sits whole between the two nodes it joins.
    const widest = Math.max(0, ...graph.edges.map((edge) => (edge.label ? labelWidth(edge.label) : 0)));
    const options: LayoutOptions = {
        ...presets[preset],
        'elk.layered.spacing.nodeNodeBetweenLayers': String(Math.max(columnGap, widest + 2 * labelClearance)),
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

/** Whether a canvas node is a lane's band, drawn behind the graph and listed by no outline. */
export function isLane(node: Node): boolean {
    return node.type === 'lane';
}

/** The canvas's nodes and edges for a graph and its boxes, the lanes' bands first. */
export function placed(graph: FlowGraph, laid: Map<string, Box>): { nodes: Node[]; edges: Edge[] } {
    const parents = new Set(graph.nodes.flatMap((node) => (node.parentId ? [node.parentId] : [])));
    const { moved, bands } = inLanes(graph, laid);
    return {
        nodes: [
            ...bands,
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
