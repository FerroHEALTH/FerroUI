// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppShell, type AppShellProps } from './app-shell';
import { NoticeBand } from './notice-band';
import { familyProducts, ProductMark } from './product-mark';
import { ThemeProvider } from './theme-provider';

const products = [
    { id: 'one', name: 'Invented One', logo: null, href: '/one' },
    { id: 'two', name: 'Invented Two', logo: null, href: '/two' },
];

function shell(overrides: Partial<AppShellProps> = {}, themed = false) {
    const signOut = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit').mockImplementation(() => undefined);
    const onLanguageChange = vi.fn<(code: string) => void>();
    const onNavigate = vi.fn<(href: string) => void>();
    const frame = (
        <AppShell
            product={{ id: 'one', name: 'Invented One', logo: null, href: '/one' }}
            products={products}
            organisation="Acme"
            nav={[
                {
                    label: 'Work',
                    items: [
                        { title: 'Overview', href: '/overview', isActive: true },
                        { title: 'Queue', href: '/queue', count: 37 },
                        { title: 'Domains', items: [{ title: 'Local', href: '/domains/local' }], defaultOpen: true },
                    ],
                },
            ]}
            links={{ settingsHref: '/settings', helpHref: '/help' }}
            account={{
                viewer: {
                    kind: 'person',
                    user: { name: 'Sam Example', email: 'sam@acme.example', role: 'Administrator' },
                    profileHref: '/profile',
                    signOut: { action: '/logout', fields: { _token: 'invented-token' } },
                },
                preferencesHref: '/preferences',
                languages: [
                    { code: 'en', name: 'English' },
                    { code: 'nl', name: 'Nederlands' },
                ],
                language: 'en',
                onLanguageChange,
            }}
            crumbs={[{ title: 'Persons', href: '/persons' }, { title: 'Invented person' }]}
            status={{ tone: 'ok', label: 'Database up' }}
            commands={[{ heading: 'Go to', entries: [{ id: 'queue', title: 'Review queue', href: '/queue' }] }]}
            shortcuts={[{ heading: 'Everywhere', shortcuts: [{ label: 'Command menu', keys: ['⌘', 'K'] }] }]}
            onNavigate={onNavigate}
            {...overrides}
        >
            <h1>Invented page</h1>
        </AppShell>
    );
    render(themed ? <ThemeProvider>{frame}</ThemeProvider> : frame);
    return { signOut, onLanguageChange, onNavigate };
}

afterEach(() => {
    window.innerWidth = 1024;
    vi.restoreAllMocks();
});

// Log out submits the session's real form once: a POST to its logout with the console's fields.
function expectSignOutPosted(signOut: ReturnType<typeof shell>['signOut']) {
    expect(signOut).toHaveBeenCalledOnce();
    const form: unknown = signOut.mock.contexts[0];
    if (!(form instanceof HTMLFormElement)) throw new Error('Log out submitted no form');
    expect(form.getAttribute('method')).toBe('post');
    expect(form.getAttribute('action')).toBe('/logout');
    expect(form.elements.namedItem('_token')).toHaveValue('invented-token');
}

