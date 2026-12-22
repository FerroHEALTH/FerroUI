// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { getViewportForBounds, Position, ReactFlowProvider, type Node } from '@xyflow/react';
import { fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FlowCanvas, flowFit } from './flow-canvas';
import { BranchEdge, StateEdge, edgeStyle } from './edges';
import { FlowDetailPanel } from './flow-detail-panel';
import { FlowLegend } from './flow-legend';
import { FlowOutline, outlineFrom } from './flow-outline';
import { FlowView } from './flow-view';
import { isScenery, layoutGraph, placed, useElkLayout, type ColumnPlace, type FlowGraph } from './layout';
import { StateLine } from './state-line';

const step = (id: string, parentId?: string) => ({
    id,
    type: 'status',
    label: `Step ${id}`,
    data: { kind: 'Task', title: `Step ${id}` },
    ...(parentId ? { parentId } : {}),
});

const pipeline: FlowGraph = {
    nodes: [step('a'), step('b'), step('c')],
    edges: [
        { id: 'a-b', source: 'a', target: 'b' },
        { id: 'b-c', source: 'b', target: 'c' },
    ],
};

const nested: FlowGraph = {
    nodes: [
        step('start'),
        { id: 'group', type: 'container', label: 'Parallel group', data: { tag: 'Parallel group · all' } },
        step('x', 'group'),
        step('y', 'group'),
        step('end'),
    ],
    edges: [
        { id: 'start-x', source: 'start', target: 'x' },
        { id: 'start-y', source: 'start', target: 'y' },
        { id: 'x-end', source: 'x', target: 'end' },
        { id: 'y-end', source: 'y', target: 'end' },
    ],
};

