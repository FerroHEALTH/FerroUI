// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import type * as React from 'react';
import { compile } from 'tailwindcss';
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

// A table of three columns, the last one a row menu, in a place as wide as `client`.
function pinnable(client: number, wrapper?: React.CSSProperties) {
    widths(900, client);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 40));
    return render(
        <div style={wrapper}>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Ward</TableHead>
                        <TableHead>Menu</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Invented one</TableCell>
                        <TableCell>Invented ward</TableCell>
                        <TableCell>
                            <button type="button" aria-haspopup="menu">
                                Row actions
                            </button>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>,
    );
}

describe('a table wider than its place', () => {
    it('scrolls in its one container, its first column and its row menu pinned', () => {
        const element = container(pinnable(600));
        expect(element).toHaveClass('overflow-auto');
        expect(element).toHaveAttribute('data-pin-start');
        expect(element).toHaveAttribute('data-pin-end');
        expect(element).not.toHaveAttribute('data-on-page');
    });

    it('marks the edge past which more columns lie as the reader scrolls', () => {
        const element = container(pinnable(600));
        expect(element).toHaveAttribute('data-more-end');
        expect(element).not.toHaveAttribute('data-more-start');
        element.scrollLeft = 300;
        fireEvent.scroll(element);
        expect(element).not.toHaveAttribute('data-more-end');
        expect(element).toHaveAttribute('data-more-start');
    });

    it('pins nothing where the pinned columns would leave the others no room', () => {
        const element = container(pinnable(250));
        expect(element).toHaveClass('overflow-auto');
        expect(element).not.toHaveAttribute('data-pin-start');
        expect(element).not.toHaveAttribute('data-pin-end');
    });
});

describe('a table that fits', () => {
    it('scrolls in no container, so its header row sticks to the page', () => {
        const element = container(pinnable(900));
        expect(element).toHaveAttribute('data-on-page');
        expect(element).not.toHaveClass('overflow-auto');
        expect(element).not.toHaveClass('overflow-x-auto');
        expect(element).not.toHaveAttribute('data-pin-start');
    });

    it('leaves its header row in place inside a block that scrolls', () => {
        expect(container(pinnable(900, { overflowY: 'auto' }))).not.toHaveAttribute('data-on-page');
    });
});

describe('the text of a cell', () => {
    it('gives the values under a one-line first cell the room of a cell that wraps', () => {
        render(
            <Table>
                <TableBody>
                    <TableRow>
                        <TableCell oneLine under={[{ label: 'Origin', value: 'Operator' }]}>
                            5
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>,
        );
        expect(screen.getByRole('cell')).toHaveClass('max-sm:min-w-28', 'whitespace-nowrap');
    });

    it('wraps, a word longer than its column too', () => {
        invented();
        const cell = screen.getByRole('cell');
        expect(cell).toHaveClass('[overflow-wrap:anywhere]');
        expect(cell).not.toHaveClass('whitespace-nowrap');
    });

    it('keeps to one line with `oneLine`', () => {
        render(
            <Table>
                <TableBody>
                    <TableRow>
                        <TableCell oneLine>18 Apr 2013</TableCell>
                    </TableRow>
                </TableBody>
            </Table>,
        );
        expect(screen.getByRole('cell')).toHaveClass('whitespace-nowrap');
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

// A value whose component renders nothing, as a cell with no data does.
function Nothing() {
    return null;
}

// The words a phone shows on the line under the first cell: jsdom has no media queries, so the line's
// own Tailwind classes are built and applied as on a phone, and what they hide and the screen-reader
// names are left out.
async function phoneLine(under: readonly TableUnder[]) {
    const { container } = wards({ ward: 'under', seen: 'under' }, under);
    const line = container.querySelector('[data-slot="table-under"]');
    if (!(line instanceof HTMLElement)) return null;
    const classes = [line, ...line.querySelectorAll('*')].flatMap((element) => [...element.classList]);
    const style = document.createElement('style');
    style.textContent = (await compile('@tailwind utilities;')).build(classes);
    document.head.append(style);
    const shows = (element: Element): boolean =>
        getComputedStyle(element).display !== 'none' && !element.classList.contains('sr-only');
    const words = (element: Element): string =>
        [...element.childNodes]
            .map((node) => {
                if (node instanceof Element) return shows(node) ? words(node) : '';
                return node.textContent ?? '';
            })
            .join('');
    const text = shows(line) ? words(line) : null;
    style.remove();
    return text;
}

describe('Table on a phone with a value that shows nothing', () => {
    const empties: [string, React.ReactNode][] = [
        ['null', null],
        ['undefined', undefined],
        ['false', false],
        ['an empty string', ''],
        ['a component that renders nothing', <Nothing key="nothing" />],
    ];

    for (const [name, empty] of empties) {
        it(`leaves out ${name} first, with no dot before the next value`, async () => {
            const line = await phoneLine([
                { label: 'Ward', value: empty },
                { label: 'Seen', value: 'Invented day' },
                { label: 'Bed', value: 'Invented bed' },
            ]);
            expect(line).toBe('Invented day · Invented bed');
        });

        it(`leaves out ${name} in the middle, with one dot between its neighbours`, async () => {
            const line = await phoneLine([
                { label: 'Ward', value: 'Invented ward' },
                { label: 'Seen', value: empty },
                { label: 'Bed', value: 'Invented bed' },
            ]);
            expect(line).toBe('Invented ward · Invented bed');
        });

        it(`leaves out ${name} last, with no dot after the value before it`, async () => {
            const line = await phoneLine([
                { label: 'Ward', value: 'Invented ward' },
                { label: 'Seen', value: 'Invented day' },
                { label: 'Bed', value: empty },
            ]);
            expect(line).toBe('Invented ward · Invented day');
        });
    }

    it('shows no line when every value renders nothing', async () => {
        const line = await phoneLine([
            { label: 'Ward', value: <Nothing /> },
            { label: 'Seen', value: <Nothing /> },
        ]);
        expect(line).toBeNull();
    });
});
