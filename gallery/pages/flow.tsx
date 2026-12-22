// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { addEdge, type Edge, type Node } from '@xyflow/react';
import { useMemo, useState } from 'react';

import { DefinitionList } from '@/components/definition-list';
import { PageHeader } from '@/components/page-header';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
    FlowDetailPanel,
    FlowLegend,
    FlowView,
    useElkLayout,
    type FlowGraph,
    type FlowMode,
    type FlowNodeSpec,
    type LayoutPreset,
    type LegendEntry,
} from '@/flow';

// Every plan, source and node below is invented for the gallery.
const step = (
    id: string,
    kind: string,
    title: string,
    extra: Record<string, unknown> = {},
    place: Partial<Pick<FlowNodeSpec, 'parentId' | 'lane' | 'partition' | 'place' | 'of'>> = {},
): FlowNodeSpec => ({ id, type: 'status', label: `${kind}: ${title}`, data: { kind, title, ...extra }, ...place });

const start: FlowNodeSpec = {
    id: 'start',
    type: 'event',
    label: 'Start',
    data: { event: 'start' },
    width: 40,
    height: 40,
};
const end: FlowNodeSpec = { id: 'end', type: 'event', label: 'End', data: { event: 'end' }, width: 40, height: 40 };
const choice = (tone?: string): FlowNodeSpec => ({
    id: 'qsofa',
    type: 'gateway',
    label: tone ? 'Choice: qSOFA 2 or more, confirmed' : 'Choice: qSOFA 2 or more',
    data: { question: 'qSOFA ≥ 2?', ...(tone ? { tone } : {}) },
    width: 40,
    height: 40,
});

const plan: FlowGraph = {
    nodes: [
        start,
        step('triage', 'Task', 'Triage', { line: 'Nurse · within 15 min' }),
        step('score', 'Decision call', 'qSOFA score 2.0.0', { line: 'acme.qsofa' }),
        choice(),
        {
            id: 'bundle',
            type: 'container',
            label: 'Parallel group: sepsis bundle',
            data: { tag: 'Parallel group · all' },
        },
        step('lactate', 'Task', 'Draw lactate', { line: 'Nurse · urgent' }, { parentId: 'bundle' }),
        step('cultures', 'Task', 'Blood cultures', { line: 'Before antibiotics' }, { parentId: 'bundle' }),
        step('fluids', 'Task', 'Give fluids', { line: '30 ml/kg', repeat: '× 3' }, { parentId: 'bundle' }),
        step('reassess', 'Timer', 'Re-assess in 4 h', { line: 'After the choice' }),
        end,
    ],
    edges: [
        { id: 'e1', source: 'start', target: 'triage' },
        { id: 'e2', source: 'triage', target: 'score' },
        { id: 'e3', source: 'score', target: 'qsofa' },
        { id: 'e4', source: 'qsofa', target: 'lactate', type: 'branch', label: 'Yes' },
        { id: 'e5', source: 'qsofa', target: 'cultures', type: 'branch', label: 'Yes' },
        { id: 'e6', source: 'qsofa', target: 'reassess', type: 'branch', label: 'No' },
        { id: 'e7', source: 'cultures', target: 'fluids' },
        { id: 'e8', source: 'lactate', target: 'end' },
        { id: 'e9', source: 'fluids', target: 'end' },
        { id: 'e10', source: 'reassess', target: 'end' },
    ],
};

