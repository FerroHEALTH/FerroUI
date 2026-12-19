// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider } from '@/i18n';

import { OpenPageLayout } from './open-page-layout';

const product = { name: 'Invented', logo: <span>I</span> };
const language = {
    languages: [
        { code: 'en', name: 'English' },
        { code: 'nl', name: 'Nederlands' },
    ],
    language: 'en',
    onLanguageChange: () => undefined,
};

describe('OpenPageLayout', () => {
    it('draws the product, the organisation and the language in the header, and the page in main', () => {
        render(
            <OpenPageLayout product={product} organisation="Acme" language={language}>
                <h1>Connected apps</h1>
            </OpenPageLayout>,
        );
        const banner = screen.getByRole('banner');
        expect(within(banner).getByText('Invented')).toBeVisible();
        expect(within(banner).getByText(/Acme/)).toBeInTheDocument();
        expect(within(banner).getByRole('combobox', { name: 'Language' })).toBeVisible();
        expect(within(banner).queryByRole('button', { name: 'Log out' })).toBeNull();
        expect(within(screen.getByRole('main')).getByRole('heading', { name: 'Connected apps' })).toBeVisible();
    });

    it('logs out through a real form post carrying its fields', () => {
        render(
            <OpenPageLayout
                product={product}
                language={language}
                signOut={{ action: '/logout', fields: { _token: 'invented-token' } }}
            >
                <p>Page</p>
            </OpenPageLayout>,
        );
        const button = screen.getByRole('button', { name: 'Log out' });
        expect(button).toHaveAttribute('type', 'submit');
        const form = button.closest('form');
        expect(form).toHaveAttribute('method', 'post');
        expect(form).toHaveAttribute('action', '/logout');
        expect(form?.querySelector('input[type="hidden"][name="_token"]')).toHaveValue('invented-token');
    });

    it('draws its words in Dutch', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <OpenPageLayout product={product} language={language} signOut={{ action: '/logout' }}>
                    <p>Pagina</p>
                </OpenPageLayout>
            </I18nProvider>,
        );
        expect(screen.getByRole('button', { name: 'Afmelden' })).toBeVisible();
    });
});
