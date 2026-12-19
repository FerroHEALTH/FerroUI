// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { FileDropzone } from './file-dropzone';

const archive = () => new File([new Uint8Array(2_048)], 'Invented_2.82.zip', { type: 'application/zip' });

function Controlled({ onChange, error }: Readonly<{ onChange?: (file: File | null) => void; error?: string }>) {
    const [file, setFile] = useState<File | null>(null);
    return (
        <FileDropzone
            label="Release file"
            description="A release archive or FHIR resources as NDJSON."
            accept=".zip"
            file={file}
            error={error}
            onChange={(next) => {
                setFile(next);
                onChange?.(next);
            }}
        />
    );
}

describe('FileDropzone', () => {
    it('is a native file input named by its label and described by its line (HTML, File Upload state)', () => {
        render(<Controlled />);
        const input = screen.getByLabelText('Release file');
        expect(input).toHaveAttribute('type', 'file');
        expect(input).toHaveAttribute('accept', '.zip');
        expect(input).toHaveAccessibleDescription('A release archive or FHIR resources as NDJSON.');
        expect(screen.getByText('Drop the file here, or choose one')).toBeVisible();
    });

    it('hands a chosen file on and shows its name and size', () => {
        const onChange = vi.fn<(file: File | null) => void>();
        render(<Controlled onChange={onChange} />);
        const file = archive();
        fireEvent.change(screen.getByLabelText('Release file'), { target: { files: [file] } });
        expect(onChange).toHaveBeenCalledWith(file);
        expect(screen.getByText('Invented_2.82.zip')).toBeVisible();
        expect(screen.getByText('2 kB')).toBeVisible();
    });

    it('takes a dropped file', () => {
        const onChange = vi.fn<(file: File | null) => void>();
        const view = render(<Controlled onChange={onChange} />);
        const zone = view.container.querySelector('[data-slot="file-dropzone"]');
        if (!(zone instanceof HTMLElement)) throw new Error('the dropzone should render its area');
        const file = archive();
        fireEvent.dragOver(zone, { dataTransfer: { files: [file] } });
        expect(zone).toHaveAttribute('data-over');
        fireEvent.drop(zone, { dataTransfer: { files: [file] } });
        expect(zone).not.toHaveAttribute('data-over');
        expect(onChange).toHaveBeenCalledWith(file);
    });

    it('removes the file and hands focus back to the input', () => {
        const onChange = vi.fn<(file: File | null) => void>();
        render(<Controlled onChange={onChange} />);
        fireEvent.change(screen.getByLabelText('Release file'), { target: { files: [archive()] } });
        fireEvent.click(screen.getByRole('button', { name: 'Remove Invented_2.82.zip' }));
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(screen.queryByText('Invented_2.82.zip')).toBeNull();
        expect(screen.getByLabelText('Release file')).toHaveFocus();
    });

    it('ties a field error to the input and marks it invalid', () => {
        render(<Controlled error="The archive is not a release this server reads." />);
        const input = screen.getByLabelText('Release file');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByText('Drop the file here, or choose one').parentElement).toHaveClass(
            'text-foreground',
            'border-destructive',
        );
        expect(input).toHaveAccessibleDescription(
            'A release archive or FHIR resources as NDJSON. The archive is not a release this server reads.',
        );
    });

    it('speaks Dutch under a Dutch locale', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Controlled />
            </I18nProvider>,
        );
        expect(screen.getByText('Sleep het bestand hierheen, of kies er een')).toBeVisible();
        fireEvent.change(screen.getByLabelText('Release file'), { target: { files: [archive()] } });
        expect(screen.getByRole('button', { name: 'Invented_2.82.zip verwijderen' })).toBeVisible();
    });
});
