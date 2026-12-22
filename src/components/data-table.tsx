// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import {
    columnVisibilityFeature,
    FlexRender,
    metaHelper,
    rowPaginationFeature,
    rowSortingFeature,
    tableFeatures,
    useTable,
    type ColumnDef,
    type ColumnVisibilityState,
    type Cell,
    type Header,
    type RowData,
    type SortingState,
    type Updater,
} from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Columns3Icon, SearchIcon } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { ActionMenu, type MenuAction } from '@/components/action-menu';
import { DataTablePager, pageSizes, type DataTablePage, type PageSize } from '@/components/data-table-pager';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    type TablePhone,
} from '@/components/ui/table';
import { useMessages } from '@/i18n';

/**
 * The column options of a data table beyond TanStack's own, in `meta`: `oneLine` keeps a column of
 * short values on one line, as `TableCell`'s `oneLine`, and `phone` is `TableHead`'s `phone`.
 */
export type DataTableColumnMeta = { oneLine?: boolean; phone?: TablePhone };

/** The table features a data table uses: paging and sorting by the server, optional columns and the column options. */
export const dataTableFeatures = tableFeatures({
    rowPaginationFeature,
    rowSortingFeature,
    columnVisibilityFeature,
    columnMeta: metaHelper<DataTableColumnMeta>(),
});

/** A column of a data table, as TanStack Table defines it. */
export type DataTableColumn<TData extends RowData> = ColumnDef<typeof dataTableFeatures, TData>;

/**
 * The search box of the toolbar, of one of two kinds. A `live` search hands every change to
 * `onChange` and the server filters as the reader types. A `submit` search is a `search` element with a form that
 * calls `onSubmit` only on Enter or its Search button, for a search the server logs as a read.
 */
export type DataTableSearch =
    | { kind: 'live'; value: string; onChange: (value: string) => void; placeholder: string }
    | {
          kind: 'submit';
          value: string;
          onChange: (value: string) => void;
          onSubmit: (value: string) => void;
          placeholder: string;
      };

/**
 * The toolbar's search field, alone for a live search, or in a search form with its button. From
 * `sm` up it is as wide as its placeholder, three quarters of a `ch` a character since a "0" is wider
 * than most letters, at least 16 rem and never wider than its row.
 */
function SearchField({ search, label }: Readonly<{ search: DataTableSearch; label: string }>) {
    const fit = { '--placeholder-length': search.placeholder.length } as CSSProperties;
    const field = (
        <InputGroup
            style={fit}
            className="h-8 w-full min-w-0 sm:w-[max(16rem,calc(var(--placeholder-length)*0.75ch+3rem))] sm:max-w-full"
        >
            <InputGroupInput
                type="search"
                aria-label={search.placeholder}
                placeholder={search.placeholder}
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
            />
            <InputGroupAddon>
                <SearchIcon aria-hidden="true" />
            </InputGroupAddon>
        </InputGroup>
    );
    if (search.kind === 'live') return field;
    return (
        <search aria-label={search.placeholder} className="w-full min-w-0 sm:w-auto sm:max-w-full">
            <form
                className="flex min-w-0 items-center gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    search.onSubmit(search.value);
                }}
            >
                {field}
                <Button type="submit" variant="outline" size="sm">
                    {label}
                </Button>
            </form>
        </search>
    );
}

/**
 * Rows the reader picked for one action on all of them: the picked rows' ids (`rowId`), each row's
 * checkbox name, and the actions the selection bar offers while any row is picked.
 */
export type DataTableSelection<TData extends RowData> = {
    selected: readonly string[];
    onChange: (selected: string[]) => void;
    label: (row: TData) => string;
    actions: ReactNode;
};

const selectId = 'select';

const rowActionsId = 'row-actions';

function resolve<T>(updater: Updater<T>, old: T): T {
    return typeof updater === 'function' ? (updater as (old: T) => T)(old) : updater;
}

type DataTableCell<TData extends RowData> = Cell<typeof dataTableFeatures, TData, unknown>;

type DataTableHeader<TData extends RowData> = Header<typeof dataTableFeatures, TData, unknown>;

function titleOf<TData extends RowData>({ column }: DataTableHeader<TData> | DataTableCell<TData>): string {
    return typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id;
}

function phoneOf<TData extends RowData>({ column }: DataTableHeader<TData> | DataTableCell<TData>) {
    return column.columnDef.meta?.phone;
}

// The first data column names the row, so it is never narrower than a name reads well in; the
// checkboxes and the row menu are as wide as their control.
function classOf<TData extends RowData>(
    cell: DataTableCell<TData>,
    lead: DataTableCell<TData> | undefined,
): string | undefined {
    if (cell.column.id === selectId || cell.column.id === rowActionsId) return 'w-8 min-w-8 sm:min-w-8';
    return cell === lead && !cell.column.columnDef.meta?.oneLine ? 'min-w-32 sm:min-w-40' : undefined;
}

/**
 * The columns with a last one that holds each row's ⋯ menu, or the columns as they are when no row
 * has an action. A row with none keeps an empty cell the menu button's size, so the rows stay level.
 */
