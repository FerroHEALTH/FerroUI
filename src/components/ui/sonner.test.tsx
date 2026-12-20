// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemeProvider } from '@/components/theme-provider';

import { Toaster } from './sonner';

afterEach(() => {
    act(() => toast.dismiss());
});

function notify(onUndo: () => void) {
    render(
        <ThemeProvider>
            <Toaster />
        </ThemeProvider>,
    );
    act(() => {
        toast('Retry queued for 3 failures', {
            description: 'The lanes try them again within a minute.',
            action: { label: 'Undo', onClick: onUndo },
        });
    });
}

describe('Toaster', () => {
    it('draws the description in the muted ink', async () => {
        notify(vi.fn<() => void>());
        expect(await screen.findByText('Retry queued for 3 failures')).toBeVisible();
        expect(screen.getByText('The lanes try them again within a minute.')).toHaveClass('text-muted-foreground!');
    });

    it('draws the action as an outline button that calls the console', async () => {
        const onUndo = vi.fn<() => void>();
        notify(onUndo);
        const undo = await screen.findByRole('button', { name: 'Undo' });
        expect(undo).toHaveClass('border!', 'bg-background!', 'text-foreground!');
        fireEvent.click(undo);
        expect(onUndo).toHaveBeenCalledTimes(1);
    });
});
