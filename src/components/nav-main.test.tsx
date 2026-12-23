// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SidebarProvider } from '@/components/ui/sidebar';

import { NavMain } from './nav-main';

/** The sidebar as a console draws it on the page at `path`. */
function Nav({ path }: Readonly<{ path: string }>) {
    const page = (title: string, href: string) => ({ title, href, isActive: path === href });
    return (
        <SidebarProvider>
            <NavMain
                groups={[
                    {
                        items: [
                            page('Overview', '/'),
                            { title: 'Monitoring', items: [page('Server', '/server'), page('Audit trail', '/audit')] },
                        ],
                    },
                ]}
            />
        </SidebarProvider>
    );
}

const group = () => screen.getByRole('button', { name: 'Monitoring' });

describe('NavMain', () => {
    it('opens the group of the page a link leads to', () => {
        const { rerender } = render(<Nav path="/" />);
        expect(group()).toHaveAttribute('aria-expanded', 'false');
        rerender(<Nav path="/server" />);
        expect(group()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('link', { name: 'Server' })).toHaveAttribute('aria-current', 'page');
    });

    it('leaves a group a person closed until they go to another page in it', () => {
        const { rerender } = render(<Nav path="/server" />);
        fireEvent.click(group());
        rerender(<Nav path="/server" />);
        expect(group()).toHaveAttribute('aria-expanded', 'false');
        rerender(<Nav path="/" />);
        expect(group()).toHaveAttribute('aria-expanded', 'false');
        rerender(<Nav path="/audit" />);
        expect(group()).toHaveAttribute('aria-expanded', 'true');
    });

    it('leaves a group a person opened on a visit outside it', () => {
        const { rerender } = render(<Nav path="/" />);
        fireEvent.click(group());
        rerender(<Nav path="/other" />);
        expect(group()).toHaveAttribute('aria-expanded', 'true');
    });
});