function withRowActions<TData extends RowData>(
    columns: DataTableColumn<TData>[],
    rowActions: (row: TData) => readonly MenuAction[],
    rows: readonly TData[],
    label: string,
): DataTableColumn<TData>[] {
    if (!rows.some((row) => rowActions(row).length > 0)) return columns;
    return [
        ...columns,
        {
            id: rowActionsId,
            header: () => <span className="sr-only">{label}</span>,
            enableSorting: false,
            cell: ({ row }) => {
                const actions = rowActions(row.original);
                return (
                    <div className="flex justify-end">
                        {actions.length > 0 ? (
                            <ActionMenu actions={actions} label={label} size="icon-sm" />
                        ) : (
                            <span data-slot="table-no-actions" aria-hidden="true" className="size-8" />
                        )}
                    </div>
                );
            },
        },
    ];
}

/**
 * The columns with a first one of checkboxes: one per row, and in the header one for the page,
 * checked when every row of the page is picked and mixed when some are.
 */
function withSelection<TData extends RowData>(
    columns: DataTableColumn<TData>[],
    selection: DataTableSelection<TData>,
    rows: readonly TData[],
    rowId: (row: TData) => string,
    pageLabel: string,
): DataTableColumn<TData>[] {
    const picked = new Set(selection.selected);
    const page = rows.map(rowId);
    const onPage = page.filter((id) => picked.has(id)).length;
    const all = page.length > 0 && onPage === page.length;
    const togglePage = () =>
        selection.onChange(
            all
                ? selection.selected.filter((id) => !page.includes(id))
                : [...selection.selected, ...page.filter((id) => !picked.has(id))],
        );
    const toggle = (id: string) =>
        selection.onChange(
            picked.has(id) ? selection.selected.filter((other) => other !== id) : [...selection.selected, id],
        );
    return [
        {
            id: selectId,
            enableSorting: false,
            header: () => (
                <Checkbox
                    aria-label={pageLabel}
                    checked={all}
                    indeterminate={onPage > 0 && !all}
                    disabled={page.length === 0}
                    onCheckedChange={togglePage}
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    aria-label={selection.label(row.original)}
                    checked={picked.has(row.id)}
                    onCheckedChange={() => toggle(row.id)}
                />
            ),
        },
        ...columns,
    ];
}

function SortIcon({ sorted }: Readonly<{ sorted: false | 'asc' | 'desc' }>) {
    if (sorted === 'asc') return <ArrowUpIcon aria-hidden="true" />;
    if (sorted === 'desc') return <ArrowDownIcon aria-hidden="true" />;
    return <ArrowUpDownIcon aria-hidden="true" />;
}

function ariaSort(sorted: false | 'asc' | 'desc'): 'ascending' | 'descending' | undefined {
    if (sorted === 'asc') return 'ascending';
    if (sorted === 'desc') return 'descending';
    return undefined;
}

