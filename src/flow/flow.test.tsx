// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ReactFlowProvider, type Node } from '@xyflow/react';
import { fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FlowCanvas } from './flow-canvas';
import { FlowDetailSheet } from './flow-detail-sheet';
import { FlowLegend } from './flow-legend';
import { FlowOutline, outlineFrom } from './flow-outline';
import { FlowView } from './flow-view';
import { layoutGraph, placed, useElkLayout, type FlowGraph } from './layout';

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

    it('shows the picked node in a side sheet', () => {
        render(
            <FlowDetailSheet open onOpenChange={() => undefined} kind="Task" title="Measure lactate">
                <p>Invented details</p>
            </FlowDetailSheet>,
        );
        expect(screen.getByRole('dialog', { name: 'Measure lactate' })).toHaveTextContent('Invented details');
    });
});
