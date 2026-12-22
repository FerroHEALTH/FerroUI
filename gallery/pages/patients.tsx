// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import type { PageSize } from '@/components/data-table-pager';
import { AppLink } from '@/components/link';
import { MaskedIdentifier } from '@/components/masked-identifier';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';

type Patient = {
    id: string;
    name: string | null;
    born: string | null;
    sex: string | null;
    subject: string;
    ehr: string;
    compositions: number;
    committed: string | null;
    status: 'Queryable' | 'Not queryable' | 'Not modifiable';
};

// A name of 71 characters, as a record really holds, and a value of 200 beside it.
const longName = 'Wilhelmina Theodora van Voorbeeld-Verzonnen tot Nergenshuizen en Elders';
const longerName = `${longName}, also written as ${longName}, known since birth as Mina`.padEnd(200, ' or Mientje');
// Sixty characters with nowhere to break.
const longSubject = 'urn:example:invented:0123456789abcdef0123456789abcdef0123456';

const names = ['Jordan Sample', longName, 'Robin Example-Placeholder', null, 'Sam Invented'];
const born = ['18 Apr 2013', '14 Mar 1990', '2 Dec 1931', null, '22 Sep 2001'];
const sexes = ['Female', 'Male', null, 'Female', 'Male'];
const statuses = ['Queryable', 'Queryable', 'Not modifiable', 'Not queryable', 'Queryable'] as const;

const patients: Patient[] = Array.from({ length: 50 }, (_, n) => ({
    id: `invented-${1000 + n}`,
    name: n === 45 ? longerName : (names[n % names.length] ?? null),
    born: born[n % born.length] ?? null,
    sex: sexes[n % sexes.length] ?? null,
    subject: n % 7 === 3 ? longSubject : 'urn:oid:2.999.7.1',
    ehr: `${(0x1a29e2b0 + n * 7919).toString(16)}…`,
    compositions: n % 13,
    committed: n % 5 === 3 ? null : 'Today 15:30',
    status: statuses[n % statuses.length] ?? 'Queryable',
}));

const columns: DataTableColumn<Patient>[] = [
    {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) =>
            row.original.name === null ? null : (
                <AppLink href="?page=detail" className="font-medium hover:underline">
                    {row.original.name}
                </AppLink>
            ),
    },
    { accessorKey: 'born', header: 'Born', enableSorting: false, meta: { oneLine: true } },
    { accessorKey: 'sex', header: 'Sex', enableSorting: false, meta: { oneLine: true } },
    {
        accessorKey: 'subject',
        header: 'Subject',
        enableSorting: false,
        cell: ({ row }) => (
            <div className="flex flex-col items-start gap-1">
                <span className="max-w-32 truncate text-muted-foreground" title={row.original.subject}>
                    {row.original.subject}
                </span>
                <MaskedIdentifier
                    label="subject"
                    last={row.original.id.slice(-4)}
                    reveal={() => Promise.resolve(`2.999.7.1.${row.original.id}-of-an-invented-registry`)}
                />
            </div>
        ),
    },
    {
        accessorKey: 'ehr',
        header: 'EHR id',
        enableSorting: false,
        meta: { oneLine: true },
        cell: ({ row }) => <code className="font-mono">{row.original.ehr}</code>,
    },
    { accessorKey: 'compositions', header: 'Compositions', enableSorting: false, meta: { oneLine: true } },
    { accessorKey: 'committed', header: 'Last commit', enableSorting: false, meta: { oneLine: true } },
    {
        accessorKey: 'status',
        header: 'Status',
        enableSorting: false,
        meta: { oneLine: true },
        cell: ({ row }) => (
            <StatusBadge tone={row.original.status === 'Queryable' ? 'ok' : 'warn'}>{row.original.status}</StatusBadge>
        ),
    },
];

/** A table with content of real size: long names, an unbroken identifier, empty cells and fifty rows. */
export function PatientsExample() {
    const [page, setPage] = useState<{ index: number; size: PageSize }>({ index: 0, size: 50 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
    return (
        <>
            <PageHeader title="Patients" description="Every record this server holds." />
            <DataTable<Patient>
                caption="Patients"
                columns={columns}
                rows={patients}
                rowId={(row) => row.id}
                page={{ ...page, total: 420 }}
                sorting={sorting}
                onPageChange={setPage}
                onSortingChange={setSorting}
                empty={null}
                rowActions={() => [
                    { id: 'open', label: 'Open', href: '?page=detail' },
                    { id: 'audit', label: 'Open audit trail', href: '?page=audit-trail' },
                ]}
            />
        </>
    );
}
