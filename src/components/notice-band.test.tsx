// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NoticeBand } from './notice-band';

function band(action?: boolean) {
    return render(
        <NoticeBand lead="Sandbox:" action={action ? <a href="/server">Review</a> : undefined}>
            2 production safeguards are open.
        </NoticeBand>,
    );
}

describe('NoticeBand', () => {
    it('is an alert with the bold lead and its line', () => {
        band();
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Sandbox: 2 production safeguards are open.');
        expect(screen.getByText('Sandbox:').tagName).toBe('STRONG');
    });

    it('draws in the warn tone of the status badges, not the card', () => {
        band();
        const alert = screen.getByRole('alert');
        expect(alert).toHaveClass('border-warn/40', 'bg-warn-ground', 'text-warn');
        expect(alert).not.toHaveClass('bg-card');
        expect(alert).not.toHaveClass('text-card-foreground');
    });

    it('hides its triangle from a screen reader', () => {
        const { container } = band();
        expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    // jsdom applies no stylesheet, so the case reads the classes that wrap the action under the line on a phone.
    it('puts the action at the right, wrapping under the line on a phone', () => {
        band(true);
        const holder = screen.getByRole('link', { name: 'Review' }).parentElement;
        expect(holder).toHaveClass('shrink-0', 'max-sm:basis-full');
        expect(holder?.parentElement).toHaveClass('flex', 'flex-wrap');
    });

    it('draws no action slot without an action', () => {
        const { container } = band();
        expect(container.querySelector('[data-slot="notice-band"]')?.children).toHaveLength(2);
    });
});
