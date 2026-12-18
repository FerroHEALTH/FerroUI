// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// jsdom has no media queries; the sidebar asks one to tell a phone from a desktop by the window's width.
if (!('matchMedia' in window)) {
    Object.defineProperty(window, 'matchMedia', {
        value: (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
            addListener: () => undefined,
            removeListener: () => undefined,
            dispatchEvent: () => false,
        }),
    });
}

// jsdom has no ResizeObserver; the command menu's list measures itself with one.
if (!('ResizeObserver' in window)) {
    Object.defineProperty(window, 'ResizeObserver', {
        value: class {
            observe = () => undefined;
            unobserve = () => undefined;
            disconnect = () => undefined;
        },
    });
}

// jsdom has no scrollIntoView; the command menu scrolls its highlighted entry into view.
Element.prototype.scrollIntoView ??= () => undefined;
