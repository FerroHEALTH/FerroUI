// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { AuthLayout } from './auth-layout';
import {
    SessionExpiredPage,
    SignedOutPage,
    SignInPage,
    SignInStoppedPage,
    signInStops,
    type SignInValues,
} from './auth-pages';
import { en } from '@/i18n/en';
import { nl } from '@/i18n/nl';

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

    it('draws the basic form alone, its button the primary one, without a provider', () => {
        const onSubmit = vi.fn<(values: SignInValues) => void>();
        render(<SignInPage product={product} organisation="Acme" language={language} basic={{ onSubmit }} />);
        expect(screen.queryByRole('link', { name: /Continue with/ })).toBeNull();
        expect(screen.queryByText('or')).toBeNull();
        const submit = screen.getByRole('button', { name: 'Sign in' });
        expect(submit).toHaveClass('bg-primary');
        fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'invented.user' } });
        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'invented-words' } });
        fireEvent.click(submit);
        expect(onSubmit).toHaveBeenCalledWith({ username: 'invented.user', secret: 'invented-words' });
    });

    it('keeps the basic button quiet beside a provider', () => {
        render(
            <SignInPage
                product={product}
                organisation="Acme"
                provider={provider}
                language={language}
                basic={{ onSubmit: vi.fn<(values: SignInValues) => void>() }}
            />,
        );
        expect(screen.getByText('or')).toBeVisible();
        expect(screen.getByRole('button', { name: 'Sign in' })).not.toHaveClass('bg-primary');
    });

    it('refuses a page with no way to sign in at the type level', () => {
        // @ts-expect-error a sign-in page needs a provider, the basic form or both
        const none = <SignInPage product={product} organisation="Acme" language={language} />;
        expect(none).toBeTruthy();
    });

    it('draws its words in Dutch', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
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

describe('SignInStoppedPage', () => {
    it('says why for every reason ferrohealth-session gives, in English and Dutch', () => {
        for (const code of signInStops) {
            expect(en.auth.stopped[code]).not.toBe('');
            expect(nl.auth.stopped[code]).not.toBe('');
            expect(nl.auth.stopped[code]).not.toBe(en.auth.stopped[code]);
        }
    });

    it('offers to try again where a fresh sign-in may help', () => {
        render(
            <SignInStoppedPage
                product={product}
                language={language}
                code="not_completed"
                retry
                signInHref="/sign-in"
            />,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'The sign-in stopped' })).toBeVisible();
        expect(screen.getByText('The sign-in provider could not complete the sign-in.')).toBeVisible();
        expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/sign-in');
    });

    it('offers nothing to try where trying again cannot help', () => {
        render(
            <SignInStoppedPage
                product={product}
                language={language}
                code="untrusted_issuer"
                retry={false}
                signInHref="/sign-in"
            />,
        );
        expect(screen.getByText('This console does not trust the system that launched it.')).toBeVisible();
        expect(screen.queryByRole('link', { name: 'Try again' })).toBeNull();
    });

    it('speaks Dutch on a Dutch page', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <SignInStoppedPage product={product} language={language} code="full" retry signInHref="/sign-in" />
            </I18nProvider>,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Het aanmelden is gestopt' })).toBeVisible();
        expect(screen.getByRole('link', { name: 'Probeer het opnieuw' })).toBeVisible();
    });
});

describe('AuthLayout', () => {
    it('draws the column at login-03 width by default', () => {
        const { container } = render(
            <AuthLayout product={product} language={language}>
                <p>Card</p>
            </AuthLayout>,
        );
        const column = container.querySelector('[data-size]');
        expect(column).toHaveAttribute('data-size', 'sm');
        expect(column).toHaveClass('max-w-sm');
    });

    it.each([
        ['md', 'max-w-md'],
        ['lg', 'max-w-lg'],
    ] as const)('draws the %s column at %s', (size, width) => {
        const { container } = render(
            <AuthLayout product={product} language={language} size={size}>
                <p>Card</p>
            </AuthLayout>,
        );
        const column = container.querySelector('[data-size]');
        expect(column).toHaveAttribute('data-size', size);
        expect(column).toHaveClass(width);
        expect(column).not.toHaveClass('max-w-sm');
    });

    it('takes the size a page passes on', () => {
        const { container } = render(
            <SignedOutPage product={product} language={language} line="Signed out." signInHref="/sign-in" size="md" />,
        );
        expect(container.querySelector('[data-size]')).toHaveClass('max-w-md');
    });
});

describe('AuthLayout above', () => {
    it('draws its content between the product and the card', () => {
        const { container } = render(
            <AuthLayout product={product} language={language} above={<p>Steps of the launch</p>}>
                <p>Card</p>
            </AuthLayout>,
        );
        const column = container.querySelector('[data-size]');
        const order = [...(column?.children ?? [])].map((child) => child.textContent);
        expect(order.slice(0, 3)).toEqual(['FerroTEST', 'Steps of the launch', 'Card']);
    });

    it('draws nothing between them without it', () => {
        const { container } = render(
            <AuthLayout product={product} language={language}>
                <p>Card</p>
            </AuthLayout>,
        );
        const column = container.querySelector('[data-size]');
        expect([...(column?.children ?? [])].map((child) => child.textContent).slice(0, 2)).toEqual([
            'FerroTEST',
            'Card',
        ]);
    });
});
