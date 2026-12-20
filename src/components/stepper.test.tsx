// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider } from '@/i18n';

import { Stepper, type Step } from './stepper';

const running: Step[] = [
    { id: 'read', title: 'Read the feed', state: 'done', detail: '38 s' },
    { id: 'download', title: 'Download the archive', state: 'done', detail: '4 min' },
    { id: 'build', title: 'Build the index', state: 'current' },
    { id: 'reload', title: 'Reload the server', state: 'todo' },
    { id: 'revalidate', title: 'Revalidate local resources', state: 'todo' },
];

describe('Stepper', () => {
    it('is an ordered list named by its label, one item per step in order', () => {
        render(<Stepper label="Steps of the import" steps={running} />);
        const list = screen.getByRole('list', { name: 'Steps of the import' });
        expect(list.tagName).toBe('OL');
        const items = within(list).getAllByRole('listitem');
        expect(items.map((item) => item.textContent)).toEqual([
            'Read the feed38 sDone',
            'Download the archive4 minDone',
            'Build the indexRunning',
            'Reload the serverTo do',
            'Revalidate local resourcesTo do',
        ]);
    });

    it('marks the step running now as the current step (WAI-ARIA 1.2, aria-current)', () => {
        render(<Stepper label="Steps" steps={running} />);
        const current = screen.getAllByRole('listitem').filter((item) => item.getAttribute('aria-current') === 'step');
        expect(current).toHaveLength(1);
        expect(current[0]).toHaveTextContent('Build the index');
    });

    it("writes a step's detail under its title, apart from its word", () => {
        const detail = 'The new record opens; the import is in the audit trail.';
        render(<Stepper label="Steps" steps={[{ id: 'done', title: 'Done', state: 'todo', detail }]} />);
        const item = screen.getByRole('listitem');
        const title = within(item).getByText('Done');
        const content = title.closest('[data-slot="item-content"]');
        expect(content).toContainElement(within(item).getByText(detail));
        expect(content).not.toContainElement(within(item).getByText('To do'));
    });

    it('states the place of the current step and ties it to the list', () => {
        render(<Stepper label="Steps" steps={running} />);
        expect(screen.getByRole('list', { name: 'Steps' })).toHaveAccessibleDescription('Step 3 of 5');
    });

    it('states where a run failed or was cancelled', () => {
        const failed = running.map((step) => (step.id === 'build' ? { ...step, state: 'failed' as const } : step));
        const { unmount } = render(<Stepper label="Steps" steps={failed} />);
        expect(screen.getByText('Failed at step 3 of 5')).toBeVisible();
        expect(screen.getByText('Failed')).toBeVisible();
        unmount();
        const cancelled = running.map((step) =>
            step.state === 'done' ? step : { ...step, state: 'cancelled' as const },
        );
        render(<Stepper label="Steps" steps={cancelled} />);
        expect(screen.getByText('Cancelled at step 3 of 5')).toBeVisible();
    });

    it('states no place when every step is done, and keeps each word for a screen reader', () => {
        const done = running.map((step) => ({ ...step, state: 'done' as const }));
        render(<Stepper label="Steps" steps={done} />);
        expect(screen.getByRole('list', { name: 'Steps' })).not.toHaveAttribute('aria-describedby');
        expect(screen.getAllByText('Done')).toHaveLength(5);
        expect(screen.getAllByText('Done')[0]).toHaveClass('sr-only');
    });

    it('speaks Dutch under a Dutch locale', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Stepper label="Stappen" steps={running} />
            </I18nProvider>,
        );
        expect(screen.getByRole('list', { name: 'Stappen' })).toHaveAccessibleDescription('Stap 3 van 5');
        expect(screen.getByText('Bezig')).toBeVisible();
        expect(screen.getAllByText('Nog te doen')).toHaveLength(2);
        expect(screen.getAllByText('Klaar')).toHaveLength(2);
    });
});

const launch: Step[] = [
    { id: 'patient', title: 'Patient', state: 'done' },
    { id: 'encounter', title: 'Encounter', state: 'done' },
    { id: 'allow', title: 'Allow', state: 'current' },
];

describe('Stepper in a row', () => {
    it('is an ordered list named by its label, with the current step marked', () => {
        render(<Stepper label="Steps" steps={launch} orientation="horizontal" />);
        const list = screen.getByRole('list', { name: 'Steps' });
        expect(list.tagName).toBe('OL');
        const items = within(list).getAllByRole('listitem');
        expect(items.map((item) => item.textContent)).toEqual(['PatientDone', '·EncounterDone', '·3Allow']);
        expect(items[2]).toHaveAttribute('aria-current', 'step');
        expect(items[0]).not.toHaveAttribute('aria-current');
    });

    it('describes the list with the place of the current step, out of sight', () => {
        render(<Stepper label="Steps" steps={launch} orientation="horizontal" />);
        expect(screen.getByRole('list', { name: 'Steps' })).toHaveAccessibleDescription('Step 3 of 3');
        expect(screen.getByText('Step 3 of 3')).toHaveClass('sr-only');
    });

    it('numbers a step still to do and keeps its word for a screen reader', () => {
        const first: Step[] = launch.map((step, index) => ({
            ...step,
            state: index === 0 ? ('current' as const) : ('todo' as const),
        }));
        render(<Stepper label="Steps" steps={first} orientation="horizontal" />);
        const items = screen.getAllByRole('listitem');
        expect(items.map((item) => item.textContent)).toEqual(['1Patient', '·2EncounterTo do', '·3AllowTo do']);
    });

    it('speaks Dutch on a Dutch page', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <Stepper label="Stappen" steps={launch} orientation="horizontal" />
            </I18nProvider>,
        );
        expect(screen.getByRole('list', { name: 'Stappen' })).toHaveAccessibleDescription('Stap 3 van 3');
    });
});
