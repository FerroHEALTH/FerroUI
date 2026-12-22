// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { StatusBadge, type Tone } from '@/components/status-badge';

type Revision = { id: number; origin: string; reason: string; state: [Tone, string] };

const revisions: Revision[] = [
    { id: 5, origin: 'Import', reason: 'Consent rules from the policy file', state: ['info', 'Not applied'] },
    { id: 4, origin: 'Operator', reason: 'Rotate the client secret of node B', state: ['warn', 'Awaiting check'] },
    { id: 3, origin: 'Rollback to 1', reason: 'Not confirmed before its deadline', state: ['neutral', 'Earlier'] },
    { id: 2, origin: 'Operator', reason: 'Raise the timeout per node', state: ['neutral', 'Earlier'] },
    { id: 1, origin: 'File', reason: 'Seeded from the configuration file', state: ['neutral', 'Earlier'] },
];

const columns: DataTableColumn<Revision>[] = [
    { accessorKey: 'id', header: 'Rev.', enableSorting: false, meta: { oneLine: true } },
    { accessorKey: 'origin', header: 'Origin', enableSorting: false, meta: { phone: 'under' } },
    { accessorKey: 'reason', header: 'Reason', enableSorting: false },
    {
        accessorKey: 'state',
        header: 'State',
        enableSorting: false,
        meta: { oneLine: true },
        // A state of two words is one line on a desktop and wraps between them on a phone.
        cell: ({ row }) => (
            <StatusBadge
                tone={row.original.state[0]}
                className="max-sm:h-auto max-sm:text-left max-sm:whitespace-normal max-sm:wrap-normal"
            >
                {row.original.state[1]}
            </StatusBadge>
        ),
    },
];

/** A list whose first column is one digit, with another column's value under it on a phone. */
export function RevisionsExample() {
    return (
        <>
            <PageHeader title="Revisions" description="Each change is a revision: saved, then applied." />
            <DataTable<Revision>
                caption="Revisions"
                columns={columns}
                rows={revisions}
                rowId={(row) => String(row.id)}
                page={{ index: 0, size: 25, total: revisions.length }}
                sorting={[]}
                onPageChange={() => undefined}
                onSortingChange={() => undefined}
                rowActions={(row) => [
                    { id: 'open', label: 'Open', href: `?page=revisions&revision=${String(row.id)}` },
                ]}
                empty="No revisions"
            />
        </>
    );
}