describe('AppShell on a desktop', () => {
    it('draws the skip link, the breadcrumb, the status and the page', () => {
        shell();
        expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
        const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });
        expect(within(crumbs).getByRole('link', { name: 'Persons' })).toHaveAttribute('href', '/persons');
        expect(within(crumbs).getByText('Invented person')).toHaveAttribute('aria-current', 'page');
        expect(screen.getByText('Database up')).toBeVisible();
        expect(screen.getByRole('heading', { name: 'Invented page' })).toBeVisible();
    });

    it('draws its notice above the page, inside the main area', () => {
        shell({ notice: <NoticeBand lead="Sandbox:">2 production safeguards are open.</NoticeBand> });
        const main = document.getElementById('main');
        const alert = screen.getByRole('alert');
        expect(main?.firstElementChild).toBe(alert);
        expect(alert).toHaveTextContent('Sandbox: 2 production safeguards are open.');
    });

    it('draws no notice when it is given none', () => {
        shell();
        expect(screen.queryByText('Sandbox:')).toBeNull();
    });

    it('draws the sidebar with counts, sub-items, Settings and Help', () => {
        shell();
        expect(screen.getByRole('link', { name: /Queue/ })).toHaveTextContent('37');
        expect(screen.getByRole('link', { name: 'Local' })).toHaveAttribute('href', '/domains/local');
        expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
        expect(screen.getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
    });

    it('opens the command menu from the search button and from the keyboard', () => {
        const { onNavigate } = shell();
        fireEvent.click(screen.getByRole('button', { name: /Search…/ }));
        const menu = screen.getByRole('dialog', { name: 'Command menu' });
        fireEvent.click(within(menu).getByText('Review queue'));
        expect(onNavigate).toHaveBeenCalledWith('/queue');
        fireEvent.keyDown(document, { key: 'k', metaKey: true });
        expect(screen.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
    });

    it('opens the shortcuts dialog from the command menu', () => {
        shell({
            commands: [{ heading: 'Actions', entries: [{ id: 'keys', action: 'shortcuts' }] }],
        });
        fireEvent.keyDown(document, { key: 'k', metaKey: true });
        fireEvent.click(screen.getByRole('option', { name: /Keyboard shortcuts/ }));
        expect(screen.queryByRole('dialog', { name: 'Command menu' })).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
    });

    it('opens the shortcuts on ? only while single-key shortcuts are on', () => {
        shell({ singleKeyShortcuts: false });
        fireEvent.keyDown(document, { key: '?' });
        expect(screen.queryByRole('dialog', { name: 'Keyboard shortcuts' })).toBeNull();
    });

    it('visits a go-to page on g then its key, and lists it in the shortcuts', () => {
        const { onNavigate } = shell({ goTo: [{ key: 'q', href: '/queue', label: 'Go to the queue' }] });
        fireEvent.keyDown(document, { key: 'g' });
        fireEvent.keyDown(document, { key: 'q' });
        expect(onNavigate).toHaveBeenCalledWith('/queue');
        fireEvent.keyDown(document, { key: 'q' });
        expect(onNavigate).toHaveBeenCalledOnce();
        fireEvent.keyDown(document, { key: '?' });
        const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
        expect(within(dialog).getByRole('heading', { name: 'Go to' })).toBeVisible();
        expect(within(dialog).getByText('Go to the queue')).toBeVisible();
    });

    it('takes no go-to key while typing or after another key', () => {
        const goTo = [{ key: 'q', href: '/queue', label: 'Go to the queue' }];
        const { onNavigate } = shell({ goTo });
        const field = document.createElement('input');
        document.body.append(field);
        fireEvent.keyDown(field, { key: 'g' });
        fireEvent.keyDown(field, { key: 'q' });
        fireEvent.keyDown(document, { key: 'g' });
        fireEvent.keyDown(document, { key: 'x' });
        fireEvent.keyDown(document, { key: 'q' });
        expect(onNavigate).not.toHaveBeenCalled();
        field.remove();
    });

    it('takes no go-to key with single-key shortcuts off', () => {
        const { onNavigate } = shell({
            goTo: [{ key: 'q', href: '/queue', label: 'Go to the queue' }],
            singleKeyShortcuts: false,
        });
        fireEvent.keyDown(document, { key: 'g' });
        fireEvent.keyDown(document, { key: 'q' });
        expect(onNavigate).not.toHaveBeenCalled();
    });

    it('lists the shortcuts on ?', () => {
        shell();
        fireEvent.keyDown(document, { key: '?' });
        const dialog = screen.getByRole('dialog', { name: 'Keyboard shortcuts' });
        expect(within(dialog).getByText('Command menu')).toBeVisible();
        expect(within(dialog).getByRole('link', { name: /Turn them off in Preferences/ })).toHaveAttribute(
            'href',
            '/preferences',
        );
    });

    it('offers the other products from the sidebar header, the current one marked', () => {
        shell();
        fireEvent.click(screen.getByRole('button', { name: /Invented One/ }));
        expect(screen.getByRole('menuitem', { name: /Invented Two/ })).toHaveAttribute('href', '/two');
        expect(screen.getByRole('menuitem', { name: /Invented One/ })).toHaveAttribute('aria-current', 'page');
    });

    it('signs out from the user menu', () => {
        const { signOut } = shell();
        fireEvent.click(screen.getByRole('button', { name: /Sam Example/ }));
        expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute('href', '/profile');
        expect(screen.getByRole('menuitem', { name: /Keyboard shortcuts/ })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
        expectSignOutPosted(signOut);
    });
});

describe('AppShell on a phone', () => {
    it('opens the sidebar as a menu sheet with the account inline', async () => {
        window.innerWidth = 390;
        const { signOut } = shell();
        await act(async () => undefined);
        fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
        const sheet = screen.getByRole('dialog');
        expect(within(sheet).getByRole('link', { name: 'Settings' })).toBeVisible();
        fireEvent.click(within(sheet).getByRole('button', { name: 'Log out' }));
        expectSignOutPosted(signOut);
    });
});

describe('the user menu', () => {
    it('changes the language through the console', () => {
        const { onLanguageChange } = shell();
        fireEvent.click(screen.getByRole('button', { name: /Sam Example/ }));
        fireEvent.click(screen.getByRole('menuitem', { name: /Language/ }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'Nederlands' }));
        expect(onLanguageChange).toHaveBeenCalledWith('nl');
    });

    it('changes the theme', () => {
        shell({}, true);
        fireEvent.click(screen.getByRole('button', { name: /Sam Example/ }));
        fireEvent.click(screen.getByRole('menuitem', { name: /Theme/ }));
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }));
        expect(document.documentElement).toHaveClass('dark');
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'Light' }));
        expect(document.documentElement).not.toHaveClass('dark');
    });

    it('opens the shortcuts from the menu', () => {
        shell();
        fireEvent.click(screen.getByRole('button', { name: /Sam Example/ }));
        fireEvent.click(screen.getByRole('menuitem', { name: /Keyboard shortcuts/ }));
        expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    });
});

