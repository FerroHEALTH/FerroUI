// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { SortingState } from '@tanstack/react-table';
import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import { DataTable, type DataTableColumn, type DataTableSearch } from '@/components/data-table';
import { type DataTablePage, type PageSize } from '@/components/data-table-pager';
import { AppLink } from '@/components/link';
import { DefinitionList, type Definition } from '@/components/definition-list';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useMessages, type Messages } from '@/i18n';

/**
 * One record of the audit trail as the server words it, with the details shown when it is picked.
 * `subjectHref` makes the subject a link to what it names.
 */
export type AuditEntry = {
    id: string;
    at: string;
    actor: string;
    action: string;
    subject?: string;
    subjectHref?: string;
    reason?: string;
    requestId: string;
    details?: readonly Definition[];
};

// The picked record, read by each time button as it draws, so a pick redraws the buttons and not the columns.
const Picked = createContext<{ picked: string | null; onPick: (id: string) => void }>({
    picked: null,
    onPick: () => undefined,
});

// The subject as code, a link through the console's link component when the entry names where it lives.
function Subject({ entry }: Readonly<{ entry: AuditEntry }>) {
    const code = <code className="text-xs">{entry.subject}</code>;
    return entry.subjectHref ? (
        <AppLink href={entry.subjectHref} className="text-link underline-offset-4 hover:underline">
            {code}
        </AppLink>
    ) : (
        code
    );
}

function PickTime({ entry }: Readonly<{ entry: AuditEntry }>) {
    const { picked, onPick } = use(Picked);
    return (
        <Button
            variant="link"
            size="sm"
            className="h-auto px-0 font-normal text-muted-foreground tabular-nums"
            aria-pressed={entry.id === picked}
            onClick={() => onPick(entry.id)}
        >
            {entry.at}
        </Button>
    );
}

/** The trail's columns; picking a time shows that record. */
function auditColumns(t: Messages, subjectLabel: string | undefined): DataTableColumn<AuditEntry>[] {
    return [
        {
            accessorKey: 'at',
            header: t.audit.at,
            cell: ({ row }) => <PickTime entry={row.original} />,
        },
        { accessorKey: 'actor', header: t.audit.actor, enableSorting: false },
        { accessorKey: 'action', header: t.audit.action, enableSorting: false },
        {
            accessorKey: 'subject',
            header: subjectLabel ?? t.audit.subject,
            enableSorting: false,
            cell: ({ row }) => <Subject entry={row.original} />,
        },
        {
            accessorKey: 'reason',
            header: t.audit.reason,
            enableSorting: false,
            cell: ({ row }) => <span className="text-muted-foreground">{row.original.reason}</span>,
        },
        {
            accessorKey: 'requestId',
            header: t.audit.request,
            enableSorting: false,
            cell: ({ row }) => <code className="text-xs">{row.original.requestId}</code>,
        },
    ];
}

/**
 * The audit trail of a product: who did what to which subject, when, why and in which request,
 * newest first, paged and filtered by the server. Picking a time shows that record's details.
 */
export function AuditTrail({
    entries,
    page,
    sorting,
    onPageChange,
    onSortingChange,
    subjectLabel,
    search,
    filters,
    empty,
}: Readonly<{
    entries: AuditEntry[];
    page: DataTablePage;
    sorting: SortingState;
    onPageChange: (page: { index: number; size: PageSize }) => void;
    onSortingChange: (sorting: SortingState) => void;
    subjectLabel?: string;
    search?: DataTableSearch;
    filters?: ReactNode;
    empty: ReactNode;
}>) {
    const t = useMessages();
    const [picked, setPicked] = useState<string | null>(null);
    const chosen = entries.find((entry) => entry.id === picked);
    const columns = useMemo(() => auditColumns(t, subjectLabel), [t, subjectLabel]);
    const pick = useMemo(
        () => ({ picked, onPick: (id: string) => setPicked((was) => (was === id ? null : id)) }),
        [picked],
    );
    return (
        <Picked value={pick}>
            <div className="flex flex-col gap-6">
                <DataTable<AuditEntry>
                    caption={t.audit.caption}
                    columns={columns}
                    rows={entries}
                    rowId={(entry) => entry.id}
                    page={page}
                    sorting={sorting}
                    onPageChange={onPageChange}
                    onSortingChange={onSortingChange}
                    search={search}
                    filters={filters}
                    optionalColumns={['reason']}
                    empty={empty}
                />
                {chosen ? (
                    <Card aria-live="polite">
                        <CardHeader>
                            <h2 className="text-base font-medium">
                                {chosen.action} · {chosen.at}
                            </h2>
                        </CardHeader>
                        <CardContent>
                            <DefinitionList
                                items={[
                                    { id: 'actor', label: t.audit.actor, value: chosen.actor },
                                    ...(chosen.subject
                                        ? [
                                              {
                                                  id: 'subject',
                                                  label: subjectLabel ?? t.audit.subject,
                                                  value: <Subject entry={chosen} />,
                                              },
                                          ]
                                        : []),
                                    ...(chosen.reason
                                        ? [{ id: 'reason', label: t.audit.reason, value: chosen.reason }]
                                        : []),
                                    { id: 'request', label: t.audit.request, value: <code>{chosen.requestId}</code> },
                                    ...(chosen.details ?? []),
                                ]}
                            />
                        </CardContent>
                    </Card>
                ) : null}
            </div>
        </Picked>
    );
}
