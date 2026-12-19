// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { DataTableDateRange, type DayRange } from './data-table-date-range';

function Controlled({
    initial,
    onChange,
}: Readonly<{ initial: DayRange | null; onChange?: (value: DayRange | null) => void }>) {
    const [value, setValue] = useState(initial);
    return (
        <DataTableDateRange
            title="Date"
            value={value}
            clearLabel="Clear dates"
            onChange={(next) => {
                setValue(next);
                onChange?.(next);
            }}
        />
    );
}

describe('DataTableDateRange', () => {
    it('names its filter alone while no days are chosen', () => {
        render(<Controlled initial={null} />);
        expect(screen.getByRole('button', { name: 'Date' })).toBeVisible();
    });

    it('names the chosen days in the page language', () => {
        render(<Controlled initial={{ from: '2026-12-01', to: '2026-12-18' }} />);
        expect(screen.getByRole('button', { name: /Date.*Dec 1\s–\s18, 2026/ })).toBeVisible();
    });

    it('picks a start and an end day as ISO days', () => {
        const onChange = vi.fn<(value: DayRange | null) => void>();
        render(<Controlled initial={{ from: '2026-12-10', to: '2026-12-10' }} onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: /Date/ }));
        const picker = screen.getByRole('dialog', { name: 'Date' });
        expect(within(picker).getByText('December 2026')).toBeInTheDocument();
        fireEvent.click(within(picker).getByRole('button', { name: 'Thursday, 3 December 2026' }));
        expect(onChange).toHaveBeenLastCalledWith({ from: '2026-12-03', to: '2026-12-10' });
        fireEvent.click(within(picker).getByRole('button', { name: 'Friday, 18 December 2026' }));
        expect(onChange).toHaveBeenLastCalledWith({ from: '2026-12-03', to: '2026-12-18' });
    });

    it('clears the chosen days', () => {
        const onChange = vi.fn<(value: DayRange | null) => void>();
        render(<Controlled initial={{ from: '2026-12-01', to: '2026-12-18' }} onChange={onChange} />);
        fireEvent.click(screen.getByRole('button', { name: /Date/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Clear dates' }));
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(screen.getByRole('button', { name: 'Date' })).toBeVisible();
    });

    it('draws the calendar in Dutch on a Dutch page', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Controlled initial={{ from: '2026-12-01', to: '2026-12-18' }} />
            </I18nProvider>,
        );
        expect(screen.getByRole('button', { name: /1–18 dec 2026/ })).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: /Date/ }));
        expect(within(screen.getByRole('dialog', { name: 'Date' })).getByText('december 2026')).toBeInTheDocument();
    });
});

describe('DataTableDateRange by keyboard', () => {
    it('moves to the next day with the right arrow (WAI-ARIA APG, date picker dialog grid)', () => {
        render(<Controlled initial={{ from: '2026-12-01', to: '2026-12-18' }} />);
        fireEvent.click(screen.getByRole('button', { name: /Date/ }));
        const picker = screen.getByRole('dialog', { name: 'Date' });
        const first = within(picker).getByRole('button', { name: /Tuesday, 1 December 2026/ });
        act(() => first.focus());
        fireEvent.keyDown(first, { key: 'ArrowRight' });
        expect(within(picker).getByRole('button', { name: /Wednesday, 2 December 2026/ })).toHaveFocus();
    });
});
