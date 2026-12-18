// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { SignIn } from './sign-in';

const product = { name: 'FerroTEST', logo: null };
const provider = { name: 'FerroSMART', href: '/auth/redirect' };

describe('SignIn', () => {
    it('shows one provider link and no form by default', () => {
        render(<SignIn product={product} provider={provider} />);
        expect(screen.getByRole('link', { name: 'Sign in with FerroSMART' })).toHaveAttribute('href', '/auth/redirect');
        expect(screen.queryByLabelText('Password')).toBeNull();
    });

    it('posts the basic form with the standard autocomplete tokens', () => {
        const onSubmit = vi.fn<(values: { username: string; password: string }) => void>();
        render(<SignIn product={product} provider={provider} basic={{ onSubmit }} />);
        const username = screen.getByLabelText('Username');
        const password = screen.getByLabelText('Password');
        expect(username).toHaveAttribute('autocomplete', 'username');
        expect(password).toHaveAttribute('autocomplete', 'current-password');
        fireEvent.change(username, { target: { value: 'invented.user' } });
        fireEvent.change(password, { target: { value: 'invented-secret' } });
        fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(onSubmit).toHaveBeenCalledWith({ username: 'invented.user', password: 'invented-secret' });
    });

    it('ties a refusal to the password field', () => {
        render(
            <SignIn
                product={product}
                provider={provider}
                basic={{
                    onSubmit: vi.fn<(values: { username: string; password: string }) => void>(),
                    error: 'Wrong username or password',
                }}
            />,
        );
        const password = screen.getByLabelText('Password');
        expect(password).toHaveAttribute('aria-invalid', 'true');
        expect(password).toHaveAccessibleDescription('Wrong username or password');
    });
});
