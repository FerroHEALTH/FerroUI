// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { addEdge, type Edge, type Node } from '@xyflow/react';
import { useState } from 'react';

import { DefinitionList } from '@/components/definition-list';
import { PageHeader } from '@/components/page-header';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    FlowDetailSheet,
    FlowLegend,
    FlowView,
    useElkLayout,
    type FlowGraph,
    type FlowMode,
    type LayoutPreset,
} from '@/flow';

// Every plan, source and node below is invented for the gallery.
const step = (id: string, kind: string, title: string, extra: Record<string, unknown> = {}, parentId?: string) => ({
    id,
    type: 'status',
    label: `${kind}: ${title}`,
    data: { kind, title, ...extra },
    ...(parentId ? { parentId } : {}),
});

const nested: FlowGraph = {
    nodes: [
        { id: 'start', type: 'event', label: 'Start', data: { event: 'start' }, width: 40, height: 40 },
        step('screen', 'Task', 'Screen for sepsis', { line: 'Nurse · within 15 min' }),
        {
            id: 'qsofa',
            type: 'gateway',
            label: 'Choice: qSOFA 2 or more?',
            data: { question: 'qSOFA ≥ 2?' },
            width: 40,
            height: 40,
        },
        {
            id: 'bundle',
            type: 'container',
            label: 'Parallel group: sepsis bundle',
            data: { tag: 'Parallel group · all', tone: 'info', state: '1 of 3 done' },
        },
        step('lactate', 'Task', 'Measure lactate', { tone: 'ok', state: 'Done' }, 'bundle'),
        step('cultures', 'Task', 'Blood cultures', { line: 'Before antibiotics' }, 'bundle'),
        step('fluids', 'Task', 'Give fluids', { line: '30 ml/kg', repeat: '× 3' }, 'bundle'),
        step('confirm', 'Task', 'A person confirms', { tone: 'warn', state: 'Waiting' }),
        step('review', 'Task', 'Review in 1 h', { line: 'Doctor' }),
        { id: 'end', type: 'event', label: 'End', data: { event: 'end' }, width: 40, height: 40 },
    ],
    edges: [
        { id: 'e1', source: 'start', target: 'screen' },
        { id: 'e2', source: 'screen', target: 'qsofa' },
        { id: 'e3', source: 'qsofa', target: 'lactate', type: 'branch', data: { answer: 'Yes' }, label: 'Yes' },
        { id: 'e4', source: 'qsofa', target: 'cultures', type: 'branch', data: { answer: 'Yes' }, label: 'Yes' },
        { id: 'e5', source: 'qsofa', target: 'confirm', type: 'branch', data: { answer: 'No' }, label: 'No' },
        { id: 'e6', source: 'cultures', target: 'fluids' },
        { id: 'e7', source: 'lactate', target: 'review' },
        { id: 'e8', source: 'fluids', target: 'review' },
        { id: 'e9', source: 'confirm', target: 'end', data: { tone: 'warn', word: 'overdue' } },
        { id: 'e10', source: 'review', target: 'end' },
    ],
};

const pipeline: FlowGraph = {
    nodes: [
        step('in', 'Source', 'HL7 v2 ADT', { line: 'MLLP · 2575' }),
        step('parse', 'Step', 'Parse', { line: 'v2.5.1' }),
        step('map', 'Step', 'Map to openEHR', { line: 'encounter.v1' }),
        step('term', 'Step', 'Look up codes', { tone: 'bad', state: '3 failed' }),
        step('commit', 'Target', 'Commit to the CDR', { line: 'ITS-REST 1.1.0' }),
    ],
    edges: [
        { id: 'p1', source: 'in', target: 'parse' },
        { id: 'p2', source: 'parse', target: 'map' },
        { id: 'p3', source: 'map', target: 'term' },
        { id: 'p4', source: 'term', target: 'commit', data: { tone: 'bad', word: 'retrying' } },
    ],
};

