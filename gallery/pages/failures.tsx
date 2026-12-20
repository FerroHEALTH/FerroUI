// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CircleCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { DataTableFacet } from '@/components/data-table-facet';
import type { PageSize } from '@/components/data-table-pager';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Button } from '@/components/ui/button';

type Failure = {
    id: string;
    lane: string;
    mapping: string;
    reason: string;
    seen: string;
    tries: number;
    state: [Tone, string];
};

const failures: Failure[] = [
    {
        id: 'F-3108',
        lane: 'OMOP ETL',
        mapping: 'Body temperature',
        reason: 'unit_concept_id is required and the record has no unit',
        seen: '1 d ago',
        tries: 3,
        state: ['bad', 'Needs mapping change'],
    },
    {
        id: 'F-3107',
        lane: 'OMOP ETL',
        mapping: 'Body temperature',
        reason: 'unit_concept_id is required and the record has no unit',
        seen: '2 h ago',
        tries: 2,
        state: ['bad', 'Needs mapping change'],
    },
    {
        id: 'F-3106',
        lane: 'OMOP ETL',
        mapping: 'Diagnosis',
        reason: 'Concept not found in the vocabulary',
        seen: '2 h ago',
        tries: 1,
        state: ['bad', 'Needs mapping change'],
    },
    {
        id: 'F-3102',
        lane: 'FHIR facade',
        mapping: 'Lab result',
        reason: 'The CDR refused the commit: 409 version conflict',
        seen: '5 h ago',
        tries: 3,
        state: ['warn', 'Waiting to retry'],
    },
    {
        id: 'F-3099',
        lane: 'HL7 v2',
        mapping: 'ADT A08',
        reason: 'No program maps segment ZPV; message refused',
        seen: '9 h ago',
        tries: 1,
        state: ['bad', 'Needs mapping change'],
    },
    {
        id: 'F-3095',
        lane: 'Change feed',
        mapping: 'Problem list',
        reason: 'Consumer omop-feed parked the event after 5 passes',
        seen: '1 d ago',
        tries: 5,
        state: ['warn', 'Parked'],
    },
    {
        id: 'F-3090',
        lane: 'FHIR facade',
        mapping: 'Medication order',
        reason: 'Terminology server did not answer within 10 s',
        seen: '1 d ago',
        tries: 4,
        state: ['warn', 'Waiting to retry'],
    },
];

const columns: DataTableColumn<Failure>[] = [
    {
        accessorKey: 'reason',
        header: 'Failure',
        enableSorting: false,
        cell: ({ row }) => (
            <div className="flex min-w-64 flex-col gap-0.5 whitespace-normal">
                <span>{row.original.reason}</span>
                <span className="font-mono text-xs text-muted-foreground">{row.original.id}</span>
            </div>
        ),
    },
    { accessorKey: 'lane', header: 'Lane', enableSorting: false },
    { accessorKey: 'mapping', header: 'Mapping', enableSorting: false },
    { accessorKey: 'seen', header: 'First seen' },
    {
        accessorKey: 'tries',
        header: () => <span className="block text-right">Tries</span>,
        enableSorting: false,
        cell: ({ row }) => <span className="block text-right tabular-nums">{row.original.tries}</span>,
    },
    {
        accessorKey: 'state',
        header: 'State',
        enableSorting: false,
        cell: ({ row }) => <StatusBadge tone={row.original.state[0]}>{row.original.state[1]}</StatusBadge>,
    },
];

const lanes = [
    { value: 'OMOP ETL', label: 'OMOP ETL', count: 3 },
    { value: 'FHIR facade', label: 'FHIR facade', count: 2 },
    { value: 'HL7 v2', label: 'HL7 v2', count: 1 },
    { value: 'Change feed', label: 'Change feed', count: 1 },
];

/** The open failures of every lane, picked for one action on all, after BRIDGE-Failures. */
export function FailuresExample() {
    const [view, setView] = useState<{ index: number; size: PageSize }>({ index: 0, size: 25 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
    const [query, setQuery] = useState('');
    const [lane, setLane] = useState<string[]>([]);
    // The gallery opens with two rows picked, as the canvas does, so the capture shows the bar.
    const [selected, setSelected] = useState<string[]>(['F-3108', 'F-3107']);
    const rows = failures.filter((failure) => lane.length === 0 || lane.includes(failure.lane));
    return (
        <>
            <PageHeader
                title="Failures"
                description="Records the bridge could not map or deliver, from every lane. Ids and reasons only."
            />
            <PageTabs
                label="Failures by state"
                tabs={[
                    { title: 'Open', href: '?page=failures', isActive: true, count: failures.length },
                    { title: 'Resolved', href: '?page=failures&state=resolved' },
                    { title: 'Dismissed', href: '?page=failures&state=dismissed' },
                ]}
            />
            <DataTable<Failure>
                caption="Open failures"
                columns={columns}
                rows={rows}
                rowId={(row) => row.id}
                page={{ ...view, total: rows.length }}
                sorting={sorting}
                onPageChange={setView}
                onSortingChange={setSorting}
                search={{ kind: 'live', value: query, onChange: setQuery, placeholder: 'Filter failures' }}
                filters={
                    <DataTableFacet
                        title="Lane"
                        clearLabel="Clear filter"
                        options={lanes}
                        selected={lane}
                        onChange={setLane}
                    />
                }
                selection={{
                    selected,
                    onChange: setSelected,
                    label: (row) => `Select failure ${row.id}`,
                    actions: (
                        <>
                            <Button
                                size="sm"
                                onClick={() => {
                                    const picked = selected;
                                    setSelected([]);
                                    toast(`Retry queued for ${picked.length} failures`, {
                                        description: 'The lanes try them again within a minute.',
                                        action: { label: 'Undo', onClick: () => setSelected(picked) },
                                        // The gallery keeps the notice until it is closed, so a capture never races its timer.
                                        duration: Number.POSITIVE_INFINITY,
                                    });
                                }}
                            >
                                Retry
                            </Button>
                            <Button size="sm" variant="outline">
                                Assign
                            </Button>
                            <Button size="sm" variant="outline">
                                Dismiss
                            </Button>
                        </>
                    ),
                }}
                empty={<EmptyState icon={<CircleCheckIcon aria-hidden="true" />} title="No open failures" />}
            />
        </>
    );
}
