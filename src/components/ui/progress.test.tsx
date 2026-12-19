// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Progress, ProgressLabel, ProgressValue } from './progress';

describe('Progress', () => {
    it('is a progressbar named by its label with its value (WAI-ARIA 1.2, progressbar)', () => {
        render(
            <Progress value={42}>
                <ProgressLabel>Uploading Invented_2.82.zip</ProgressLabel>
                <ProgressValue />
            </Progress>,
        );
        const bar = screen.getByRole('progressbar', { name: 'Uploading Invented_2.82.zip' });
        expect(bar).toHaveAttribute('aria-valuenow', '42');
        expect(bar).toHaveAttribute('aria-valuemin', '0');
        expect(bar).toHaveAttribute('aria-valuemax', '100');
        expect(bar).toHaveTextContent('42%');
    });

    it('draws the indicator in the link colour, which keeps 3:1 on its track in every brand', () => {
        const view = render(<Progress value={10} aria-label="Building" />);
        const indicator = view.container.querySelector('[data-slot="progress-indicator"]');
        expect(indicator).toHaveClass('bg-link');
        expect(indicator).not.toHaveClass('bg-primary');
    });

    it('states no value while the amount is unknown', () => {
        render(<Progress value={null} aria-label="Building" />);
        expect(screen.getByRole('progressbar', { name: 'Building' })).not.toHaveAttribute('aria-valuenow');
    });
});
