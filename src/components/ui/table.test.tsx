// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    type TablePhone,
    type TableUnder,
} from './table';

function widths(scroll: number, client: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
}

function invented(caption?: string) {
    return render(
        <Table>
            {caption ? <TableCaption>{caption}</TableCaption> : null}
            <TableBody>
                <TableRow>
                    <TableCell>Invented cell</TableCell>
                </TableRow>
            </TableBody>
        </Table>,
    );
}

function container(view: ReturnType<typeof render>) {
    const element = view.container.querySelector('[data-slot="table-container"]');
    if (!(element instanceof HTMLElement)) throw new Error('the table container should render');
    return element;
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('Table', () => {
    it('makes a container that scrolls a focusable region named by the caption', () => {
        widths(900, 320);
        invented('Invented codes');
        const region = screen.getByRole('region', { name: 'Invented codes' });
        expect(region).toHaveAttribute('tabindex', '0');
        expect(region).toHaveAttribute('data-slot', 'table-container');
    });

    it('keeps a container that scrolls without a caption focusable, with no unnamed region', () => {
        widths(900, 320);
        const element = container(invented());
        expect(element).toHaveAttribute('tabindex', '0');
        expect(element).not.toHaveAttribute('role');
        expect(element).not.toHaveAttribute('aria-labelledby');
    });

    it('adds no tab stop and no region when the table fits', () => {
        widths(320, 320);
        const element = container(invented('Invented codes'));
        expect(element).not.toHaveAttribute('tabindex');
        expect(screen.queryByRole('region')).toBeNull();
    });
});

function wards(phone: { ward?: TablePhone; seen?: TablePhone } = {}, under?: readonly TableUnder[]) {
    return render(
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead phone={phone.ward}>Ward</TableHead>
                    <TableHead phone={phone.seen}>Seen</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow>
                    <TableCell under={under}>Invented one</TableCell>
                    <TableCell phone={phone.ward}>Invented ward</TableCell>
                    <TableCell phone={phone.seen}>Invented day</TableCell>
                </TableRow>
            </TableBody>
        </Table>,
    );
}

// jsdom applies no stylesheet, so a case reads the classes that hide a column below `sm` and show a line there.
describe('Table on a phone', () => {
    it('leaves out a column marked hide below sm, its header and its cells', () => {
        wards({ seen: 'hide' });
        expect(screen.getByRole('columnheader', { name: 'Seen' })).toHaveClass('hidden', 'sm:table-cell');
        expect(screen.getByRole('cell', { name: 'Invented day' })).toHaveClass('hidden', 'sm:table-cell');
    });

    it('writes a column marked under as a line under the first cell, named for a screen reader', () => {
        const { container } = wards({ ward: 'under' }, [{ label: 'Ward', value: 'Invented ward' }]);
        expect(screen.getByRole('columnheader', { name: 'Ward' })).toHaveClass('hidden', 'sm:table-cell');
        expect(screen.getByRole('cell', { name: 'Invented ward' })).toHaveClass('hidden', 'sm:table-cell');
        const first = screen.getAllByRole('cell')[0];
        const line = first?.querySelector('[data-slot="table-under"]');
        expect(line).toHaveClass('sm:hidden');
        expect(line?.textContent).toBe('Ward: Invented ward');
        expect(line?.querySelector('.sr-only')?.textContent).toBe('Ward: ');
        expect(first).toHaveClass('max-sm:whitespace-normal');
        expect(container.querySelectorAll('[data-slot="table-under"]')).toHaveLength(1);
    });

    it('joins several values under the first cell with a dot hidden from a screen reader', () => {
        wards({ ward: 'under', seen: 'under' }, [
            { label: 'Ward', value: 'Invented ward' },
            { label: 'Seen', value: 'Invented day' },
        ]);
        const line = screen.getAllByRole('cell')[0]?.querySelector('[data-slot="table-under"]');
        expect(line?.textContent).toBe('Ward: Invented ward · Seen: Invented day');
        expect(line?.querySelector('[aria-hidden="true"]')?.textContent).toBe(' · ');
    });

    it('writes no entry for a value with nothing to show', () => {
        wards({ ward: 'under', seen: 'under' }, [
            { label: 'Ward', value: null },
            { label: 'Seen', value: 'Invented day' },
        ]);
        const line = screen.getAllByRole('cell')[0]?.querySelector('[data-slot="table-under"]');
        expect(line?.textContent).toBe('Seen: Invented day');
    });

    it('writes no line and keeps the first cell from wrapping when no value has anything to show', () => {
        const { container } = wards({ ward: 'under' }, [{ label: 'Ward', value: '' }]);
        expect(container.querySelector('[data-slot="table-under"]')).toBeNull();
        expect(screen.getAllByRole('cell')[0]).not.toHaveClass('max-sm:whitespace-normal');
    });

    it('draws a table that sets no phone option as on a wider screen', () => {
        const { container } = wards();
        expect(container.querySelector('.hidden')).toBeNull();
        expect(container.querySelector('.max-sm\\:whitespace-normal')).toBeNull();
        expect(container.querySelector('[data-slot="table-under"]')).toBeNull();
    });

    it('refuses a phone option on the cell that holds the line', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() =>
            render(
                <Table>
                    <TableBody>
                        <TableRow>
                            <TableCell phone="hide" under={[{ label: 'Ward', value: 'Invented ward' }]}>
                                Invented one
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>,
            ),
        ).toThrow(/stays on a phone/);
    });
});