describe('the layout', () => {
    it('lays a pipeline out left to right', async () => {
        const laid = await layoutGraph(pipeline, 'pipeline');
        const x = (id: string) => laid.get(id)?.x ?? Number.NaN;
        expect(x('a')).toBeLessThan(x('b'));
        expect(x('b')).toBeLessThan(x('c'));
    });

    it('places the steps of a container inside it', async () => {
        const laid = await layoutGraph(nested, 'nested');
        const group = laid.get('group');
        const inner = laid.get('x');
        expect(group?.width).toBeGreaterThan(inner?.width ?? 0);
        expect(inner?.x).toBeGreaterThanOrEqual(0);
        expect((inner?.x ?? 0) + (inner?.width ?? 0)).toBeLessThanOrEqual(group?.width ?? 0);
    });

    it('puts the partitions of a hub left, centre and right', async () => {
        const hub: FlowGraph = {
            nodes: [
                { ...step('left'), partition: 0 },
                { ...step('centre'), partition: 1 },
                { ...step('right'), partition: 2 },
            ],
            edges: [
                { id: 'l-c', source: 'left', target: 'centre' },
                { id: 'r-c', source: 'right', target: 'centre' },
            ],
        };
        const laid = await layoutGraph(hub, 'hub');
        expect(laid.get('left')?.x).toBeLessThan(laid.get('centre')?.x ?? 0);
        expect(laid.get('centre')?.x).toBeLessThan(laid.get('right')?.x ?? 0);
    });

    it('answers the same layout for the same shape', async () => {
        const first = layoutGraph(pipeline, 'pipeline');
        const again = layoutGraph({ ...pipeline, nodes: pipeline.nodes.map((node) => ({ ...node })) }, 'pipeline');
        expect(again).toBe(first);
    });

    it('keeps every column gap wide enough for the longest word on an edge', async () => {
        const word = 'source is narrower than target';
        const mapping: FlowGraph = {
            nodes: [step('s0'), step('s1'), step('t0'), step('t1')],
            edges: [
                { id: 's0-t0', source: 's0', target: 't0', label: 'equivalent' },
                { id: 's1-t1', source: 's1', target: 't1', label: word },
            ],
        };
        const laid = await layoutGraph(mapping, 'pipeline');
        const right = (id: string) => (laid.get(id)?.x ?? 0) + (laid.get(id)?.width ?? 0);
        const left = (id: string) => laid.get(id)?.x ?? 0;
        // 7 px a character and 4 px on each side, then 16 px from each node.
        expect(left('t1') - right('s1')).toBeGreaterThanOrEqual(word.length * 7 + 8 + 2 * 16);
        expect(left('t0')).toBe(left('t1'));
    });

    it('keeps the plain gap when no edge carries a word', async () => {
        const laid = await layoutGraph(pipeline, 'pipeline');
        const a = laid.get('a');
        expect((laid.get('b')?.x ?? 0) - (a?.x ?? 0) - (a?.width ?? 0)).toBe(40);
    });

    it('lays the same graph out again when an edge gains a word', async () => {
        const worded: FlowGraph = {
            ...pipeline,
            edges: pipeline.edges.map((edge) => ({ ...edge, label: 'retrying' })),
        };
        expect(layoutGraph(worded, 'pipeline')).not.toBe(layoutGraph(pipeline, 'pipeline'));
    });

    it("draws an edge's word and names it, or names it by its own name", async () => {
        const graph: FlowGraph = {
            nodes: [step('a'), step('b'), step('c')],
            edges: [
                { id: 'a-b', source: 'a', target: 'b', label: 'No', ariaLabel: 'No, not taken' },
                { id: 'b-c', source: 'b', target: 'c', label: 'retrying' },
            ],
        };
        const { edges } = placed(graph, await layoutGraph(graph, 'pipeline'));
        expect(edges.map((edge) => [edge.label, edge.ariaLabel])).toEqual([
            ['No', 'No, not taken'],
            ['retrying', 'retrying'],
        ]);
    });

    it('refuses an edge to a node the graph does not hold', async () => {
        await expect(
            layoutGraph({ nodes: [step('a')], edges: [{ id: 'a-z', source: 'a', target: 'z' }] }, 'pipeline'),
        ).rejects.toBeDefined();
    });

    it('names every node and puts a child under its container', async () => {
        const { nodes } = placed(nested, await layoutGraph(nested, 'nested'));
        expect(nodes.map((node) => node.ariaLabel)).toEqual([
            'Step start',
            'Parallel group',
            'Step x',
            'Step y',
            'Step end',
        ]);
        expect(nodes.find((node) => node.id === 'x')?.parentId).toBe('group');
    });

    it('lands in the hook', async () => {
        const { result } = renderHook(() => useElkLayout(pipeline, 'pipeline'));
        await waitFor(() => expect(result.current.ready).toBe(true));
        expect(result.current.nodes).toHaveLength(3);
        expect(result.current.edges.map((edge) => edge.type)).toEqual(['state', 'state']);
    });
});

const laidNodes: Node[] = [
    { id: 'end', position: { x: 400, y: 0 }, data: {}, ariaLabel: 'End' },
    { id: 'group', position: { x: 200, y: 0 }, data: {}, ariaLabel: 'Group' },
    { id: 'y', parentId: 'group', position: { x: 10, y: 90 }, data: {}, ariaLabel: 'Step y' },
    { id: 'x', parentId: 'group', position: { x: 10, y: 10 }, data: {}, ariaLabel: 'Step x' },
    { id: 'start', position: { x: 0, y: 0 }, data: {}, ariaLabel: 'Start' },
];

