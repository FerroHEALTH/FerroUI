// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { JsonBlock } from './json-block';

const text = JSON.stringify({ resourceType: 'ConceptMap', id: 'invented-map', status: 'active' }, null, 2);

function widths(scroll: number, client: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scroll);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(client);
}

function block(view: ReturnType<typeof render>) {
    const element = view.container.querySelector('pre');
    if (!(element instanceof HTMLElement)) throw new Error('the block should render a pre');
    return element;
}

afterEach(() => {
    vi.restoreAllMocks();
});

describe('JsonBlock', () => {
    it('draws the text as text', () => {
        const view = render(<JsonBlock label="Concept map JSON" text={text} />);
        expect(block(view)).toHaveTextContent('"resourceType": "ConceptMap"');
    });

    it('makes a block that scrolls a focusable region named by its label', () => {
        widths(900, 320);
        render(<JsonBlock label="Concept map JSON" text={text} />);
        const region = screen.getByRole('region', { name: 'Concept map JSON' });
        expect(region.tagName).toBe('PRE');
        expect(region).toHaveAttribute('tabindex', '0');
    });

    it('adds no tab stop and no region when the text fits', () => {
        widths(320, 320);
        const view = render(<JsonBlock label="Concept map JSON" text={text} />);
        expect(block(view)).not.toHaveAttribute('tabindex');
        expect(screen.queryByRole('region')).toBeNull();
    });

    it('caps its height when asked', () => {
        const view = render(<JsonBlock label="Concept map JSON" text={text} maxHeight="24rem" />);
        expect(block(view).style.maxHeight).toBe('24rem');
    });

    it('copies the whole text from a button named after the block', async () => {
        const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        render(<JsonBlock label="Concept map JSON" text={text} />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Copy Concept map JSON' }));
        });
        expect(writeText).toHaveBeenCalledWith(text);
    });
});