// A console that reads without a session draws the shell for a visitor.
const visitor: AppShellProps['account'] = {
    viewer: { kind: 'visitor', signInHref: '/sign-in' },
    preferencesHref: '/preferences',
    languages: [{ code: 'en', name: 'English' }],
    language: 'en',
    onLanguageChange: () => undefined,
};

describe('the user menu of a visitor', () => {
    it('ends in Sign in, with no Profile and no Log out', () => {
        shell({ account: visitor });
        fireEvent.click(screen.getByRole('button', { name: /Not signed in/ }));
        expect(screen.getByRole('menuitem', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
        expect(screen.getByRole('menuitem', { name: 'Preferences' })).toHaveAttribute('href', '/preferences');
        expect(screen.queryByRole('menuitem', { name: 'Profile' })).toBeNull();
        expect(screen.queryByRole('menuitem', { name: 'Log out' })).toBeNull();
        expect(document.querySelector('form[data-sign-out]')).toBeNull();
    });

    it('ends in Sign in in the phone menu sheet', async () => {
        window.innerWidth = 390;
        shell({ account: visitor });
        await act(async () => undefined);
        fireEvent.click(screen.getByRole('button', { name: 'Open the menu' }));
        const sheet = screen.getByRole('dialog');
        expect(within(sheet).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
        expect(within(sheet).queryByRole('button', { name: 'Log out' })).toBeNull();
        expect(within(sheet).queryByRole('link', { name: 'Profile' })).toBeNull();
    });
});

describe('the product switcher', () => {
    it('draws a plain brand row for a console alone on its site', () => {
        shell({ products: [] });
        expect(screen.queryByRole('button', { name: /Invented One/ })).toBeNull();
        expect(screen.getAllByText('Invented One').length).toBeGreaterThan(0);
    });
});

describe('the product marks', () => {
    it('draws each product of the family in a light and a dark form, hidden from a screen reader', () => {
        const { container } = render(
            <>
                {familyProducts.map((product) => (
                    <ProductMark key={product} product={product} />
                ))}
            </>,
        );
        const marks = container.querySelectorAll('[data-product]');
        expect([...marks].map((mark) => mark.getAttribute('data-product'))).toEqual([...familyProducts]);
        for (const mark of marks) {
            const forms = mark.querySelectorAll('svg[aria-hidden="true"]');
            expect(forms).toHaveLength(2);
            expect(forms[0]).toHaveClass('dark:hidden');
            expect(forms[1]).toHaveClass('hidden', 'dark:block');
            expect(forms[0]?.innerHTML).not.toBe('');
        }
    });

    it('fills the tile of the product switcher', () => {
        shell({
            product: { id: 'ferrotask', name: 'FerroTASK', logo: <ProductMark product="ferrotask" />, href: '/' },
        });
        expect(document.querySelector('[data-product="ferrotask"]')).toHaveClass('size-full');
    });
});
