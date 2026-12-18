// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { SessionExpiredPage, SignedOutPage, SignInPage, type SignInValues } from './auth-pages';

const product = { name: 'FerroTEST', logo: null };
const provider = { name: 'FerroSMART', href: '/auth/redirect' };
const language = {
    languages: [
        { code: 'en', name: 'English' },
        { code: 'nl', name: 'Nederlands' },
    ],
    language: 'en',
    onLanguageChange: vi.fn<(code: string) => void>(),
};

describe('SignInPage', () => {
    it('shows one provider link and no form by default', () => {
        render(<SignInPage product={product} organisation="Acme" provider={provider} language={language} />);
        expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
        expect(screen.getByText('Use your Acme account.')).toBeVisible();
        expect(screen.getByRole('link', { name: 'Continue with FerroSMART' })).toHaveAttribute(
            'href',
            '/auth/redirect',
        );
        expect(screen.queryByLabelText('Password')).toBeNull();
    });

    it('posts the basic form with the standard autocomplete tokens', () => {
        const onSubmit = vi.fn<(values: SignInValues) => void>();
        render(
            <SignInPage
                product={product}
                organisation="Acme"
                provider={provider}
                language={language}
                basic={{ onSubmit }}
            />,
        );
        const username = screen.getByLabelText('Username');
        const secret = screen.getByLabelText('Password');
        expect(username).toHaveAttribute('autocomplete', 'username');
        expect(secret).toHaveAttribute('autocomplete', 'current-password');
        fireEvent.change(username, { target: { value: 'invented.user' } });
        fireEvent.change(secret, { target: { value: 'invented-words' } });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(onSubmit).toHaveBeenCalledWith({ username: 'invented.user', secret: 'invented-words' });
    });

    it('ties a refusal to the password field', () => {
        render(
            <SignInPage
                product={product}
                organisation="Acme"
                provider={provider}
                language={language}
                basic={{ onSubmit: vi.fn<(values: SignInValues) => void>(), error: 'Wrong username or password' }}
            />,
        );
        const secret = screen.getByLabelText('Password');
        expect(secret).toHaveAttribute('aria-invalid', 'true');
        expect(secret).toHaveAccessibleDescription('Wrong username or password');
    });

    it('draws its words in Dutch', () => {
        render(
            <I18nProvider locale="nl-NL">
                <SignInPage product={product} organisation="Acme" provider={provider} language={language} />
            </I18nProvider>,
        );
        expect(screen.getByRole('link', { name: 'Doorgaan met FerroSMART' })).toBeVisible();
    });
});

describe('the notice pages', () => {
    it('confirms a sign-out and offers to sign in again', () => {
        render(<SignedOutPage product={product} language={language} line="Cleared." signInHref="/login" />);
        expect(screen.getByRole('heading', { name: 'You are signed out' })).toBeVisible();
        expect(screen.getByRole('link', { name: 'Sign in again' })).toHaveAttribute('href', '/login');
    });

    it('says a session expired and offers to sign in again', () => {
        render(<SessionExpiredPage product={product} language={language} line="Idle." signInHref="/login" />);
        expect(screen.getByRole('heading', { name: 'Your session expired' })).toBeVisible();
        expect(screen.getByText('Idle.')).toBeVisible();
    });
});
