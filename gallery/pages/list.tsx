// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { UsersIcon } from 'lucide-react';
import { useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { DataTableFacet } from '@/components/data-table-facet';
import type { DataTablePage } from '@/components/data-table-pager';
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
    { accessorKey: 'records', header: 'Records', enableSorting: false },
    {
        accessorKey: 'sources',
        header: 'Sources',
        enableSorting: false,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.sources}</span>,
    },
    {
        accessorKey: 'state',
        header: 'State',
        enableSorting: false,
        cell: ({ row }) => <StatusBadge tone={row.original.tone}>{row.original.state}</StatusBadge>,
    },
    { accessorKey: 'updated', header: 'Last change' },
];

/** A list page: the header with its More menu, the toolbar, the table with a row menu, and paging. */
export function ListExample() {
    const [page, setPage] = useState<DataTablePage>({ index: 0, size: 25, total: 312 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
    const [query, setQuery] = useState('');
    const [states, setStates] = useState<string[]>([]);
    const [searchBy, setSearchBy] = useState('name');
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
                rows={demoRows(page.index, page.size)}
                rowId={(row) => row.id}
                page={page}
                sorting={sorting}
                onPageChange={(next) => setPage({ ...page, ...next })}
                onSortingChange={setSorting}
                search={{
                    value: query,
                    onChange: setQuery,
                    placeholder: searchBy === 'name' ? 'Filter by name' : 'Filter by person id',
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
                            options={[
                                { value: 'active', label: 'Active', count: 301 },
                                { value: 'review', label: 'Needs review', count: 9 },
                                { value: 'merged', label: 'Merged', count: 2 },
                            ]}
                            selected={states}
                            onChange={setStates}
                        />
                    </>
                }
                optionalColumns={['sources', 'updated']}
                rowActions={() => [
                    { id: 'open', label: 'Open', href: '?page=detail' },
                    { id: 'history', label: 'History', href: '?page=audit-trail' },
                    { id: 'unlink', label: 'Unlink records…', destructive: true, onSelect: () => undefined },
                ]}
                empty={<EmptyState icon={<UsersIcon aria-hidden="true" />} title="No persons match" />}
            />
        </>
    );
}
