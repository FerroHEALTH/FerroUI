// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { DataTable, type DataTableColumn } from './data-table';

type Row = { id: string; name: string };
const columns: DataTableColumn<Row>[] = [{ accessorKey: 'name', header: 'Name' }];
const rows: Row[] = [
    { id: 'a', name: 'Invented one' },
    { id: 'b', name: 'Invented two' },
];

function table(overrides: Partial<Parameters<typeof DataTable<Row>>[0]> = {}) {
    const onPageChange = vi.fn<(page: { index: number; size: 25 | 50 | 100 }) => void>();
    const onSortingChange = vi.fn<(sorting: { id: string; desc: boolean }[]) => void>();
    render(
        <DataTable<Row>
            caption="Invented rows"
            columns={columns}
            rows={rows}
            rowId={(row) => row.id}
            page={{ index: 1, size: 25, total: 60 }}
            sorting={[]}
            onPageChange={onPageChange}
            onSortingChange={onSortingChange}
            empty="Nothing here"
            {...overrides}
        />,
    );
    return { onPageChange, onSortingChange };
}

describe('DataTable', () => {
    it('shows the rows it was sent and names the window of the whole list', () => {
        table();
        expect(screen.getByText('Invented one')).toBeVisible();
        expect(screen.getByText('26 to 27 of 60')).toBeVisible();
        expect(screen.getByText('Page 2 of 3')).toBeVisible();
    });

    it('asks the server for the next window rather than slicing', () => {
        const { onPageChange } = table();
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
        expect(onPageChange).toHaveBeenCalledWith({ index: 2, size: 25 });
    });

    it('asks the server to sort and marks the sorted header', () => {
        const { onSortingChange } = table({ sorting: [{ id: 'name', desc: false }] });
        expect(screen.getByRole('columnheader')).toHaveAttribute('aria-sort', 'ascending');
        fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }));
        expect(onSortingChange).toHaveBeenCalledWith([{ id: 'name', desc: true }]);
    });

    it('draws the empty state when the window holds no row, with no pager', () => {
        table({ rows: [], page: { index: 0, size: 25, total: 0 } });
        expect(screen.getByText('Nothing here')).toBeVisible();
        expect(screen.queryByText('Rows per page')).toBeNull();
    });

    it('draws no pager when the whole list fits on the first page at the smallest size', () => {
        table({ page: { index: 0, size: 50, total: 25 } });
        expect(screen.getByText('Invented one')).toBeVisible();
        expect(screen.queryByText('Rows per page')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
    });

    it('draws the pager when the list is one row longer than the smallest size', () => {
        table({ page: { index: 0, size: 50, total: 26 } });
        expect(screen.getByText('1 to 2 of 26')).toBeVisible();
        expect(screen.getByText('Page 1 of 1')).toBeVisible();
    });

    it('keeps the pager on a later page, so the reader can go back', () => {
        table({ rows: [], page: { index: 1, size: 25, total: 20 } });
        expect(screen.getByRole('button', { name: 'First page' })).toBeEnabled();
    });
});