describe('the outline', () => {
    it('lists the same items as the graph in reading order', () => {
        expect(outlineFrom(laidNodes)).toEqual([
            { id: 'start', label: 'Start', children: [] },
            {
                id: 'group',
                label: 'Group',
                children: [
                    { id: 'x', label: 'Step x', children: [] },
                    { id: 'y', label: 'Step y', children: [] },
                ],
            },
            { id: 'end', label: 'End', children: [] },
        ]);
    });

    it('moves, opens, closes and selects from the keyboard', () => {
        const onSelect = vi.fn<(id: string) => void>();
        render(<FlowOutline label="Invented plan" items={outlineFrom(laidNodes)} onSelect={onSelect} />);
        const tree = screen.getByRole('tree', { name: 'Invented plan' });
        const item = (name: string | RegExp) => within(tree).getByRole('treeitem', { name });
        expect(item('Start')).toHaveAttribute('tabindex', '0');
        fireEvent.keyDown(item('Start'), { key: 'ArrowDown' });
        expect(item(/Group/)).toHaveFocus();
        fireEvent.keyDown(item(/Group/), { key: 'ArrowLeft' });
        expect(item(/Group/)).toHaveAttribute('aria-expanded', 'false');
        expect(within(tree).queryByRole('treeitem', { name: 'Step x' })).toBeNull();
        fireEvent.keyDown(item(/Group/), { key: 'ArrowRight' });
        fireEvent.keyDown(item(/Group/), { key: 'ArrowRight' });
        expect(item('Step x')).toHaveFocus();
        expect(item('Step x')).toHaveAttribute('aria-level', '2');
        fireEvent.keyDown(item('Step x'), { key: 'ArrowLeft' });
        expect(item(/Group/)).toHaveFocus();
        fireEvent.keyDown(item(/Group/), { key: 'End' });
        expect(item('End')).toHaveFocus();
        fireEvent.keyDown(item('End'), { key: 'Enter' });
        expect(onSelect).toHaveBeenCalledWith('end');
        fireEvent.keyDown(item('End'), { key: 'Home' });
        expect(item('Start')).toHaveFocus();
    });
});

