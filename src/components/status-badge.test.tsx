// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge, tones } from './status-badge';

describe('StatusBadge', () => {
    // WCAG 2.2 SC 1.4.1: a state is never colour alone, so every tone draws a word and an icon.
    it.each(tones)('draws the word and an icon for the %s tone', (tone) => {
        const { container } = render(<StatusBadge tone={tone}>Invented state</StatusBadge>);
        expect(screen.getByText('Invented state')).toBeVisible();
        const icon = container.querySelector('svg');
        expect(icon).not.toBeNull();
        expect(icon).toHaveAttribute('aria-hidden', 'true');
        expect(container.firstElementChild).toHaveAttribute('data-tone', tone);
    });
});
