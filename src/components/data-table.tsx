// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import {
    FlexRender,
    rowPaginationFeature,
    rowSortingFeature,
    tableFeatures,
    useTable,
    type ColumnDef,
    type PaginationState,
    type RowData,
    type SortingState,
    type Updater,
} from '@tanstack/react-table';
import {
    ArrowDownIcon,
    ArrowUpDownIcon,
    ArrowUpIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsLeftIcon,
    ChevronsRightIcon,
} from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMessages } from '@/i18n';

/** The table features a data table uses: paging and sorting, both done by the server. */
export const dataTableFeatures = tableFeatures({ rowPaginationFeature, rowSortingFeature });

/** A column of a data table, as TanStack Table defines it. */
export type DataTableColumn<TData extends RowData> = ColumnDef<typeof dataTableFeatures, TData>;

/** The page sizes a reader picks from. */
export const pageSizes = [25, 50, 100] as const;

/** The window the server sent: its zero-based page, its size and the rows in the whole list. */
export type DataTablePage = { index: number; size: (typeof pageSizes)[number]; total: number };

function resolve<T>(updater: Updater<T>, old: T): T {
    return typeof updater === 'function' ? (updater as (old: T) => T)(old) : updater;
}

/**
 * shadcn's data table over TanStack Table with paging and sorting on the server: the table shows
 * the rows it was sent and asks for another window through `onPageChange` and `onSortingChange`.
 */
export function DataTable<TData extends RowData>({
    caption,
    columns,
    rows,
    rowId,
    page,
    sorting,
    onPageChange,
    onSortingChange,
    empty,
}: {
    caption: string;
    columns: DataTableColumn<TData>[];
    rows: TData[];
    rowId: (row: TData) => string;
    page: DataTablePage;
    sorting: SortingState;
    onPageChange: (page: { index: number; size: DataTablePage['size'] }) => void;
    onSortingChange: (sorting: SortingState) => void;
    empty: ReactNode;
}) {
    const t = useMessages();
    const sizeLabel = useId();
    const pagination: PaginationState = { pageIndex: page.index, pageSize: page.size };
    const table = useTable({
        features: dataTableFeatures,
        data: rows,
        columns,
        getRowId: rowId,
        manualPagination: true,
        manualSorting: true,
        rowCount: page.total,
        state: { pagination, sorting },
        onPaginationChange: (updater) => {
            const next = resolve(updater, pagination);
            const size = pageSizes.find((choice) => choice === next.pageSize) ?? page.size;
            onPageChange({ index: next.pageIndex, size });
        },
        onSortingChange: (updater) => onSortingChange(resolve(updater, sorting)),
    });
    const pages = Math.max(1, table.getPageCount());
    const from = page.total === 0 ? 0 : page.index * page.size + 1;
    const to = rows.length === 0 ? from : Math.min(page.total, from + rows.length - 1);

    return (
        <div className="flex flex-col gap-4">
            <div className="overflow-x-auto rounded-lg border">
                <Table>
                    <TableCaption className="sr-only">{caption}</TableCaption>
                    <TableHeader className="bg-muted">
                        {table.getHeaderGroups().map((group) => (
                            <TableRow key={group.id}>
                                {group.headers.map((header) => {
                                    const sorted = header.column.getIsSorted();
                                    const label =
                                        typeof header.column.columnDef.header === 'string'
                                            ? header.column.columnDef.header
                                            : header.id;
                                    return (
                                        <TableHead
                                            key={header.id}
                                            aria-sort={
                                                sorted === 'asc'
                                                    ? 'ascending'
                                                    : sorted === 'desc'
                                                      ? 'descending'
                                                      : undefined
                                            }
                                        >
                                            {header.isPlaceholder ? null : header.column.getCanSort() ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="-ml-2"
                                                    aria-label={t.dataTable.sortBy(label)}
                                                    onClick={header.column.getToggleSortingHandler()}
                                                >
                                                    <FlexRender header={header} />
                                                    {sorted === 'asc' ? (
                                                        <ArrowUpIcon aria-hidden="true" />
                                                    ) : sorted === 'desc' ? (
                                                        <ArrowDownIcon aria-hidden="true" />
                                                    ) : (
                                                        <ArrowUpDownIcon aria-hidden="true" />
                                                    )}
                                                </Button>
                                            ) : (
                                                <FlexRender header={header} />
                                            )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {rows.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columns.length}>{empty}</TableCell>
                            </TableRow>
                        ) : (
                            table.getRowModel().rows.map((row) => (
                                <TableRow key={row.id}>
                                    {row.getAllCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            <FlexRender cell={cell} />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 px-2">
                <p className="text-sm text-muted-foreground tabular-nums">{t.dataTable.range(from, to, page.total)}</p>
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span id={sizeLabel} className="text-sm font-medium">
                            {t.dataTable.rowsPerPage}
                        </span>
                        <Select value={String(page.size)} onValueChange={(value) => table.setPageSize(Number(value))}>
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
                            size="icon"
                            aria-label={t.dataTable.first}
                            disabled={!table.getCanPreviousPage()}
                            onClick={() => table.setPageIndex(0)}
                        >
                            <ChevronsLeftIcon aria-hidden="true" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label={t.dataTable.previous}
                            disabled={!table.getCanPreviousPage()}
                            onClick={() => table.previousPage()}
                        >
                            <ChevronLeftIcon aria-hidden="true" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label={t.dataTable.next}
                            disabled={!table.getCanNextPage()}
                            onClick={() => table.nextPage()}
                        >
                            <ChevronRightIcon aria-hidden="true" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label={t.dataTable.last}
                            disabled={!table.getCanNextPage()}
                            onClick={() => table.setPageIndex(pages - 1)}
                        >
                            <ChevronsRightIcon aria-hidden="true" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