describe('the canvas', () => {
    it('fits a graph wider than the canvas with a margin on every side', () => {
        const graph = { x: 0, y: 0, width: 2400, height: 300 };
        const { x, y, zoom } = getViewportForBounds(graph, 800, 400, 0.25, flowFit.maxZoom, flowFit.padding);
        expect(x).toBeGreaterThanOrEqual(24);
        expect(800 - (x + graph.width * zoom)).toBeGreaterThanOrEqual(24);
        expect(y).toBeGreaterThanOrEqual(24);
        expect(400 - (y + graph.height * zoom)).toBeGreaterThanOrEqual(24);
    });

    it('names the flow and every node', async () => {
        const graph = placed(nested, await layoutGraph(nested, 'nested'));
        render(
            <ReactFlowProvider>
                <div style={{ width: 800, height: 600 }}>
                    <FlowCanvas label="Invented plan" mode="read" {...graph} />
                </div>
            </ReactFlowProvider>,
        );
        expect(screen.getByRole('figure', { name: 'Invented plan' })).toBeInTheDocument();
        for (const name of ['Step start', 'Parallel group', 'Step x', 'Step y', 'Step end']) {
            expect(screen.getByLabelText(name)).toHaveAttribute('tabindex', '0');
        }
        expect(screen.getByText('Parallel group · all')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
    });

    it('reports the picked node of a read-only canvas with controlled nodes', async () => {
        const graph = placed(pipeline, await layoutGraph(pipeline, 'pipeline'));
        const onSelect = vi.fn<(id: string | null) => void>();
        render(
            <ReactFlowProvider>
                <div style={{ width: 800, height: 600 }}>
                    <FlowCanvas label="Invented plan" mode="read" {...graph} onSelect={onSelect} />
                </div>
            </ReactFlowProvider>,
        );
        fireEvent.click(screen.getByLabelText('Step b'));
        await waitFor(() => expect(onSelect).toHaveBeenLastCalledWith('b'));
    });

    it('offers the graph and the list, and waits for the layout', () => {
        const { rerender } = render(<FlowView label="Invented plan" mode="read" nodes={[]} edges={[]} ready={false} />);
        expect(screen.getByLabelText('Laying out the graph')).toBeInTheDocument();
        rerender(<FlowView label="Invented plan" mode="read" nodes={laidNodes} edges={[]} />);
        fireEvent.click(screen.getByRole('button', { name: /List/ }));
        expect(screen.getByRole('tree', { name: 'Invented plan' })).toBeInTheDocument();
        expect(screen.queryByRole('figure')).toBeNull();
    });
});

describe('the legend and the details', () => {
    it('says what each state means', () => {
        render(
            <FlowLegend
                label="States"
                entries={[
                    { tone: 'ok', word: 'Reachable' },
                    { tone: 'bad', word: 'Unreachable' },
                ]}
            />,
        );
        expect(within(screen.getByRole('list', { name: 'States' })).getAllByRole('listitem')).toHaveLength(2);
    });

    it('draws a planned state as a dashed mark beside its word', () => {
        render(
            <FlowLegend
                label="States"
                entries={[{ tone: 'warn', word: 'Overdue' }, { word: 'Planned or not reached' }]}
            />,
        );
        expect(screen.getByText('Planned or not reached').previousElementSibling).toHaveClass('border-dashed');
        expect(screen.getByText('Overdue').previousElementSibling).toHaveClass('bg-warn');
    });

    it('colours the word of a late or failed state only', () => {
        render(
            <>
                <StateLine tone="bad">Refused</StateLine>
                <StateLine tone="ok">Completed</StateLine>
            </>,
        );
        expect(screen.getByText('Refused').parentElement).toHaveClass('text-bad');
        expect(screen.getByText('Completed').parentElement).toHaveClass('text-muted-foreground');
    });

    it('shows the picked node beside the graph', () => {
        render(
            <FlowDetailPanel kind="Task" title="Draw lactate" id="lactate">
                <p>Invented details</p>
            </FlowDetailPanel>,
        );
        const panel = screen.getByRole('complementary', { name: 'Draw lactate' });
        expect(panel).toHaveTextContent('Invented details');
        expect(within(panel).getByRole('heading', { name: 'Draw lactate' })).toBeInTheDocument();
        expect(within(panel).getByText('lactate')).toBeInTheDocument();
    });

    it('puts the legend above the graph and the details beside it', () => {
        render(
            <FlowView
                label="Invented plan"
                mode="read"
                nodes={laidNodes}
                edges={[]}
                legend={<FlowLegend label="States" entries={[{ tone: 'ok', word: 'Completed' }]} />}
                detail={<FlowDetailPanel kind="Task" title="Step x" />}
            />,
        );
        expect(screen.getByRole('list', { name: 'States' })).toBeInTheDocument();
        expect(screen.getByRole('complementary', { name: 'Step x' })).toBeInTheDocument();
    });
});

const box = (x: number, y: number) => ({ x, y, width: 156, height: 68 });

describe('the lanes', () => {
    const laned: FlowGraph = {
        lanes: [
            { id: 'nurse', label: 'Nurse' },
            { id: 'doctor', label: 'Doctor' },
            { id: 'pharmacy', label: 'Pharmacy' },
        ],
        nodes: [step('a'), { ...step('b'), lane: 'doctor' }, { ...step('c'), lane: 'nurse' }],
        edges: [
            { id: 'a-b', source: 'a', target: 'b' },
            { id: 'b-c', source: 'b', target: 'c' },
        ],
    };

    it('puts each node in its lane band, a node with no lane in the first', async () => {
        const { nodes } = placed(laned, await layoutGraph(laned, 'pipeline'));
        const bands = nodes.filter(isScenery);
        expect(bands.map((band) => band.data.lane)).toEqual(['Nurse', 'Doctor', 'Pharmacy']);
        const inside = (id: string, band: Node | undefined) => {
            const node = nodes.find((each) => each.id === id);
            const top = band?.position.y ?? Number.NaN;
            const y = node?.position.y ?? Number.NaN;
            return y > top && y + (node?.height ?? 0) < top + (band?.height ?? 0);
        };
        expect(inside('a', bands[0])).toBe(true);
        expect(inside('c', bands[0])).toBe(true);
        expect(inside('b', bands[1])).toBe(true);
        expect(bands[2]?.height).toBeGreaterThan(0);
        expect(bands.every((band) => band.width === bands[0]?.width && band.focusable === false)).toBe(true);
    });

    it('closes the empty rows between the nodes of a lane', () => {
        const spread: FlowGraph = {
            lanes: [{ id: 'one', label: 'One' }],
            nodes: [step('top'), step('low'), step('beside')],
            edges: [],
        };
        const laid = new Map([
            ['top', box(0, 12)],
            ['beside', box(200, 40)],
            ['low', box(0, 400)],
        ]);
        const { nodes } = placed(spread, laid);
        const y = (id: string) => nodes.find((node) => node.id === id)?.position.y;
        expect(y('top')).toBe(44);
        expect(y('beside')).toBe(72);
        expect(y('low')).toBe(44 + 28 + 68 + 20);
        expect(nodes.find(isScenery)?.height).toBe(28 + 68 + 20 + 68 + 28 + 32);
    });

    it('keeps the lanes out of the outline', async () => {
        const { nodes } = placed(laned, await layoutGraph(laned, 'pipeline'));
        expect(outlineFrom(nodes).map((item) => item.id)).toEqual(['a', 'b', 'c']);
    });

    it('draws a lane with its name behind the graph', async () => {
        const graph = placed(laned, await layoutGraph(laned, 'pipeline'));
        render(
            <ReactFlowProvider>
                <div style={{ width: 800, height: 600 }}>
                    <FlowCanvas label="Invented execution" mode="read" {...graph} />
                </div>
            </ReactFlowProvider>,
        );
        expect(screen.getByText('Doctor')).toBeInTheDocument();
    });
});

describe('the nodes', () => {
    it('draws each state, a step not reached, a repeat and a picked node', () => {
        const nodes: Node[] = [
            {
                id: 'done',
                type: 'status',
                position: { x: 0, y: 0 },
                width: 176,
                height: 72,
                ariaLabel: 'Task: Triage',
                data: { kind: 'Task', title: 'Triage', tone: 'ok', state: 'Completed 09:20' },
            },
            {
                id: 'planned',
                type: 'status',
                position: { x: 200, y: 0 },
                width: 176,
                height: 72,
                ariaLabel: 'Task: Review',
                data: { kind: 'Task', title: 'Review', tone: 'ok', state: 'Planned', reached: false, repeat: '× 3' },
            },
            {
                id: 'picked',
                type: 'status',
                selected: true,
                position: { x: 400, y: 0 },
                width: 176,
                height: 72,
                ariaLabel: 'Task: Fluids',
                data: { kind: 'Task', title: 'Fluids', line: '30 ml/kg' },
            },
            {
                id: 'choice',
                type: 'gateway',
                selected: true,
                position: { x: 600, y: 0 },
                width: 40,
                height: 40,
                ariaLabel: 'Choice',
                data: { question: 'qSOFA ≥ 2?', tone: 'ok' },
            },
            {
                id: 'group',
                type: 'container',
                position: { x: 0, y: 200 },
                width: 300,
                height: 200,
                ariaLabel: 'Group',
                data: { tag: 'Parallel group · all', tone: 'info', state: '1 of 3 done' },
            },
            {
                id: 'end',
                type: 'event',
                selected: true,
                position: { x: 700, y: 0 },
                width: 40,
                height: 40,
                ariaLabel: 'End',
                data: { event: 'end' },
            },
        ];
        render(
            <ReactFlowProvider>
                <div style={{ width: 800, height: 600 }}>
                    <FlowCanvas label="Invented plan" mode="read" nodes={nodes} edges={[]} />
                </div>
            </ReactFlowProvider>,
        );
        expect(screen.getByText('Completed 09:20').previousElementSibling).toHaveClass('bg-ok');
        const planned = screen.getByText('Planned').closest('[data-reached]');
        expect(planned).toHaveAttribute('data-reached', 'false');
        expect(planned).toHaveClass('border-dashed');
        expect(screen.getByText('Planned').previousElementSibling).toHaveClass('border-dashed');
        expect(screen.getByText('× 3')).toBeInTheDocument();
        expect(screen.getByText('Fluids').parentElement).toHaveClass('border-primary');
        expect(screen.getByText('qSOFA ≥ 2?').nextElementSibling).toHaveClass('border-primary');
        expect(screen.getByText('1 of 3 done')).toBeInTheDocument();
    });
});

describe('the edges', () => {
    const geometry = {
        source: 'a',
        target: 'b',
        sourceX: 0,
        sourceY: 0,
        targetX: 100,
        targetY: 50,
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
    };

    it('dashes an exception in its colour and a path not taken, faded', () => {
        expect(edgeStyle({ tone: 'bad' })).toEqual({ stroke: 'var(--color-bad)', strokeDasharray: '5 4' });
        expect(edgeStyle({ reached: false })).toEqual({ strokeDasharray: '5 4', opacity: 0.7 });
        expect(edgeStyle({ tone: 'ok' })).toBeUndefined();
        expect(edgeStyle(undefined)).toBeUndefined();
    });

    it('draws a connection and a branch as curves', () => {
        const { container } = render(
            <ReactFlowProvider>
                <svg>
                    <StateEdge id="s" {...geometry} label="overdue" data={{ tone: 'warn' }} selected />
                    <BranchEdge id="b" {...geometry} label="Yes" data={{ reached: false }} />
                </svg>
            </ReactFlowProvider>,
        );
        const paths = container.querySelectorAll('path.react-flow__edge-path');
        expect(paths).toHaveLength(2);
        expect(paths[0]?.getAttribute('d')).toContain('C');
        expect(paths[0]).toHaveClass('!stroke-primary');
        expect(paths[1]).toHaveStyle({ opacity: '0.7' });
    });
});

const placedStep = (id: string, place: ColumnPlace) => ({ ...step(id), place });

const columns: FlowGraph = {
    nodes: [
        placedStep('caller-1', 'top'),
        placedStep('caller-2', 'top'),
        placedStep('caller-3', 'top'),
        placedStep('gateway', 'centre'),
        placedStep('service-1', 'left'),
        placedStep('service-2', 'left'),
        placedStep('peer-1', 'right'),
        { ...placedStep('peer-2', 'right'), height: 120 },
    ],
    edges: [
        { id: 'c1', source: 'caller-1', target: 'gateway' },
        { id: 'c2', source: 'caller-2', target: 'gateway' },
        { id: 'c3', source: 'caller-3', target: 'gateway' },
        { id: 's1', source: 'gateway', target: 'service-1' },
        { id: 's2', source: 'gateway', target: 'service-2' },
        { id: 'p1', source: 'gateway', target: 'peer-1' },
        { id: 'p2', source: 'gateway', target: 'peer-2' },
    ],
    headings: { left: 'Used by the gateway', right: 'Asked by the gateway' },
};

describe('the columns preset', () => {
    it('puts the top row above the centre and each side column below it, left and right', async () => {
        const laid = await layoutGraph(columns, 'columns');
        const boxOf = (id: string) => laid.get(id) ?? { x: Number.NaN, y: Number.NaN, width: 0, height: 0 };
        const gateway = boxOf('gateway');
        for (const id of ['caller-1', 'caller-2', 'caller-3']) {
            expect(boxOf(id).y + boxOf(id).height).toBeLessThan(gateway.y);
        }
        expect(boxOf('caller-1').x).toBeLessThan(boxOf('caller-2').x);
        expect(boxOf('caller-2').x + boxOf('caller-2').width / 2).toBe(gateway.x + gateway.width / 2);
        for (const id of ['service-1', 'service-2']) {
            expect(boxOf(id).x + boxOf(id).width).toBeLessThan(gateway.x);
            expect(boxOf(id).y).toBeGreaterThan(gateway.y + gateway.height);
        }
        for (const id of ['peer-1', 'peer-2']) {
            expect(boxOf(id).x).toBeGreaterThan(gateway.x + gateway.width);
            expect(boxOf(id).y).toBeGreaterThan(gateway.y + gateway.height);
        }
        expect(boxOf('service-2').y).toBeGreaterThan(boxOf('service-1').y + boxOf('service-1').height);
        expect(boxOf('peer-2').height).toBe(120);
        expect(Math.min(...[...laid.values()].map(({ x }) => x))).toBe(0);
    });

    it('moves the columns right under a top row wider than they are', async () => {
        const wide: FlowGraph = {
            nodes: [...['1', '2', '3', '4', '5'].map((id) => placedStep(`caller-${id}`, 'top')), step('gateway')],
            edges: [],
        };
        const laid = await layoutGraph(wide, 'columns');
        expect(laid.get('caller-1')?.x).toBe(0);
        expect(laid.get('gateway')?.x).toBeGreaterThan(0);
    });

    it('heads each side column with its words, above its first node', async () => {
        const { nodes } = placed(columns, await layoutGraph(columns, 'columns'));
        const headings = nodes.filter((node) => node.type === 'heading');
        expect(headings.map((node) => node.data)).toEqual([
            { heading: 'Used by the gateway' },
            { heading: 'Asked by the gateway' },
        ]);
        const first = nodes.find((node) => node.id === 'service-1');
        expect(headings[0]?.position.x).toBe(first?.position.x);
        expect(headings[0]?.position.y).toBeLessThan(first?.position.y ?? 0);
        // Both headings are longer than their column's nodes, so each takes its words' width.
        for (const heading of headings) {
            expect(heading.width).toBeGreaterThan(156);
            expect(heading.width).toBeGreaterThanOrEqual(String(heading.data.heading).length * 9);
        }
        expect(headings.every(isScenery)).toBe(true);
        expect(outlineFrom(nodes).map((item) => item.id)).not.toContain('heading:left');
    });

    it('sends each edge out and in by the sides that face each other', async () => {
        const { edges } = placed(columns, await layoutGraph(columns, 'columns'));
        const sides = (id: string) => {
            const edge = edges.find((each) => each.id === id);
            return [edge?.sourceHandle, edge?.targetHandle];
        };
        expect(sides('c1')).toEqual(['bottom', 'top']);
        expect(sides('s1')).toEqual(['left', 'right']);
        expect(sides('p1')).toEqual(['right', 'left']);
        const { edges: plain } = placed(pipeline, await layoutGraph(pipeline, 'pipeline'));
        expect(plain.every((edge) => edge.sourceHandle === undefined && edge.targetHandle === undefined)).toBe(true);
    });
});

describe('the step handles', () => {
    it('takes an edge on every side, in at the left and out at the right by default', () => {
        const node: Node = {
            id: 'gateway',
            type: 'status',
            position: { x: 0, y: 0 },
            width: 176,
            height: 72,
            ariaLabel: 'Gateway',
            data: { kind: 'Gateway', title: 'Invented gateway' },
        };
        render(
            <ReactFlowProvider>
                <div style={{ width: 800, height: 600 }}>
                    <FlowCanvas label="Invented topology" mode="read" nodes={[node]} edges={[]} />
                </div>
            </ReactFlowProvider>,
        );
        const handles = [...screen.getByLabelText('Gateway').querySelectorAll('.react-flow__handle')];
        const named = (type: string) =>
            handles.filter((each) => each.classList.contains(type)).map((each) => each.getAttribute('data-handleid'));
        expect(named('target')).toEqual([Position.Left, Position.Top, Position.Right, Position.Bottom]);
        expect(named('source')).toEqual([Position.Right, Position.Top, Position.Bottom, Position.Left]);
    });
});

describe("the outline in the console's order", () => {
    const outline = [
        { id: 'end', label: 'End', children: [] },
        { id: 'start', label: 'Start', children: [] },
    ];

    it('keeps the order the console gives', () => {
        render(<FlowView label="Invented plan" mode="read" nodes={laidNodes} edges={[]} outline={outline} />);
        fireEvent.click(screen.getByRole('button', { name: /List/ }));
        const items = within(screen.getByRole('tree')).getAllByRole('treeitem');
        expect(items.map((item) => item.textContent)).toEqual(['End', 'Start']);
    });

    it('lists the graph by place when the console gives no order', () => {
        render(<FlowView label="Invented plan" mode="read" nodes={laidNodes} edges={[]} />);
        fireEvent.click(screen.getByRole('button', { name: /List/ }));
        const items = within(screen.getByRole('tree')).getAllByRole('treeitem');
        expect(items[0]?.textContent).toBe('Start');
        expect(items.at(-1)?.textContent).toBe('End');
    });
});