const execution: FlowGraph = {
    lanes: [
        { id: 'nurse', label: 'Nurse' },
        { id: 'physician', label: 'Physician' },
    ],
    nodes: [
        { ...start, lane: 'nurse' },
        step('triage', 'Task', 'Triage', { tone: 'ok', state: 'Completed 09:20' }, { lane: 'nurse' }),
        step(
            'score',
            'Decision call',
            'qSOFA score 2.0.0',
            { tone: 'ok', state: 'Completed 09:58' },
            { lane: 'nurse' },
        ),
        { ...choice('ok'), lane: 'nurse' },
        step('lactate', 'Task', 'Draw lactate', { tone: 'warn', state: 'Overdue 12 min' }, { lane: 'nurse' }),
        step('reassess', 'Timer', 'Re-assess in 4 h', { state: 'Not reached', reached: false }, { lane: 'nurse' }),
        step('antibiotics', 'Task', 'Start antibiotics', { tone: 'info', state: 'Available' }, { lane: 'physician' }),
        step('review', 'Task', 'Review lactate', { state: 'Planned', reached: false }, { lane: 'physician' }),
        { ...end, lane: 'physician' },
    ],
    edges: [
        { id: 'x1', source: 'start', target: 'triage' },
        { id: 'x2', source: 'triage', target: 'score' },
        { id: 'x3', source: 'score', target: 'qsofa' },
        { id: 'x4', source: 'qsofa', target: 'lactate', type: 'branch', label: 'Yes' },
        { id: 'x5', source: 'qsofa', target: 'antibiotics', type: 'branch', label: 'Yes' },
        {
            id: 'x6',
            source: 'qsofa',
            target: 'reassess',
            type: 'branch',
            data: { reached: false },
            label: 'No',
            ariaLabel: 'No, not taken',
        },
        { id: 'x7', source: 'lactate', target: 'review', data: { reached: false } },
        { id: 'x8', source: 'antibiotics', target: 'end', data: { reached: false } },
        { id: 'x9', source: 'review', target: 'end', data: { reached: false } },
    ],
};

const pipeline: FlowGraph = {
    nodes: [
        step('in', 'Source', 'HL7 v2 ADT', { line: 'MLLP · 2575' }),
        step('parse', 'Step', 'Parse', { tone: 'ok', state: '1,204 today' }),
        step('map', 'Step', 'Map to openEHR', { tone: 'ok', state: '1,198 today' }),
        step('term', 'Step', 'Look up codes', { tone: 'bad', state: '3 refused' }),
        step('commit', 'Target', 'Commit to the CDR', { line: 'ITS-REST 1.1.0' }),
    ],
    edges: [
        { id: 'p1', source: 'in', target: 'parse' },
        { id: 'p2', source: 'parse', target: 'map' },
        { id: 'p3', source: 'map', target: 'term' },
        { id: 'p4', source: 'term', target: 'commit', label: 'retrying', data: { tone: 'bad' } },
    ],
};

// A concept map from one code system to another, each relationship drawn on its edge; the nodes are as wide as the canvas draws them.
const sources = [
    ['T90', 'Diabetes non-insulin dependent'],
    ['T89', 'Diabetes insulin dependent'],
    ['K86', 'Hypertension uncomplicated'],
    ['R96', 'Asthma'],
];
const targets = [
    ['44054006', 'Type 2 diabetes mellitus'],
    ['46635009', 'Type 1 diabetes mellitus'],
    ['38341003', 'Hypertensive disorder'],
    ['59621000', 'Essential hypertension'],
    ['195967001', 'Asthma'],
];
const relationships: [number, number, string][] = [
    [0, 0, 'Equivalent'],
    [1, 1, 'Equivalent'],
    [2, 2, 'Source is narrower than target'],
    [2, 3, 'Source is broader than target'],
    [3, 4, 'Related to'],
];
const mapping: FlowGraph = {
    nodes: [
        ...sources.map(([code = '', title = '']) => ({
            ...step(`source-${code}`, `ICPC-2 ${code}`, title),
            width: 210,
        })),
        ...targets.map(([code = '', title = '']) => ({
            ...step(`target-${code}`, `SNOMED CT ${code}`, title),
            width: 210,
        })),
    ],
    edges: relationships.map(([from, to, relationship]) => ({
        id: `map-${from}-${to}`,
        source: `source-${sources[from]?.[0] ?? ''}`,
        target: `target-${targets[to]?.[0] ?? ''}`,
        label: relationship,
    })),
};

