// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Alert, AlertAction, AlertDescription, AlertTitle } from './alert';

describe('Alert', () => {
    it('announces a refusal with its title, its line and its action', () => {
        const onReload = vi.fn<() => void>();
        render(
            <Alert variant="destructive">
                <AlertTitle>Radiology already exists</AlertTitle>
                <AlertDescription>Another steward created it while you were editing.</AlertDescription>
                <AlertAction>
                    <button type="button" onClick={onReload}>
                        Open Radiology
                    </button>
                </AlertAction>
            </Alert>,
        );
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Radiology already exists');
        expect(alert).toHaveTextContent('Another steward created it while you were editing.');
        fireEvent.click(screen.getByRole('button', { name: 'Open Radiology' }));
        expect(onReload).toHaveBeenCalledOnce();
    });
});