describe('DataTable over a continuation', () => {
    it('names the page with no total, no range and no First or Last', () => {
        table({ page: { index: 1, size: 25, more: true } });
        expect(screen.getByText('Page 2')).toBeVisible();
        expect(screen.getByText('Rows per page')).toBeVisible();
        expect(screen.queryByText(/ of /)).toBeNull();
        expect(screen.queryByRole('button', { name: 'First page' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Last page' })).toBeNull();
    });

    it('asks the server for the next window while it has more', () => {
        const { onPageChange } = table({ page: { index: 1, size: 25, more: true } });
        fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
        expect(onPageChange).toHaveBeenCalledWith({ index: 2, size: 25 });
    });

    it('asks the server for the window before', () => {
        const { onPageChange } = table({ page: { index: 1, size: 25, more: true } });
        fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
        expect(onPageChange).toHaveBeenCalledWith({ index: 0, size: 25 });
    });

    it('disables Previous on the first page', () => {
        table({ page: { index: 0, size: 25, more: true } });
        expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
    });

    it('disables Next on the last page', () => {
        table({ page: { index: 2, size: 25, more: false } });
        expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled();
    });

    it('draws no pager when the first page holds the whole list at the smallest size', () => {
        table({ page: { index: 0, size: 50, more: false } });
        expect(screen.queryByText('Rows per page')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
    });

    it('draws the pager when the first page holds more rows than the smallest size', () => {
        const many = Array.from({ length: 26 }, (_, n) => ({
            id: `r${n}`,
            name: `Invented ${n}`,
        }));
        table({ rows: many, page: { index: 0, size: 50, more: false } });
        expect(screen.getByText('Page 1')).toBeVisible();
    });

    it('speaks Dutch', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <DataTable<Row>
                    caption="Verzonnen rijen"
                    columns={columns}
                    rows={rows}
                    rowId={(row) => row.id}
                    page={{ index: 2, size: 25, more: true }}
                    sorting={[]}
                    onPageChange={vi.fn<(page: { index: number; size: 25 | 50 | 100 }) => void>()}
                    onSortingChange={vi.fn<(sorting: { id: string; desc: boolean }[]) => void>()}
                    empty="Niets"
                />
            </I18nProvider>,
        );
        expect(screen.getByText('Pagina 3')).toBeVisible();
        expect(screen.getByRole('button', { name: 'Vorige pagina' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Volgende pagina' })).toBeEnabled();
    });
});

function selecting(selected: string[]) {
    const onChange = vi.fn<(selected: string[]) => void>();
    table({
        selection: {
            selected,
            onChange,
            label: (row) => `Select ${row.name}`,
            actions: <button type="button">Retry</button>,
        },
    });
    return onChange;
}

describe('DataTable selection', () => {
    it('names each row checkbox by the row and the header checkbox by the page', () => {
        selecting([]);
        expect(screen.getByRole('checkbox', { name: 'Select Invented one' })).not.toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Select every row on this page' })).not.toBeChecked();
    });

    it('picks a row by its id', () => {
        const onChange = selecting(['z']);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select Invented two' }));
        expect(onChange).toHaveBeenCalledWith(['z', 'b']);
    });

    it('lets a picked row go', () => {
        const onChange = selecting(['a', 'b']);
        fireEvent.click(screen.getByRole('checkbox', { name: 'Select Invented one' }));
        expect(onChange).toHaveBeenCalledWith(['b']);
    });

    it('marks the page mixed while some of its rows are picked, and picks the rest', () => {
        const onChange = selecting(['a']);
        const page = screen.getByRole('checkbox', { name: 'Select every row on this page' });
        expect(page).toHaveAttribute('aria-checked', 'mixed');
        fireEvent.click(page);
        expect(onChange).toHaveBeenCalledWith(['a', 'b']);
    });

    it('clears the page, keeping rows picked on other pages', () => {
        const onChange = selecting(['z', 'a', 'b']);
        const page = screen.getByRole('checkbox', { name: 'Select every row on this page' });
        expect(page).toBeChecked();
        fireEvent.click(page);
        expect(onChange).toHaveBeenCalledWith(['z']);
    });

    it('draws no selection bar while nothing is picked', () => {
        selecting([]);
        expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    });

    it('names how many are picked beside the actions, and marks the picked rows', () => {
        selecting(['z', 'a']);
        expect(screen.getByText('2 selected')).toBeVisible();
        expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible();
        expect(screen.getByText('Invented one').closest('tr')).toHaveAttribute('data-state', 'selected');
        expect(screen.getByText('Invented two').closest('tr')).not.toHaveAttribute('data-state');
    });

    it('speaks Dutch', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <DataTable<Row>
                    caption="Verzonnen rijen"
                    columns={columns}
                    rows={rows}
                    rowId={(row) => row.id}
                    page={{ index: 0, size: 25, total: 2 }}
                    sorting={[]}
                    onPageChange={vi.fn<(page: { index: number; size: 25 | 50 | 100 }) => void>()}
                    onSortingChange={vi.fn<(sorting: { id: string; desc: boolean }[]) => void>()}
                    empty="Niets"
                    selection={{
                        selected: ['a'],
                        onChange: vi.fn<(selected: string[]) => void>(),
                        label: (row) => row.name,
                        actions: null,
                    }}
                />
            </I18nProvider>,
        );
        expect(screen.getByText('1 geselecteerd')).toBeVisible();
        expect(screen.getByRole('checkbox', { name: 'Selecteer elke rij op deze pagina' })).toBeVisible();
    });
});

describe('DataTable row actions', () => {
    const open = { id: 'open', label: 'Open', onSelect: () => undefined };

    it('draws a menu on each row with an action', () => {
        table({ rowActions: () => [open] });
        expect(screen.getAllByRole('button', { name: 'Row actions' })).toHaveLength(2);
    });

    it('draws no menu on a row whose actions are none, and keeps its cell at the menu button size', () => {
        table({ rowActions: (row) => (row.id === 'a' ? [open] : []) });
        expect(screen.getAllByRole('button', { name: 'Row actions' })).toHaveLength(1);
        const last = screen.getAllByRole('row').at(-1)?.querySelectorAll('td');
        const cell = last?.[(last?.length ?? 0) - 1];
        expect(cell?.querySelector('button')).toBeNull();
        expect(cell?.querySelector('[data-slot="table-no-actions"]')).toHaveClass('size-8');
    });

    it('draws no actions column when no row has an action', () => {
        table({ rowActions: () => [] });
        expect(screen.queryByRole('button', { name: 'Row actions' })).toBeNull();
        expect(screen.getAllByRole('columnheader')).toHaveLength(1);
        expect(screen.getAllByRole('row').at(-1)?.querySelectorAll('td')).toHaveLength(1);
    });
});

describe('DataTable search', () => {
    it('hands every change of a live search to the server, with no search form', () => {
        const onChange = vi.fn<(value: string) => void>();
        table({ search: { kind: 'live', value: '', onChange, placeholder: 'Filter by name' } });
        fireEvent.change(screen.getByRole('searchbox', { name: 'Filter by name' }), { target: { value: 'Inv' } });
        expect(onChange).toHaveBeenCalledWith('Inv');
        expect(screen.getByRole('searchbox').closest('search')).toBeNull();
    });

    it('runs a submit search only on its button, inside a search landmark', () => {
        const onSubmit = vi.fn<(value: string) => void>();
        const onChange = vi.fn<(value: string) => void>();
        table({ search: { kind: 'submit', value: 'Invented', onChange, onSubmit, placeholder: 'Search by name' } });
        // jsdom maps no role to the HTML search element, which browsers expose as the search landmark.
        const form = screen.getByRole('searchbox', { name: 'Search by name' }).closest('search');
        expect(form).toHaveAttribute('aria-label', 'Search by name');
        fireEvent.change(screen.getByRole('searchbox', { name: 'Search by name' }), { target: { value: 'Inv' } });
        expect(onChange).toHaveBeenCalledWith('Inv');
        expect(onSubmit).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        expect(onSubmit).toHaveBeenCalledWith('Invented');
        expect(form).toContainElement(screen.getByRole('button', { name: 'Search' }));
    });

    it('runs a submit search on Enter', () => {
        const onSubmit = vi.fn<(value: string) => void>();
        table({
            search: {
                kind: 'submit',
                value: 'Invented',
                onChange: vi.fn<(value: string) => void>(),
                onSubmit,
                placeholder: 'Search by name',
            },
        });
        fireEvent.submit(screen.getByRole('button', { name: 'Search' }).closest('form') as HTMLFormElement);
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('sizes the search field from its placeholder', () => {
        const placeholder = 'Name, birth date, subject id or record id';
        table({ search: { kind: 'live', value: '', onChange: vi.fn<(value: string) => void>(), placeholder } });
        const group = screen.getByRole('searchbox', { name: placeholder }).closest('[data-slot="input-group"]');
        expect(group).toHaveStyle({ '--placeholder-length': String(placeholder.length) });
    });

    it('names the Search button in Dutch', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <DataTable<Row>
                    caption="Verzonnen rijen"
                    columns={columns}
                    rows={rows}
                    rowId={(row) => row.id}
                    page={{ index: 0, size: 25, total: 2 }}
                    sorting={[]}
                    onPageChange={vi.fn<(page: { index: number; size: 25 | 50 | 100 }) => void>()}
                    onSortingChange={vi.fn<(sorting: { id: string; desc: boolean }[]) => void>()}
                    empty="Niets"
                    search={{
                        kind: 'submit',
                        value: '',
                        onChange: vi.fn<(value: string) => void>(),
                        onSubmit: vi.fn<(value: string) => void>(),
                        placeholder: 'Zoeken op naam',
                    }}
                />
            </I18nProvider>,
        );
        expect(screen.getByRole('button', { name: 'Zoeken' })).toBeVisible();
    });
});

type Wide = { id: string; name: string; ward: string; seen: string };
const wideColumns: DataTableColumn<Wide>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'ward', header: 'Ward' },
    { accessorKey: 'seen', header: 'Seen' },
];

function wide(optional: Partial<{ optionalColumns: string[]; hiddenColumns: string[] }>) {
    render(
        <DataTable<Wide>
            caption="Invented wards"
            columns={wideColumns}
            rows={[{ id: 'a', name: 'Invented one', ward: 'Invented ward', seen: 'Invented day' }]}
            rowId={(row) => row.id}
            page={{ index: 0, size: 25, total: 1 }}
            sorting={[]}
            onPageChange={() => undefined}
            onSortingChange={() => undefined}
            empty="Nothing here"
            {...optional}
        />,
    );
}

describe('DataTable optional columns', () => {
    it('hides every optional column at first when the table names no hidden columns', () => {
        wide({ optionalColumns: ['ward', 'seen'] });
        expect(screen.getByRole('columnheader', { name: 'Name' })).toBeVisible();
        expect(screen.queryByRole('columnheader', { name: 'Ward' })).toBeNull();
        expect(screen.queryByRole('columnheader', { name: 'Seen' })).toBeNull();
    });

    it('shows an optional column at first when it is not among the hidden columns', () => {
        wide({ optionalColumns: ['ward', 'seen'], hiddenColumns: ['seen'] });
        expect(screen.getByRole('columnheader', { name: 'Ward' })).toBeVisible();
        expect(screen.queryByRole('columnheader', { name: 'Seen' })).toBeNull();
    });

    it('lets the View menu hide an optional column that starts visible', () => {
        wide({ optionalColumns: ['ward', 'seen'], hiddenColumns: [] });
        expect(screen.getByRole('columnheader', { name: 'Ward' })).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'View' }));
        const ward = screen.getByRole('menuitemcheckbox', { name: 'Ward' });
        expect(ward).toHaveAttribute('aria-checked', 'true');
        fireEvent.click(ward);
        expect(screen.queryByRole('columnheader', { name: 'Ward' })).toBeNull();
        expect(screen.getByRole('columnheader', { name: 'Seen' })).toBeVisible();
    });

    it('never hides a column the View menu does not list', () => {
        wide({ optionalColumns: ['seen'], hiddenColumns: ['ward', 'seen'] });
        expect(screen.getByRole('columnheader', { name: 'Ward' })).toBeVisible();
        expect(screen.queryByRole('columnheader', { name: 'Seen' })).toBeNull();
    });
});

