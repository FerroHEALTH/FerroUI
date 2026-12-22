// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { SignInPage, type SignInValues } from './auth-pages';
import type { DemoAccount } from './demo-account';

const account: DemoAccount = { username: 'demo.nurse', secret: 'invented-words-only' };

function page(demoAccount?: DemoAccount) {
    return (
        <SignInPage
            product={{ name: 'FerroTEST', logo: null }}
            organisation="Acme"
            basic={{ onSubmit: vi.fn<(values: SignInValues) => void>() }}
            language={{ languages: [], language: 'en', onLanguageChange: vi.fn<(code: string) => void>() }}
            demoAccount={demoAccount}
        />
    );
}

describe('the demo account on the sign-in page', () => {
    afterEach(() => {
        Reflect.deleteProperty(navigator, 'clipboard');
    });

    it('stands between the product and the card, each value as text under its label', () => {
        render(page(account));
        const block = screen.getByRole('region', { name: 'Demo account' });
        expect(
            within(block)
                .getAllByRole('term')
                .map((term) => term.textContent),
        ).toEqual(['Username', 'Password']);
        expect(within(block).getByText('demo.nurse').tagName).toBe('CODE');
        expect(within(block).getByText('invented-words-only').tagName).toBe('CODE');
        expect(block.previousElementSibling).toHaveTextContent('FerroTEST');
        expect(block.nextElementSibling).toHaveAttribute('data-slot', 'card');
    });

    it.each([
        ['Copy username', 'demo.nurse'],
        ['Copy password', 'invented-words-only'],
    ])('copies the value of "%s" and announces it with no shell around the page', async (name, value) => {
        const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue();
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        const { container } = render(page(account));
        fireEvent.click(screen.getByRole('button', { name }));
        expect(writeText).toHaveBeenCalledWith(value);
        const said = await screen.findAllByText('Copied');
        expect(said[0]?.closest('[aria-live="polite"]')).not.toBeNull();
        expect(container).toContainElement(said[0] ?? null);
    });

    it('leaves the form to the reader and the password manager', () => {
        render(page(account));
        const username = screen.getByLabelText('Username');
        const secret = screen.getByLabelText('Password');
        expect(username).toHaveValue('');
        expect(username).toHaveAttribute('autocomplete', 'username');
        expect(secret).toHaveValue('');
        expect(secret).toHaveAttribute('autocomplete', 'current-password');
        expect(screen.getByRole('region', { name: 'Demo account' }).querySelector('input')).toBeNull();
    });

    it('draws the note and the links the console passes', () => {
        render(page({ ...account, note: 'Every patient is invented.', links: [{ label: 'About', href: '/about' }] }));
        const block = screen.getByRole('region', { name: 'Demo account' });
        expect(within(block).getByText('Every patient is invented.')).toBeVisible();
        expect(within(block).getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    });

    it('draws no list without links', () => {
        render(page(account));
        expect(within(screen.getByRole('region', { name: 'Demo account' })).queryByRole('list')).toBeNull();
    });

    it('speaks Dutch on a Dutch page', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                {page(account)}
            </I18nProvider>,
        );
        expect(screen.getByRole('region', { name: 'Demoaccount' })).toBeVisible();
        expect(screen.getByRole('button', { name: 'Gebruikersnaam kopiëren' })).toBeVisible();
        expect(screen.getByRole('button', { name: 'Wachtwoord kopiëren' })).toBeVisible();
    });

    it('leaves the page as it was without one', () => {
        const { container } = render(page());
        const card = container.querySelector('[data-slot="card"]');
        expect(card?.previousElementSibling).toHaveTextContent('FerroTEST');
        expect(card?.previousElementSibling?.previousElementSibling).toBeNull();
        expect(container.querySelector('[data-slot="demo-account"]')).toBeNull();
        expect(container.querySelector('[aria-live]')).toBeNull();
        expect(screen.queryByRole('button', { name: /^Copy/ })).toBeNull();
    });
});
