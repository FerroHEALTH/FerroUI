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
