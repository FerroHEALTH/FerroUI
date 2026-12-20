// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Checkbox } from './checkbox';

describe('Checkbox', () => {
    it('draws a mixed checkbox filled, with the minus shown and the check hidden (WAI-ARIA 1.2, checkbox)', () => {
        render(<Checkbox aria-label="Select every row on this page" checked={false} indeterminate />);
        const box = screen.getByRole('checkbox', { name: 'Select every row on this page' });
        expect(box).toHaveAttribute('aria-checked', 'mixed');
        expect(box).toHaveAttribute('data-indeterminate');
        expect(box).toHaveClass('data-indeterminate:bg-primary');
        expect(box.querySelector('.lucide-minus')).toHaveClass('group-data-indeterminate/checkbox:block');
        expect(box.querySelector('.lucide-check')).toHaveClass('group-data-indeterminate/checkbox:hidden');
    });

    it('draws a checked checkbox with the check and no mixed state', () => {
        render(<Checkbox aria-label="Select failure F-3108" checked />);
        const box = screen.getByRole('checkbox', { name: 'Select failure F-3108' });
        expect(box).toHaveAttribute('aria-checked', 'true');
        expect(box).not.toHaveAttribute('data-indeterminate');
        expect(box.querySelector('.lucide-check')).not.toBeNull();
    });
});
