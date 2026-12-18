// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    DataTable,
    EmptyState,
    StatusBadge,
    type DataTableColumn,
    type DataTablePage,
    type Tone,
} from '@ferrohealth/ui';
import { Head, router } from '@inertiajs/react';
import { InboxIcon, LayersIcon } from 'lucide-react';

import { ConsoleLayout } from '@/layouts/console-layout';

/** One row of the list as the server's view model sends it. */
type Row = { id: string; name: string; state: string; tone: Tone; updated: string };

/** The page's props: one window of the list and the order the server sorted it in. */
type Props = { rows: Row[]; page: DataTablePage; sort: { id: string; desc: boolean } | null };

const columns: DataTableColumn<Row>[] = [
    { accessorKey: 'name', header: 'Name' },
    {
        accessorKey: 'state',
        header: 'State',
        cell: ({ row }) => <StatusBadge tone={row.original.tone}>{row.original.state}</StatusBadge>,
    },
    { accessorKey: 'updated', header: 'Updated' },
];

// Asks the server for another window of the list, keeping the scroll and the page state.
function visit(query: Record<string, string | number>) {
    router.get(window.location.pathname, query, { preserveScroll: true, preserveState: true });
}

/** A list page: the server pages and sorts, and the table asks for another window through Inertia. */
export default function ListPage({ rows, page, sort }: Props) {
    const sortQuery: Record<string, string> = sort ? { sort: sort.id, direction: sort.desc ? 'desc' : 'asc' } : {};
    return (
        <ConsoleLayout
            product={{ name: 'Product', logo: <LayersIcon aria-hidden="true" className="size-4" />, homeUrl: '/' }}
            areas={[{ title: 'Items', url: '/items', isActive: true }]}
            crumbs={[{ title: 'Items' }]}
        >
            <Head title="Items" />
            <h1 className="text-2xl font-semibold">Items</h1>
            <DataTable<Row>
                caption="Items"
                columns={columns}
                rows={rows}
                rowId={(row) => row.id}
                page={page}
                sorting={sort ? [sort] : []}
                onPageChange={(next) => visit({ ...sortQuery, page: next.index + 1, per_page: next.size })}
                onSortingChange={(next) => {
                    const first = next[0];
                    visit(
                        first
                            ? { sort: first.id, direction: first.desc ? 'desc' : 'asc', per_page: page.size }
                            : { per_page: page.size },
                    );
                }}
                empty={<EmptyState icon={<InboxIcon aria-hidden="true" />} title="No items yet" />}
            />
        </ConsoleLayout>
    );
}
