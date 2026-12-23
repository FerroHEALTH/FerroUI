// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Card, CardHeader, CardTitle } from './card';

describe('CardTitle', () => {
    it('is a heading under the title of the page', () => {
        render(
            <Card>
                <CardHeader>
                    <CardTitle>Endpoints</CardTitle>
                </CardHeader>
            </Card>,
        );
        expect(screen.getByRole('heading', { level: 2, name: 'Endpoints' })).toHaveAttribute('data-slot', 'card-title');
    });

    it('takes the level of its place', () => {
        render(<CardTitle level={3}>Endpoints</CardTitle>);
        expect(screen.getByRole('heading', { level: 3, name: 'Endpoints' })).toBeInTheDocument();
    });
});
