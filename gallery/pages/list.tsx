// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { UsersIcon } from 'lucide-react';
import { useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { DataTableFacet } from '@/components/data-table-facet';
import type { DataTablePage, PageSize } from '@/components/data-table-pager';
import { EmptyState } from '@/components/empty-state';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { PersonSummary } from '@/components/person-summary';
import { SegmentedChoice } from '@/components/segmented-choice';
import { StatusBadge } from '@/components/status-badge';
import { buttonVariants } from '@/components/ui/button';

import { demoRows, type DemoRow } from './rows';

const columns: DataTableColumn<DemoRow>[] = [
    {
        accessorKey: 'name',
        header: 'Person',
        cell: ({ row }) => (
            <PersonSummary
                name={row.original.name}
                birthDate={row.original.born}
                sex={row.original.sex}
                id={row.original.id}
                href="?page=detail"
            />
        ),
    },
    { accessorKey: 'records', header: 'Records', enableSorting: false, meta: { phone: 'hide' } },
    {
        accessorKey: 'sources',
        header: 'Sources',
        enableSorting: false,
        meta: { phone: 'under' },
        cell: ({ row }) =>
            row.original.sources ? (
                <AppLink href="?page=system" className="underline underline-offset-4">
                    {row.original.sources}
                </AppLink>
            ) : null,
    },
    {
        accessorKey: 'state',
        header: 'State',
        enableSorting: false,
        meta: { phone: 'under' },
        cell: ({ row }) => <StatusBadge tone={row.original.tone}>{row.original.state}</StatusBadge>,
    },
    { accessorKey: 'updated', header: 'Last change', meta: { phone: 'hide' } },
];

const stateFilters = [
    { value: 'active', label: 'Active', count: 301, tone: 'ok' },
    { value: 'review', label: 'Needs review', count: 9, tone: 'warn' },
    { value: 'merged', label: 'Merged', count: 2, tone: 'info' },
] as const;

/** A list page: the header with its More menu, the toolbar, the table with a row menu, and paging. */
export function ListExample() {
    const [view, setView] = useState<{ index: number; size: PageSize }>({ index: 0, size: 25 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
    const [query, setQuery] = useState('');
    const [states, setStates] = useState<string[]>([]);
    const [searchBy, setSearchBy] = useState('name');
    // The gallery filters in memory; a console asks its server for the window and the total.
    const picked = stateFilters.filter((filter) => states.includes(filter.value));
    const total = picked.length > 0 ? picked.reduce((sum, filter) => sum + filter.count, 0) : 312;
    const page: DataTablePage = { ...view, total };
    const rows = demoRows(page.index, page.size, total).map((row, n) => {
        const filter = picked[n % Math.max(1, picked.length)];
        return filter ? { ...row, state: filter.label, tone: filter.tone } : row;
    });
    return (
        <>
            <PageHeader
                title="Persons"
                description="Every person this server knows, latest change first."
                primary={
                    <AppLink href="?page=form" className={buttonVariants()}>
                        Find a person
                    </AppLink>
                }
                more={[
                    { id: 'export', label: 'Export CSV', onSelect: () => undefined },
                    { id: 'audit', label: 'Open audit trail', href: '?page=audit-trail' },
                ]}
            />
            <DataTable<DemoRow>
                caption="Persons"
                columns={columns}
                rows={rows}
                rowId={(row) => row.id}
                page={page}
                sorting={sorting}
                onPageChange={setView}
                onSortingChange={setSorting}
                search={{
                    kind: 'submit',
                    value: query,
                    onChange: setQuery,
                    onSubmit: () => setView({ index: 0, size: view.size }),
                    placeholder:
                        searchBy === 'name' ? 'Name and birth date, as written on the card' : 'Search by person id',
                }}
                filters={
                    <>
                        <SegmentedChoice
                            label="Search by"
                            name="search-by"
                            choices={[
                                { value: 'name', label: 'Name' },
                                { value: 'id', label: 'Person id' },
                            ]}
                            value={searchBy}
                            onChange={setSearchBy}
                        />
                        <DataTableFacet
                            title="State"
                            clearLabel="Clear filter"
                            options={stateFilters}
                            selected={states}
                            onChange={(next) => {
                                setStates(next);
                                setView({ index: 0, size: view.size });
                            }}
                        />
                    </>
                }
                optionalColumns={['sources', 'updated']}
                hiddenColumns={['updated']}
                // A merged person lives on in the person it was merged into, so its row offers no action.
                rowActions={(row) =>
                    row.state === 'Merged'
                        ? []
                        : [
                              { id: 'open', label: 'Open', href: '?page=detail' },
                              { id: 'history', label: 'History', href: '?page=audit-trail' },
                              { id: 'unlink', label: 'Unlink records…', destructive: true, onSelect: () => undefined },
                          ]
                }
                empty={<EmptyState icon={<UsersIcon aria-hidden="true" />} title="No persons match" />}
            />
        </>
    );
}
