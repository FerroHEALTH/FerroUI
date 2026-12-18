// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ThemeProvider } from './theme-provider';

describe('ThemeProvider', () => {
    it('writes the density on the document, comfortable by default', () => {
        const view = render(<ThemeProvider>page</ThemeProvider>);
        expect(document.documentElement).toHaveAttribute('data-density', 'comfortable');
        view.rerender(<ThemeProvider density="compact">page</ThemeProvider>);
        expect(document.documentElement).toHaveAttribute('data-density', 'compact');
    });
});
