// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Sheet, SheetContent, SheetDescription, SheetTitle } from './sheet';

function draw(size?: 'sm' | 'md' | 'lg' | 'xl', side?: 'left' | 'right') {
    render(
        <Sheet open>
            <SheetContent size={size} side={side}>
                <SheetTitle>Import a release</SheetTitle>
                <SheetDescription>The build runs on the server.</SheetDescription>
            </SheetContent>
        </Sheet>,
    );
    return screen.getByRole('dialog', { name: 'Import a release' });
}

describe('SheetContent', () => {
    it('keeps the width shadcn ships when no size is given', () => {
        const sheet = draw();
        expect(sheet).toHaveAttribute('data-size', 'sm');
        expect(sheet).toHaveClass('data-[side=right]:sm:max-w-sm');
    });

    it('takes its width from size, and only that width', () => {
        const sheet = draw('md');
        expect(sheet).toHaveAttribute('data-size', 'md');
        expect(sheet).toHaveClass('data-[side=right]:sm:max-w-md', 'data-[side=left]:sm:max-w-md');
        expect(sheet).not.toHaveClass('data-[side=right]:sm:max-w-sm');
    });

    it('sets the width of a left sheet too', () => {
        const sheet = draw('xl', 'left');
        expect(sheet).toHaveAttribute('data-side', 'left');
        expect(sheet).toHaveClass('data-[side=left]:sm:max-w-xl');
    });
});
