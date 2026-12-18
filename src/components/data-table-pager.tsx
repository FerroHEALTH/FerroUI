// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMessages } from '@/i18n';

/** The page sizes a reader picks from. */
export const pageSizes = [25, 50, 100] as const;

/** A page size a reader picks. */
export type PageSize = (typeof pageSizes)[number];

/** The window the server sent: its zero-based page, its size and the rows in the whole list. */
export type DataTablePage = { index: number; size: PageSize; total: number };

/** The foot of shadcn's data table: the range, the page size and the four page buttons. */
export function DataTablePager({
    page,
    shown,
    onPageChange,
}: Readonly<{ page: DataTablePage; shown: number; onPageChange: (page: { index: number; size: PageSize }) => void }>) {
    const t = useMessages();
    const sizeLabel = useId();
    const pages = Math.max(1, Math.ceil(page.total / page.size));
    const from = page.total === 0 ? 0 : page.index * page.size + 1;
    const to = shown === 0 ? from : Math.min(page.total, from + shown - 1);
    const go = (index: number) => onPageChange({ index, size: page.size });
    const first = page.index <= 0;
    const last = page.index >= pages - 1;
    return (
        <div className="flex flex-wrap items-center justify-between gap-4 px-2">
            <p className="text-sm text-muted-foreground tabular-nums">{t.dataTable.range(from, to, page.total)}</p>
            <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                    <span id={sizeLabel} className="text-sm font-medium">
                        {t.dataTable.rowsPerPage}
                    </span>
                    <Select
                        items={pageSizes.map((size) => ({ value: String(size), label: String(size) }))}
                        value={String(page.size)}
                        onValueChange={(value: string | null) => {
                            const size = pageSizes.find((choice) => String(choice) === value);
                            if (size) onPageChange({ index: 0, size });
                        }}
                    >
                        <SelectTrigger size="sm" className="w-20" aria-labelledby={sizeLabel}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {pageSizes.map((size) => (
                                <SelectItem key={size} value={String(size)}>
                                    {size}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <p className="text-sm font-medium tabular-nums">{t.dataTable.page(page.index + 1, pages)}</p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={t.dataTable.first}
                        disabled={first}
                        onClick={() => go(0)}
                    >
                        <ChevronsLeftIcon aria-hidden="true" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={t.dataTable.previous}
                        disabled={first}
                        onClick={() => go(page.index - 1)}
                    >
                        <ChevronLeftIcon aria-hidden="true" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={t.dataTable.next}
                        disabled={last}
                        onClick={() => go(page.index + 1)}
                    >
                        <ChevronRightIcon aria-hidden="true" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon-sm"
                        aria-label={t.dataTable.last}
                        disabled={last}
                        onClick={() => go(pages - 1)}
                    >
                        <ChevronsRightIcon aria-hidden="true" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
