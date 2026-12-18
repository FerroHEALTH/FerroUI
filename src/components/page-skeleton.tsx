// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { Skeleton } from '@/components/ui/skeleton';
import { useMessages } from '@/i18n';

/**
 * The loading state of a list page: the toolbar and the rows of the table as shadcn skeletons,
 * marked busy with a name that says what loads.
 */
export function TableSkeleton({
    label,
    rows = 10,
    columns = 5,
}: Readonly<{ label?: string; rows?: number; columns?: number }>) {
    const t = useMessages();
    return (
        <output aria-busy="true" aria-label={label ?? t.common.loading} className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-24" />
                <Skeleton className="ml-auto h-8 w-20" />
            </div>
            <div className="flex flex-col overflow-hidden rounded-lg border">
                <Skeleton className="h-10 rounded-none" />
                {Array.from({ length: rows }, (_row, row) => (
                    <div key={`row-${row}`} className="flex items-center gap-4 border-t px-4 py-3">
                        {Array.from({ length: columns }, (_cell, column) => (
                            <Skeleton key={`cell-${column}`} className={column === 0 ? 'h-4 w-1/4' : 'h-4 flex-1'} />
                        ))}
                    </div>
                ))}
            </div>
            <Skeleton className="h-8 w-72 self-end" />
        </output>
    );
}
