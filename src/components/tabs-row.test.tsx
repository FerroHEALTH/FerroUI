// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

const names = ['One', 'Two', 'Three', 'Four'];

function row(first: string) {
    return (
        <Tabs defaultValue={first}>
            <TabsList aria-label="Invented">
                {names.map((name) => (
                    <TabsTrigger key={name} value={name}>
                        {name}
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    );
}

// A list 300 px wide whose four tabs take 150 px each.
function narrow() {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.getAttribute('role') === 'tablist' ? 600 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.getAttribute('role') === 'tablist' ? 300 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const at = names.indexOf(this.textContent);
        if (at < 0) return new DOMRect(0, 0, 300, 36);
        const scrolled = this.closest('[role="tablist"]')?.scrollLeft ?? 0;
        return new DOMRect(at * 150 - scrolled, 0, 150, 30);
    });
}

describe('a TabsList narrower than its tabs', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('opens with the current tab in view, clear of the fade', () => {
        narrow();
        render(row('Four'));
        expect(screen.getByRole('tablist').scrollLeft).toBe(324);
    });

    it('scrolls a tab into view when it becomes the current one', async () => {
        narrow();
        render(row('One'));
        const list = screen.getByRole('tablist');
        fireEvent.click(screen.getByRole('tab', { name: 'Three' }));
        await waitFor(() => expect(list.scrollLeft).toBe(174));
    });

    it('fades the edge past which more tabs lie', () => {
        narrow();
        render(row('One'));
        expect(screen.getByRole('tablist').style.maskImage).toBe(
            'linear-gradient(to right, black, black 24px, black calc(100% - 24px), transparent)',
        );
    });

    it('draws no fade when every tab shows', () => {
        render(row('One'));
        expect(screen.getByRole('tablist').style.maskImage).toBe('');
    });
});
