// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SegmentedChoice } from './segmented-choice';

const modes = [
    { value: 'words', label: 'Words' },
    { value: 'code', label: 'Code' },
    { value: 'ecl', label: 'ECL' },
];

function draw(onChange = vi.fn<(value: string) => void>()) {
    render(<SegmentedChoice label="Search by" name="mode" choices={modes} value="words" onChange={onChange} />);
    return onChange;
}

describe('SegmentedChoice', () => {
    it('is a radio group named by its label, the chosen segment checked', () => {
        draw();
        const group = screen.getByRole('radiogroup', { name: 'Search by' });
        expect(group).toBeVisible();
        expect(screen.getByRole('radio', { name: 'Words' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('radio', { name: 'Code' })).toHaveAttribute('aria-checked', 'false');
    });

    it('gives one tab stop, on the chosen segment', () => {
        draw();
        expect(screen.getByRole('radio', { name: 'Words' })).toHaveAttribute('tabindex', '0');
        expect(screen.getByRole('radio', { name: 'ECL' })).toHaveAttribute('tabindex', '-1');
    });

    it('chooses the segment the reader clicks', () => {
        const onChange = draw();
        fireEvent.click(screen.getByRole('radio', { name: 'ECL' }));
        expect(onChange).toHaveBeenCalledWith('ecl');
    });

    it('moves to and chooses the next segment with the arrow key', async () => {
        const onChange = draw();
        const words = screen.getByRole('radio', { name: 'Words' });
        act(() => words.focus());
        fireEvent.keyDown(words, { key: 'ArrowRight' });
        await waitFor(() => expect(onChange).toHaveBeenCalledWith('code'));
        expect(screen.getByRole('radio', { name: 'Code' })).toHaveFocus();
    });
});