const phoneColumns: DataTableColumn<Wide>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'ward', header: 'Ward', meta: { phone: 'under' } },
    { accessorKey: 'seen', header: 'Seen', meta: { phone: 'hide' } },
];

function phone(overrides: Partial<Parameters<typeof DataTable<Wide>>[0]> = {}) {
    return render(
        <DataTable<Wide>
            caption="Invented wards"
            columns={phoneColumns}
            rows={[{ id: 'a', name: 'Invented one', ward: 'Invented ward', seen: 'Invented day' }]}
            rowId={(row) => row.id}
            page={{ index: 0, size: 25, total: 1 }}
            sorting={[]}
            onPageChange={() => undefined}
            onSortingChange={() => undefined}
            empty="Nothing here"
            {...overrides}
        />,
    );
}

type Empty = 'ward' | 'seen' | 'bed';

// Three under columns of which `empty` renders nothing.
function threeUnder(empty: Empty): DataTableColumn<Wide & { bed: string }>[] {
    return [
        { accessorKey: 'name', header: 'Name' },
        ...(['ward', 'seen', 'bed'] as const).map((key) => ({
            accessorKey: key,
            header: key,
            meta: { phone: 'under' as const },
            cell: ({ getValue }: { getValue: () => unknown }) => (key === empty ? null : String(getValue())),
        })),
    ];
}

