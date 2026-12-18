// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Table, TableBody, TableCaption, TableCell, TableRow } from './table';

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
