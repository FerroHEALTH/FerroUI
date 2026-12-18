// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ErrorState } from './error-state';

describe('ErrorState', () => {
    it('announces the refusal with its status and title', () => {
        render(<ErrorState status={503} title="The invented service did not answer" />);
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Error 503');
        expect(alert).toHaveTextContent('The invented service did not answer');
    });

    it('offers a retry only when the page can retry', () => {
        const { rerender } = render(<ErrorState title="Refused" />);
        expect(screen.queryByRole('button')).toBeNull();
        const retry = vi.fn<() => void>();
        rerender(<ErrorState title="Refused" onRetry={retry} />);
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(retry).toHaveBeenCalledOnce();
    });
});
