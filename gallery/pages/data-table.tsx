// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState } from 'react';

import { DataTable, type DataTableColumn, type DataTablePage } from '@/components/data-table';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';

import { demoRows, type DemoRow } from './rows';

const columns: DataTableColumn<DemoRow>[] = [
    { accessorKey: 'name', header: 'Name' },
    {
        accessorKey: 'state',
        header: 'State',
        cell: ({ row }) => <StatusBadge tone={row.original.tone}>{row.original.state}</StatusBadge>,
    },
    { accessorKey: 'updated', header: 'Updated' },
];

/** A list paged and sorted by the server, here by a stand-in that slices invented rows. */
export function DataTablePage() {
    const [page, setPage] = useState<DataTablePage>({ index: 0, size: 25, total: 312 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
    return (
        <DataTable<DemoRow>
            caption="Work plans"
            columns={columns}
            rows={demoRows(page.index, page.size)}
            rowId={(row) => row.id}
            page={page}
            sorting={sorting}
            onPageChange={(next) => setPage({ ...page, ...next })}
            onSortingChange={setSorting}
            empty={<EmptyState icon={null} title="No work plans yet" />}
        />
    );
}