const peers = ['Hospital A', 'Hospital B', 'GP network', 'Laboratory', 'Pharmacy', 'Registry'];
const hub: FlowGraph = {
    nodes: [
        ...peers.map((name, index) =>
            step(
                `peer-${index}`,
                index < 3 ? 'Consumer' : 'Source',
                name,
                { tone: index === 4 ? 'bad' : 'ok', state: index === 4 ? 'Unreachable' : 'Reachable' },
                { partition: index < 3 ? 0 : 2 },
            ),
        ),
        step('broker', 'Federation', 'Acme broker', { line: '6 peers' }, { partition: 1 }),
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

const callers = ['Invented EPD', 'Contact point', 'Patient portal'];
const services = ['Record locator', 'Identity', 'Consent', 'Audit'];
const organisations = ['Hospital A', 'GP network', 'Laboratory', 'Pharmacy'];
// Each organisation's nodes: an invented id and its last answer time, or none for a node in trouble.
const members: readonly (readonly (readonly [string, string | null])[])[] = [
    [
        ['hospital-a-1', '120 ms'],
        ['hospital-a-2', '180 ms'],
    ],
    [['gp-network-1', '240 ms']],
    [
        ['laboratory-1', null],
        ['laboratory-2', '310 ms'],
        ['laboratory-3', '290 ms'],
    ],
    [['pharmacy-1', '150 ms']],
];
const topology: FlowGraph = {
    nodes: [
        ...callers.map((name, index) =>
            step(`caller-${index}`, 'Caller', name, { line: 'Practitioner tokens' }, { place: 'top' }),
        ),
        step('gateway', 'Gateway', 'Invented gateway', { line: '640 ms / 1.9 s' }, { place: 'centre' }),
        ...services.map((name, index) =>
            step(`service-${index}`, 'Service', name, { tone: 'ok', state: 'Reachable' }, { place: 'left' }),
        ),
        ...organisations.flatMap((name, index) => [
            step(
                `organisation-${index}`,
                'Organisation',
                name,
                { line: (members[index]?.length ?? 0) === 1 ? '1 node' : `${members[index]?.length ?? 0} nodes` },
                { place: 'right' },
            ),
            ...(members[index] ?? []).map(([id, time]): FlowNodeSpec => ({
                id,
                type: 'status',
                label: `Node: ${id}, ${time ?? 'no answer'}`,
                data: { title: id, line: time ?? 'No answer', tone: time ? 'ok' : 'bad' },
                place: 'outer',
                of: `organisation-${index}`,
            })),
        ]),
    ],
    edges: [
        ...callers.map((_, index) => ({ id: `in-${index}`, source: `caller-${index}`, target: 'gateway' })),
        ...services.map((_, index) => ({ id: `use-${index}`, source: 'gateway', target: `service-${index}` })),
        ...organisations.map((_, index) => ({
            id: `ask-${index}`,
            source: 'gateway',
            target: `organisation-${index}`,
        })),
        ...members.flatMap((group, index) =>
            group.map(([id, time]) => ({
                id: `holds-${id}`,
                source: `organisation-${index}`,
                target: id,
                ...(time ? {} : { data: { tone: 'bad' } }),
            })),
        ),
    ],
    headings: { left: 'Used by the gateway', right: 'Organisations asked', outer: 'Their nodes' },
};

// With `ordered`, the outline reads the graph in the order of its nodes, as the page means it.
type Example = {
    title: string;
    label: string;
    preset: LayoutPreset;
    graph: FlowGraph;
    legend: LegendEntry[];
    ordered?: boolean;
};

const examples = {
    plan: {
        title: 'Sepsis screening',
        label: 'Work plan: sepsis screening',
        preset: 'nested',
        graph: plan,
        legend: [],
    },
    execution: {
        title: 'Sepsis screening, execution 1',
        label: 'Execution: sepsis screening',
        preset: 'pipeline',
        graph: execution,
        legend: [
            { tone: 'ok', word: 'Completed' },
            { tone: 'info', word: 'Available or underway' },
            { tone: 'warn', word: 'Overdue' },
            { word: 'Planned or not reached' },
        ],
    },
    pipeline: {
        title: 'Admissions feed',
        label: 'Mapping flow: admissions feed',
        preset: 'pipeline',
        graph: pipeline,
        legend: [
            { tone: 'ok', word: 'Running' },
            { tone: 'bad', word: 'Refusing' },
        ],
    },
    mapping: {
        title: 'ICPC-2 to SNOMED CT',
        label: 'Concept map: ICPC-2 to SNOMED CT',
        preset: 'pipeline',
        graph: mapping,
        legend: [],
    },
    columns: {
        title: 'Topology',
        label: 'Federation topology, top to bottom',
        preset: 'columns',
        graph: topology,
        legend: [
            { tone: 'ok', word: 'Reachable' },
            { tone: 'bad', word: 'Unreachable' },
        ],
        ordered: true,
    },
    hub: {
        title: 'Federation',
        label: 'Federation topology',
        preset: 'hub',
        graph: hub,
        legend: [
            { tone: 'ok', word: 'Reachable' },
            { tone: 'bad', word: 'Unreachable' },
        ],
    },
} satisfies Record<string, Example>;

/** One flow of the layer, laid out by its preset, in read or edit mode, with the picked node beside it. */
function FlowExample({ example }: Readonly<{ example: Example }>) {
    const { title, label, preset, graph, legend, ordered } = example;
    const outline = useMemo(
        () => (ordered ? graph.nodes.map((each) => ({ id: each.id, label: each.label, children: [] })) : undefined),
        [graph, ordered],
    );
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
    const node = graph.nodes.find((each) => each.id === picked);
    const kind = typeof node?.data.kind === 'string' ? node.data.kind : node?.place === 'outer' ? 'Node' : node?.type;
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
                outline={outline}
                nodes={nodes.map((each) => (each.id === picked ? { ...each, selected: true } : each))}
                edges={edges}
                selected={picked}
                onSelect={setPicked}
                // In read mode the gallery takes no node changes, as a read-only console does.
                onNodesChange={
                    mode === 'edit'
                        ? (changes) => edit((base) => ({ ...base, nodes: changes.applyTo(base.nodes) }))
                        : undefined
                }
                onEdgesChange={
                    mode === 'edit'
                        ? (changes) => edit((base) => ({ ...base, edges: changes.applyTo(base.edges) }))
                        : undefined
                }
                onConnect={(connection) =>
                    edit((base) => ({ ...base, edges: addEdge({ ...connection, type: 'state' }, base.edges) }))
                }
                legend={legend.length > 0 ? <FlowLegend label="States" entries={legend} /> : undefined}
                detail={
                    node && kind ? (
                        <FlowDetailPanel kind={kind} title={node.label} id={node.id}>
                            <DefinitionList
                                items={[
                                    { id: 'type', label: 'Node type', value: node.type },
                                    { id: 'lane', label: 'Lane', value: node.lane ?? 'None' },
                                ]}
                            />
                        </FlowDetailPanel>
                    ) : undefined
                }
            />
        </>
    );
}

/** A work plan whose parallel group holds its steps. */
export function FlowPlanExample() {
    return <FlowExample example={examples.plan} />;
}

/** An execution in its performers' lanes, each step with its state. */
export function FlowExecutionExample() {
    return <FlowExample example={examples.execution} />;
}

/** A mapping pipeline. */
export function FlowPipelineExample() {
    return <FlowExample example={examples.pipeline} />;
}

/** A concept map, two columns with the relationship on every edge. */
export function FlowMappingExample() {
    return <FlowExample example={examples.mapping} />;
}

/** A federation hub. */
export function FlowHubExample() {
    return <FlowExample example={examples.hub} />;
}

/** A federation read top to bottom: callers above the gateway, its services and organisations beside it. */
export function FlowColumnsExample() {
    return <FlowExample example={examples.columns} />;
}