const peers = ['Hospital A', 'Hospital B', 'GP network', 'Laboratory', 'Pharmacy', 'Registry'];
const hub: FlowGraph = {
    nodes: [
        ...peers.map((name, index) => ({
            ...step(`peer-${index}`, index < 3 ? 'Consumer' : 'Source', name, {
                tone: index === 4 ? 'bad' : 'ok',
                state: index === 4 ? 'Unreachable' : 'Reachable',
            }),
            partition: index < 3 ? 0 : 2,
        })),
        { ...step('broker', 'Federation', 'Acme broker', { line: '6 peers' }), partition: 1 },
    ],
    edges: peers.map((_, index) =>
        index < 3
            ? { id: `h${index}`, source: `peer-${index}`, target: 'broker' }
            : {
                  id: `h${index}`,
                  source: 'broker',
                  target: `peer-${index}`,
                  ...(index === 4 ? { data: { tone: 'bad' } } : {}),
              },
    ),
};

const graphs: Record<LayoutPreset, { title: string; label: string; graph: FlowGraph }> = {
    nested: { title: 'Sepsis screening', label: 'Work plan: sepsis screening', graph: nested },
    pipeline: { title: 'Admissions feed', label: 'Mapping flow: admissions feed', graph: pipeline },
    hub: { title: 'Federation', label: 'Federation topology', graph: hub },
};

/** One flow of the layer, laid out by its preset, in read or edit mode, with its details in a sheet. */
function FlowExample({ preset }: Readonly<{ preset: LayoutPreset }>) {
    const { title, label, graph } = graphs[preset];
    const layout = useElkLayout(graph, preset);
    const [mode, setMode] = useState<FlowMode>('read');
    // The reader's edits, kept against the layout they were made on; a new layout starts clean.
    const [edited, setEdited] = useState<{ from: typeof layout; nodes: Node[]; edges: Edge[] }>();
    const current = edited?.from === layout ? edited : { from: layout, nodes: layout.nodes, edges: layout.edges };
    const { nodes, edges } = current;
    const edit = (change: (base: { nodes: Node[]; edges: Edge[] }) => { nodes: Node[]; edges: Edge[] }) =>
        setEdited((was) => {
            const base = was?.from === layout ? was : { nodes: layout.nodes, edges: layout.edges };
            return { from: layout, ...change(base) };
        });
    const [picked, setPicked] = useState<string | null>(null);
    const [open, setOpen] = useState(false);
    const node = graph.nodes.find((each) => each.id === picked);
    return (
        <>
            <PageHeader
                title={title}
                description="Every node, state and name here is invented."
                secondary={
                    <ToggleGroup
                        aria-label="Mode"
                        variant="outline"
                        size="sm"
                        spacing={0}
                        value={[mode]}
                        onValueChange={(value: string[]) => setMode(value[0] === 'edit' ? 'edit' : 'read')}
                    >
                        <ToggleGroupItem value="read">Read</ToggleGroupItem>
                        <ToggleGroupItem value="edit">Edit</ToggleGroupItem>
                    </ToggleGroup>
                }
            />
            <FlowView
                label={label}
                mode={mode}
                ready={layout.ready}
                nodes={nodes}
                edges={edges}
                selected={picked}
                onSelect={(id) => {
                    setPicked(id);
                    setOpen(id !== null);
                }}
                onNodesChange={(changes) => edit((base) => ({ ...base, nodes: changes.applyTo(base.nodes) }))}
                onEdgesChange={(changes) => edit((base) => ({ ...base, edges: changes.applyTo(base.edges) }))}
                onConnect={(connection) =>
                    edit((base) => ({ ...base, edges: addEdge({ ...connection, type: 'state' }, base.edges) }))
                }
                legend={
                    <FlowLegend
                        label="States"
                        entries={[
                            { tone: 'ok', word: 'Done or reachable' },
                            { tone: 'warn', word: 'Waiting' },
                            { tone: 'bad', word: 'Failed' },
                        ]}
                    />
                }
            />
            {node ? (
                <FlowDetailSheet
                    open={open}
                    onOpenChange={setOpen}
                    kind={String(node.data.kind ?? node.type)}
                    title={node.label}
                >
                    <DefinitionList
                        items={[
                            { id: 'id', label: 'Id', value: <code>{node.id}</code> },
                            { id: 'type', label: 'Node type', value: node.type },
                        ]}
                    />
                </FlowDetailSheet>
            ) : null}
        </>
    );
}

/** A nested work plan. */
export function FlowNestedExample() {
    return <FlowExample preset="nested" />;
}

/** A mapping pipeline. */
export function FlowPipelineExample() {
    return <FlowExample preset="pipeline" />;
}

/** A federation hub. */
export function FlowHubExample() {
    return <FlowExample preset="hub" />;
}
