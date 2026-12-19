// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RunResult } from './run-result';

const request = 'GET /fhir/ValueSet/$validate-code?url=https://acme.example/vs/invented&code=11687002';
const json = JSON.stringify(
    { resourceType: 'Parameters', parameter: [{ name: 'result', valueBoolean: false }] },
    null,
    2,
);

function draw(extra: Partial<Parameters<typeof RunResult>[0]> = {}) {
    return render(
        <RunResult
            title="Result"
            verdict={{ tone: 'bad', label: 'Not in the value set' }}
            meta="200 OK · 4 ms"
            rows={[
                { id: 'result', label: 'Result', value: 'false' },
                { id: 'display', label: 'Display', value: 'Gestational diabetes' },
            ]}
            request={request}
            copyLabel="Copy request"
            json={json}
            jsonLabel="Parameters JSON"
            {...extra}
        />,
    );
}

describe('RunResult', () => {
    it('is a section named by its heading, with the verdict and the status line', () => {
        draw();
        expect(screen.getByRole('region', { name: 'Result' })).toBeVisible();
        expect(screen.getByRole('heading', { level: 2, name: 'Result' })).toBeVisible();
        expect(screen.getByText('Not in the value set')).toBeVisible();
        expect(screen.getByText('200 OK · 4 ms')).toBeVisible();
    });

    it('draws the answer as key and value rows', () => {
        draw();
        expect(screen.getByText('Display')).toBeVisible();
        expect(screen.getByText('Gestational diabetes')).toBeVisible();
    });

    it('draws an answer of its own in place of rows', () => {
        draw({ rows: undefined, children: <p>Three matches</p> });
        expect(screen.getByText('Three matches')).toBeVisible();
        expect(screen.queryByText('Display')).toBeNull();
    });

    it('copies the request', async () => {
        const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        draw();
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Copy request' }));
        });
        expect(writeText).toHaveBeenCalledWith(request);
    });

    it('keeps the JSON closed until the reader opens it', () => {
        draw();
        const toggle = screen.getByRole('button', { name: 'Parameters JSON' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText(/"resourceType": "Parameters"/)).toBeNull();
        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText(/"resourceType": "Parameters"/)).toBeVisible();
        expect(screen.getByRole('button', { name: 'Copy Parameters JSON' })).toBeVisible();
    });
});
