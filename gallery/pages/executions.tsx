// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { WorkflowIcon } from 'lucide-react';
import { useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import type { DataTableOpenEndedPage, PageSize } from '@/components/data-table-pager';
import { EmptyState } from '@/components/empty-state';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { StatusBadge, type Tone } from '@/components/status-badge';

type Execution = { id: string; plan: string; state: [Tone, string]; ended: string };

const plans = ['Sepsis screening', 'Post-operative care', 'Medication review', 'Discharge planning'];
const states: [Tone, string][] = [
    ['ok', 'Completed'],
    ['neutral', 'Cancelled'],
    ['bad', 'Failed'],
];

// The gallery holds 130 ended executions; the server it stands for knows only whether a next page exists.
const held = 130;

function executions(index: number, size: PageSize): Execution[] {
    return Array.from({ length: Math.max(0, Math.min(size, held - index * size)) }, (_, offset) => {
        const n = index * size + offset;
        return {
            id: `exec-${String(9000 - n)}`,
            plan: plans[n % plans.length] ?? 'Sepsis screening',
            state: states[n % 7 === 3 ? 2 : n % 5 === 1 ? 1 : 0] ?? ['ok', 'Completed'],
            ended: `${String(21 - Math.floor(n / 24)).padStart(2, '0')} Dec ${String(23 - (n % 24)).padStart(2, '0')}:10`,
        };
    });
}

const columns: DataTableColumn<Execution>[] = [
    {
        accessorKey: 'plan',
        header: 'Work plan',
        enableSorting: false,
        cell: ({ row }) => <AppLink href="?page=flow-execution">{row.original.plan}</AppLink>,
    },
    {
        accessorKey: 'state',
        header: 'State',
        enableSorting: false,
        meta: { phone: 'under' },
        cell: ({ row }) => <StatusBadge tone={row.original.state[0]}>{row.original.state[1]}</StatusBadge>,
    },
    { accessorKey: 'ended', header: 'Ended', enableSorting: false },
];

/** A list the server pages by a continuation: the pager has Previous and Next and names no total. */
export function ExecutionsExample() {
    const [view, setView] = useState<{ index: number; size: PageSize }>({ index: 0, size: 25 });
    const page: DataTableOpenEndedPage = { ...view, more: (view.index + 1) * view.size < held };
    return (
        <>
            <PageHeader title="Executions" />
            <PageTabs
                label="Executions by state"
                tabs={[
                    { title: 'Running', href: '?page=executions&state=running' },
                    { title: 'Ended', href: '?page=executions', isActive: true },
                    { title: 'All', href: '?page=executions&state=all' },
                ]}
            />
            <DataTable<Execution>
                caption="Ended executions"
                columns={columns}
                rows={executions(page.index, page.size)}
                rowId={(row) => row.id}
                page={page}
                sorting={[]}
                onPageChange={setView}
                onSortingChange={() => undefined}
                empty={<EmptyState icon={<WorkflowIcon aria-hidden="true" />} title="No executions" />}
            />
        </>
    );
}