/**
 * shadcn's data table over TanStack Table with paging, sorting and filtering on the server: the
 * table shows the rows it was sent and asks for another window through its callbacks. The toolbar
 * holds the search, the console's filters and the View menu of optional columns, of which
 * `hiddenColumns` start hidden (every optional column when it is not given); `rowActions` adds
 * each row's ⋯ menu, with none on a row that has no action and no column when no row has one.
 * `selection` adds a checkbox per row and for the page, and while any row is picked a bar under the
 * toolbar names how many with the selection's actions. `page` carries the list's `total` when the
 * server reports one, or `more` when it pages by a continuation, and the pager then shows no total.
 * A list that fits on the first page at the smallest page size draws no pager, since its size
 * choice and page buttons would change nothing.
 * A cell's text wraps, unless its column's `meta.oneLine` keeps a short value on one line. A table
 * still wider than its place scrolls inside it, its first column and its row menu in view.
 * A column's `meta.phone` (`TablePhone`) hides it below `sm` or writes it under the first
 * cell there, so a phone needs no sideways scrolling; the first column, the checkboxes and the
 * row menu always stay.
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
    search,
    filters,
    optionalColumns = [],
    hiddenColumns = optionalColumns,
    rowActions,
    selection,
}: Readonly<{
    caption: string;
    columns: DataTableColumn<TData>[];
    rows: TData[];
    rowId: (row: TData) => string;
    page: DataTablePage;
    sorting: SortingState;
    onPageChange: (page: { index: number; size: PageSize }) => void;
    onSortingChange: (sorting: SortingState) => void;
    empty: ReactNode;
    search?: DataTableSearch;
    filters?: ReactNode;
    optionalColumns?: readonly string[];
    hiddenColumns?: readonly string[];
    rowActions?: (row: TData) => readonly MenuAction[];
    selection?: DataTableSelection<TData>;
}>) {
    if (columns[0]?.meta?.phone)
        throw new RangeError('DataTable: the first column stays on a phone and takes no phone option');
    const t = useMessages();
    // NOTE: no specification governs this: our own design, only an optional column starts hidden,
    // since the View menu is the one way to show it again.
    const [visibility, setVisibility] = useState<ColumnVisibilityState>(() =>
        Object.fromEntries(optionalColumns.filter((id) => hiddenColumns.includes(id)).map((id) => [id, false])),
    );
    const acted = rowActions ? withRowActions(columns, rowActions, rows, t.common.rowActions) : columns;
    const all = selection ? withSelection(acted, selection, rows, rowId, t.dataTable.selectPage) : acted;
    const picked = new Set(selection?.selected);
    const table = useTable({
        features: dataTableFeatures,
        data: rows,
        columns: all,
        getRowId: rowId,
        manualPagination: true,
        manualSorting: true,
        ...(page.total === undefined ? { pageCount: -1 } : { rowCount: page.total }),
        state: { pagination: { pageIndex: page.index, pageSize: page.size }, sorting, columnVisibility: visibility },
        onSortingChange: (updater) => onSortingChange(resolve(updater, sorting)),
        onColumnVisibilityChange: (updater) => setVisibility((was) => resolve(updater, was)),
    });
    const optional = table.getAllLeafColumns().filter((column) => optionalColumns.includes(column.id));
    const toolbar = search || filters || optional.length > 0;
    const paged =
        page.index > 0 ||
        (page.total === undefined ? page.more || rows.length > pageSizes[0] : page.total > pageSizes[0]);

    return (
        <div className="flex flex-col gap-4">
            {toolbar ? (
                <div className="flex flex-wrap items-center gap-2">
                    {search ? <SearchField search={search} label={t.dataTable.search} /> : null}
                    {filters}
                    {optional.length > 0 ? (
                        <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant="outline" size="sm" className="ml-auto" />}>
                                <Columns3Icon aria-hidden="true" />
                                {t.dataTable.view}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-44">
                                <DropdownMenuGroup>
                                    <DropdownMenuLabel>{t.dataTable.columns}</DropdownMenuLabel>
                                    {optional.map((column) => (
                                        <DropdownMenuCheckboxItem
                                            key={column.id}
                                            checked={column.getIsVisible()}
                                            onCheckedChange={(checked: boolean) => column.toggleVisibility(checked)}
                                        >
                                            {typeof column.columnDef.header === 'string'
                                                ? column.columnDef.header
                                                : column.id}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                </DropdownMenuGroup>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    ) : null}
                </div>
            ) : null}
            {selection && selection.selected.length > 0 ? (
                <div
                    data-slot="data-table-selection"
                    className="flex flex-wrap items-center gap-2 rounded-lg border py-2 pr-2 pl-4"
                >
                    <span className="mr-auto text-sm font-medium">
                        {t.dataTable.selected(selection.selected.length)}
                    </span>
                    {selection.actions}
                </div>
            ) : null}
            <div className="overflow-clip rounded-lg border">
                <Table>
                    <TableCaption className="sr-only">{caption}</TableCaption>
                    <TableHeader className="bg-muted">
                        {table.getHeaderGroups().map((group) => (
                            <TableRow key={group.id}>
                                {group.headers.map((header) => {
                                    const sorted = header.column.getIsSorted();
                                    const phone = phoneOf(header);
                                    if (header.isPlaceholder) return <TableHead key={header.id} phone={phone} />;
                                    return (
                                        <TableHead key={header.id} aria-sort={ariaSort(sorted)} phone={phone}>
                                            {header.column.getCanSort() ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="-ml-2 h-auto min-h-8 shrink text-left whitespace-normal"
                                                    aria-label={t.dataTable.sortBy(titleOf(header))}
                                                    onClick={header.column.getToggleSortingHandler()}
                                                >
                                                    <FlexRender header={header} />
                                                    <SortIcon sorted={sorted} />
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
                                <TableCell colSpan={table.getVisibleLeafColumns().length}>{empty}</TableCell>
                            </TableRow>
                        ) : (
                            table.getRowModel().rows.map((row) => {
                                const cells = row.getVisibleCells();
                                // NOTE: no specification governs this: our own design, the line goes in
                                // the first cell a phone keeps, so a hidden first column hands it on.
                                const first = cells.find((cell) => cell.column.id !== selectId && !phoneOf(cell));
                                const lead = cells.find((cell) => cell.column.id !== selectId);
                                const under = cells
                                    .filter((cell) => phoneOf(cell) === 'under')
                                    .map((cell) => ({ label: titleOf(cell), value: <FlexRender cell={cell} /> }));
                                return (
                                    <TableRow key={row.id} data-state={picked.has(row.id) ? 'selected' : undefined}>
                                        {cells.map((cell) => (
                                            <TableCell
                                                key={cell.id}
                                                className={classOf(cell, lead)}
                                                oneLine={cell.column.columnDef.meta?.oneLine}
                                                phone={phoneOf(cell)}
                                                under={cell === first ? under : undefined}
                                            >
                                                <FlexRender cell={cell} />
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>
            {paged ? <DataTablePager page={page} shown={rows.length} onPageChange={onPageChange} /> : null}
        </div>
    );
}