// The value slots of the line under the first cell, `null` for a slot that holds no node.
function underValues(empty: Empty) {
    render(
        <DataTable<Wide & { bed: string }>
            caption="Invented wards"
            columns={threeUnder(empty)}
            rows={[{ id: 'a', name: 'Invented one', ward: 'Invented ward', seen: 'Invented day', bed: 'Invented bed' }]}
            rowId={(row) => row.id}
            page={{ index: 0, size: 25, total: 1 }}
            sorting={[]}
            onPageChange={() => undefined}
            onSortingChange={() => undefined}
            empty="Nothing here"
        />,
    );
    const line = screen.getAllByRole('cell')[0]?.querySelector('[data-slot="table-under"]');
    return [...(line?.querySelectorAll('[data-slot="table-under-value"]') ?? [])].map((slot) =>
        slot.matches(':empty') ? null : slot.textContent,
    );
}

// jsdom applies no stylesheet, so a case reads the classes that hide a column below `sm` and show a line there.
describe('DataTable on a phone', () => {
    it('leaves out a column marked hide below sm, its header and its cells', () => {
        phone();
        expect(screen.getByRole('columnheader', { name: 'Seen' })).toHaveClass('hidden', 'sm:table-cell');
        expect(screen.getByRole('cell', { name: 'Invented day' })).toHaveClass('hidden', 'sm:table-cell');
    });

    it('writes a column marked under as a line under the first cell, named for a screen reader', () => {
        const { container } = phone();
        expect(screen.getByRole('columnheader', { name: 'Ward' })).toHaveClass('hidden', 'sm:table-cell');
        const first = screen.getAllByRole('cell')[0];
        const line = first?.querySelector('[data-slot="table-under"]');
        expect(line).toHaveClass('sm:hidden');
        expect(line?.textContent).toBe('Ward: Invented ward');
        expect(line?.querySelector('.sr-only')?.textContent).toBe('Ward: ');
        expect(first).toHaveClass('max-sm:whitespace-normal');
        expect(container.querySelectorAll('[data-slot="table-under"]')).toHaveLength(1);
    });

    it('joins several lines under the first cell with a dot hidden from a screen reader', () => {
        phone({
            columns: [
                { accessorKey: 'name', header: 'Name' },
                { accessorKey: 'ward', header: 'Ward', meta: { phone: 'under' } },
                { accessorKey: 'seen', header: 'Seen', meta: { phone: 'under' } },
            ],
        });
        const line = screen.getAllByRole('cell')[0]?.querySelector('[data-slot="table-under"]');
        expect(line?.textContent).toBe('Ward: Invented ward · Seen: Invented day');
        expect(line?.querySelector('[aria-hidden="true"]')?.textContent).toBe(' · ');
    });

    // The table's own tests show that a phone hides an entry whose value slot is empty, with its dot.
    describe('with a cell that renders nothing', () => {
        it('leaves the value slot of an empty first value empty', () => {
            expect(underValues('ward')).toEqual([null, 'Invented day', 'Invented bed']);
        });

        it('leaves the value slot of an empty middle value empty', () => {
            expect(underValues('seen')).toEqual(['Invented ward', null, 'Invented bed']);
        });

        it('leaves the value slot of an empty last value empty', () => {
            expect(underValues('bed')).toEqual(['Invented ward', 'Invented day', null]);
        });
    });

    it('keeps the first column, the checkboxes and the row menu on a phone', () => {
        phone({
            rowActions: () => [{ id: 'open', label: 'Open', onSelect: () => undefined }],
            selection: { selected: [], onChange: () => undefined, label: (row) => row.name, actions: null },
        });
        const cells = screen.getAllByRole('cell');
        expect(cells[0]).not.toHaveClass('hidden');
        expect(cells[1]).not.toHaveClass('hidden');
        expect(cells.at(-1)).not.toHaveClass('hidden');
        expect(screen.getByRole('button', { name: 'Row actions' })).toBeVisible();
        expect(cells[1]?.querySelector('[data-slot="table-under"]')?.textContent).toBe('Ward: Invented ward');
    });

    it('writes no line for an under column the View menu hides', () => {
        const { container } = phone({ optionalColumns: ['ward'] });
        expect(container.querySelector('[data-slot="table-under"]')).toBeNull();
    });

    it('writes the line in the first cell a phone keeps when the View menu hides the first column', () => {
        phone({
            columns: [
                { accessorKey: 'name', header: 'Name' },
                { accessorKey: 'seen', header: 'Seen' },
                { accessorKey: 'ward', header: 'Ward', meta: { phone: 'under' } },
            ],
            optionalColumns: ['name'],
        });
        const first = screen.getByRole('cell', { name: /^Invented day/ });
        expect(first.querySelector('[data-slot="table-under"]')?.textContent).toBe('Ward: Invented ward');
    });

    it('draws a table that sets no phone option as on a wider screen', () => {
        const { container } = phone({ columns: wideColumns });
        expect(container.querySelector('.hidden')).toBeNull();
        expect(container.querySelector('[data-slot="table-under"]')).toBeNull();
    });

    it('refuses a phone option on the first column', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => phone({ columns: [{ accessorKey: 'name', header: 'Name', meta: { phone: 'hide' } }] })).toThrow(
            /first column stays on a phone/,
        );
    });
});
