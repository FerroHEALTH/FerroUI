// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { SecretField, secretDraft, secretModes, type SecretDraft } from './secret-field';

type Props = Partial<{
    set: boolean;
    required: boolean;
    multiline: boolean;
    error: string;
    draft: SecretDraft;
    onChange: (draft: SecretDraft) => void;
    locale: string;
}>;

function draw({ set = true, required = false, multiline = false, error, draft, onChange, locale = 'en' }: Props = {}) {
    const changed = onChange ?? vi.fn<(draft: SecretDraft) => void>();
    function Held() {
        const [value, setValue] = useState<SecretDraft>(draft ?? secretDraft(set, required));
        return (
            <SecretField
                label="Client secret"
                name="client-secret"
                set={set}
                required={required}
                multiline={multiline}
                error={error}
                value={value}
                onChange={(next) => {
                    changed(next);
                    setValue(next);
                }}
            />
        );
    }
    render(
        <I18nProvider locale={locale} timeZone="Europe/Amsterdam" dateFormat="medium">
            <Held />
        </I18nProvider>,
    );
    return changed;
}

describe('secretModes', () => {
    it('offers Keep, Set a value, Read from a file and Clear while an optional secret is set', () => {
        expect(secretModes(true, false)).toEqual(['keep', 'value', 'file', 'clear']);
    });

    it('offers no Clear for a required secret', () => {
        expect(secretModes(true, true)).toEqual(['keep', 'value', 'file']);
    });

    it('offers no Keep and no Clear for a required secret that is not set', () => {
        expect(secretModes(false, true)).toEqual(['value', 'file']);
    });

    it('offers Keep, as leaving it unset, and no Clear for an optional secret that is not set', () => {
        expect(secretModes(false, false)).toEqual(['keep', 'value', 'file']);
    });
});

describe('secretDraft', () => {
    it('starts on Keep while a secret is set', () => {
        expect(secretDraft(true, true)).toEqual({
            mode: 'keep',
            value: '',
            file: '',
        });
    });

    it('starts on Set a value for a required secret that is not set', () => {
        expect(secretDraft(false, true)).toEqual({
            mode: 'value',
            value: '',
            file: '',
        });
    });
});

describe('SecretField', () => {
    it('is a radio group named by the secret, with whether it is set', () => {
        draw();
        expect(screen.getByRole('radiogroup', { name: 'Client secret' })).toBeVisible();
        expect(screen.getByText('Set')).toBeVisible();
        expect(screen.getByRole('radio', { name: 'Keep' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('radio', { name: 'Clear' })).toBeInTheDocument();
    });

    it('says a secret is not set and offers to leave an optional one unset', () => {
        draw({ set: false });
        expect(screen.getByText('Not set')).toBeVisible();
        expect(screen.getByRole('radio', { name: 'Leave unset' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.queryByRole('radio', { name: 'Clear' })).toBeNull();
        expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription('It stays unset.');
    });

    it('describes the chosen mode in one line', () => {
        draw();
        expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription(
            'Write-only: it is never shown. It stays as it is.',
        );
    });

    it('takes a new value in a password input named by the secret', () => {
        draw();
        fireEvent.click(screen.getByRole('radio', { name: 'Set a value' }));
        const input = screen.getByLabelText('New value');
        expect(input).toHaveAccessibleName('Client secret New value');
        expect(input).toHaveAttribute('type', 'password');
        expect(input).toHaveAttribute('autocomplete', 'new-password');
    });

    it('takes a PEM in a textarea when multiline', () => {
        draw({ multiline: true, set: false, required: true });
        expect(screen.getByLabelText('New value').tagName).toBe('TEXTAREA');
    });

    it('takes a file path', () => {
        const onChange = draw();
        fireEvent.click(screen.getByRole('radio', { name: 'Read from a file' }));
        fireEvent.change(screen.getByLabelText('File path'), {
            target: { value: '/run/secrets/a' },
        });
        expect(onChange).toHaveBeenLastCalledWith({
            mode: 'file',
            value: '',
            file: '/run/secrets/a',
        });
        expect(screen.getByLabelText('File path')).toHaveAccessibleDescription('An absolute path on the server.');
    });

    it('empties the value when the reader leaves Set a value', () => {
        const onChange = draw();
        fireEvent.click(screen.getByRole('radio', { name: 'Set a value' }));
        fireEvent.change(screen.getByLabelText('New value'), {
            target: { value: 'invented-1' },
        });
        fireEvent.click(screen.getByRole('radio', { name: 'Keep' }));
        expect(onChange).toHaveBeenLastCalledWith({
            mode: 'keep',
            value: '',
            file: '',
        });
    });

    it('marks the input invalid and describes it with the error, the words staying in ink', () => {
        draw({ set: false, required: true, error: 'Enter the client secret.' });
        const input = screen.getByLabelText('New value');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(input).toHaveAccessibleDescription('Enter the client secret.');
        expect(input.closest('[data-slot=secret-field]')).not.toHaveAttribute('data-invalid');
    });

    it('never draws the value it holds while kept', () => {
        draw({ draft: { mode: 'keep', value: 'invented-secret', file: '' } });
        expect(screen.queryByDisplayValue('invented-secret')).toBeNull();
        expect(screen.queryByText('invented-secret')).toBeNull();
    });

    it('speaks Dutch', () => {
        draw({ locale: 'nl', set: false });
        expect(screen.getByText('Niet ingesteld')).toBeVisible();
        expect(screen.getByRole('radio', { name: 'Leeg laten' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Uit een bestand lezen' })).toBeInTheDocument();
    });
});
