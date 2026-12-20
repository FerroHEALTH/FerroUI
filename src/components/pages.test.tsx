// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AuditTrail } from './audit-trail';
import { ChartCard } from './chart-card';
import { CommandMenu } from './command-menu';
import { DataTable, type DataTableColumn } from './data-table';
import { HelpPage } from './help-page';
import { PreferencesPage, type PreferenceValues } from './preferences-page';
import { ThemeProvider } from './theme-provider';

const initial: PreferenceValues = {
    theme: 'light',
    density: 'comfortable',
    language: 'en',
    dateFormat: 'medium',
    timeZone: 'UTC',
    singleKeyShortcuts: true,
};

describe('PreferencesPage', () => {
    it('saves the choices the reader made', () => {
        const onSubmit = vi.fn<(values: PreferenceValues) => void>();
        render(
            <ThemeProvider>
                <PreferencesPage
                    kept="account"
                    initial={initial}
                    onSubmit={onSubmit}
                    cancelHref="/back"
                    languages={[{ code: 'en', name: 'English' }]}
                    timeZones={[{ value: 'UTC', label: 'UTC' }]}
                    shortcuts={[{ label: 'Command menu', keys: ['⌘', 'K'] }]}
                />
            </ThemeProvider>,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Preferences' })).toBeVisible();
        fireEvent.click(screen.getByRole('radio', { name: /Dark/ }));
        fireEvent.click(screen.getByRole('radio', { name: /Compact/ }));
        fireEvent.click(screen.getByRole('switch', { name: 'Single-key shortcuts' }));
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSubmit).toHaveBeenCalledWith({
            ...initial,
            theme: 'dark',
            density: 'compact',
            singleKeyShortcuts: false,
        });
        expect(document.documentElement).toHaveClass('dark');
        expect(screen.getByRole('link', { name: 'Cancel' })).toHaveAttribute('href', '/back');
    });

    it.each([
        ['account', 'Saved to your account, so they follow you to every browser.'],
        ['browser', 'Saved in this browser, so another browser starts from the defaults.'],
    ] as const)('says the choices are kept in the %s, as the console says', (kept, line) => {
        render(
            <PreferencesPage
                kept={kept}
                initial={initial}
                onSubmit={() => undefined}
                cancelHref="/back"
                languages={[{ code: 'en', name: 'English' }]}
                timeZones={[{ value: 'UTC', label: 'UTC' }]}
                shortcuts={[]}
            />,
        );
        expect(screen.getByText(line)).toBeVisible();
        expect(screen.queryByText(/every browser|this browser/)).toHaveTextContent(line);
    });

    it("draws each of the product's sections as a group named by its legend", () => {
        render(
            <PreferencesPage
                kept="account"
                initial={initial}
                onSubmit={() => undefined}
                cancelHref="/back"
                languages={[{ code: 'en', name: 'English' }]}
                timeZones={[{ value: 'UTC', label: 'UTC' }]}
                shortcuts={[]}
                sections={[{ id: 'versions', legend: 'Invented versions', content: <p>Invented choice</p> }]}
            />,
        );
        const group = screen.getByRole('group', { name: 'Invented versions' });
        expect(group).toContainElement(screen.getByText('Invented choice'));
        expect(screen.getByRole('group', { name: 'Appearance' })).not.toContainElement(
            screen.getByText('Invented choice'),
        );
    });
});

describe('HelpPage', () => {
    it('draws the tasks, the guides, the release notes, the diagnostic and About', () => {
        render(
            <HelpPage
                docsSearch={{ action: 'https://docs.example/book/', param: 'search' }}
                tasks={[{ id: 't', title: 'Review a pair', description: 'Compare two records.', href: '/queue' }]}
                guides={[{ id: 'g', title: 'Steward guide', href: 'https://docs.example/steward' }]}
                shortcuts={[{ label: 'Command menu', keys: ['⌘', 'K'] }]}
                release={{ version: '9.9.9', notes: ['A new thing.'], allHref: 'https://docs.example/changes' }}
                diagnostic={{
                    text: 'server 9.9.9',
                    supportHref: 'https://support.example/',
                    requestIds: ['req-b', 'req-a'],
                }}
                about={{
                    text: 'server 9.9.9',
                    sections: [{ id: 's', title: 'Server', facts: [{ id: 'v', label: 'Version', value: '9.9.9' }] }],
                }}
            />,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Help' })).toBeVisible();
        expect(screen.getByRole('searchbox', { name: 'Search the documentation' }).closest('form')).toHaveAttribute(
            'action',
            'https://docs.example/book/',
        );
        expect(screen.getByRole('searchbox', { name: 'Search the documentation' })).toHaveAttribute('name', 'search');
        expect(screen.getByRole('link', { name: /Review a pair/ })).toHaveAttribute('href', '/queue');
        expect(screen.getByRole('link', { name: 'Read' })).toHaveAccessibleDescription('Steward guide');
        expect(screen.getByText("What's new in 9.9.9")).toBeVisible();
        expect(screen.getByText('A new thing.')).toBeVisible();
        expect(screen.getByText(/Last requests: req-b, req-a/)).toBeVisible();
        expect(screen.getByRole('button', { name: /Copy diagnostic/ })).toBeVisible();
        expect(screen.getByRole('heading', { name: 'About' })).toBeVisible();
    });
});

describe('AuditTrail', () => {
    it('shows a record and its details when its time is picked', () => {
        render(
            <AuditTrail
                entries={[
                    {
                        id: 'a',
                        at: '18 Dec 14:03',
                        actor: 'Sam Example',
                        action: 'Viewed person',
                        subject: '0193',
                        requestId: 'req-1',
                        details: [{ id: 'c', label: 'Client', value: 'Console' }],
                    },
                ]}
                page={{ index: 0, size: 25, total: 1 }}
                sorting={[]}
                onPageChange={() => undefined}
                onSortingChange={() => undefined}
                empty="Nothing yet"
            />,
        );
        expect(screen.getByRole('table', { name: 'Audit trail' })).toBeVisible();
        const time = screen.getByRole('button', { name: '18 Dec 14:03' });
        expect(time).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(time);
        expect(time).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByText('Console')).toBeVisible();
    });

    it('links a subject that names where it lives, in the table and the record', () => {
        render(
            <AuditTrail
                entries={[
                    {
                        id: 'a',
                        at: '18 Dec 14:03',
                        actor: 'Sam Example',
                        action: 'Viewed person',
                        subject: '0193',
                        subjectHref: '/persons/0193',
                        requestId: 'req-1',
                    },
                    {
                        id: 'b',
                        at: '18 Dec 14:02',
                        actor: 'Sam Example',
                        action: 'Signed in',
                        subject: 'sam',
                        requestId: 'req-2',
                    },
                ]}
                page={{ index: 0, size: 25, total: 2 }}
                sorting={[]}
                onPageChange={() => undefined}
                onSortingChange={() => undefined}
                empty="Nothing yet"
            />,
        );
        expect(screen.getByRole('link', { name: '0193' })).toHaveAttribute('href', '/persons/0193');
        expect(screen.queryByRole('link', { name: 'sam' })).toBeNull();
        expect(screen.getByText('sam')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: '18 Dec 14:03' }));
        expect(screen.getAllByRole('link', { name: '0193' })).toHaveLength(2);
    });
});

type Row = { id: string; name: string; note: string };
const columns: DataTableColumn<Row>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'note', header: 'Note' },
];

describe('DataTable toolbar and row menu', () => {
    it('hides an optional column until the View menu shows it', () => {
        render(
            <DataTable<Row>
                caption="Invented rows"
                columns={columns}
                rows={[{ id: 'a', name: 'Invented one', note: 'A note' }]}
                rowId={(row) => row.id}
                page={{ index: 0, size: 25, total: 1 }}
                sorting={[]}
                onPageChange={() => undefined}
                onSortingChange={() => undefined}
                optionalColumns={['note']}
                empty="Nothing"
            />,
        );
        expect(screen.queryByText('A note')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: /View/ }));
        fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Note' }));
        expect(screen.getByText('A note')).toBeVisible();
    });

    it('filters through the search box and opens a row menu', () => {
        const onChange = vi.fn<(value: string) => void>();
        const onSelect = vi.fn<() => void>();
        render(
            <DataTable<Row>
                caption="Invented rows"
                columns={columns}
                rows={[{ id: 'a', name: 'Invented one', note: 'A note' }]}
                rowId={(row) => row.id}
                page={{ index: 0, size: 25, total: 1 }}
                sorting={[]}
                onPageChange={() => undefined}
                onSortingChange={() => undefined}
                search={{ kind: 'live', value: '', onChange, placeholder: 'Filter by name' }}
                rowActions={() => [{ id: 'open', label: 'Open', onSelect }]}
                empty="Nothing"
            />,
        );
        fireEvent.change(screen.getByRole('searchbox', { name: 'Filter by name' }), { target: { value: 'inv' } });
        expect(onChange).toHaveBeenCalledWith('inv');
        fireEvent.click(screen.getByRole('button', { name: 'Row actions' }));
        fireEvent.click(screen.getByRole('menuitem', { name: 'Open' }));
        expect(onSelect).toHaveBeenCalledOnce();
    });
});

describe('CommandMenu', () => {
    it('hands the query to the server when the console searches', () => {
        const onQueryChange = vi.fn<(query: string) => void>();
        render(
            <CommandMenu
                open
                onOpenChange={() => undefined}
                sections={[{ heading: 'Persons', note: 'Opening a person is logged', entries: [] }]}
                onNavigate={() => undefined}
                onShortcuts={() => undefined}
                singleKey
                query=""
                onQueryChange={onQueryChange}
            />,
        );
        const dialog = screen.getByRole('dialog', { name: 'Command menu' });
        fireEvent.change(within(dialog).getByRole('combobox'), { target: { value: 'jor' } });
        expect(onQueryChange).toHaveBeenCalledWith('jor');
    });

    it('runs an action entry', () => {
        const onSelect = vi.fn<() => void>();
        const onOpenChange = vi.fn<(open: boolean) => void>();
        render(
            <CommandMenu
                open
                onOpenChange={onOpenChange}
                sections={[{ heading: 'Actions', entries: [{ id: 'x', title: 'Export', onSelect }] }]}
                onNavigate={() => undefined}
                onShortcuts={() => undefined}
                singleKey
            />,
        );
        fireEvent.click(screen.getByRole('option', { name: 'Export' }));
        expect(onSelect).toHaveBeenCalledOnce();
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('opens the shortcuts from their entry, titled in the package words with the ? key', () => {
        const onShortcuts = vi.fn<() => void>();
        const onOpenChange = vi.fn<(open: boolean) => void>();
        render(
            <CommandMenu
                open
                onOpenChange={onOpenChange}
                sections={[{ heading: 'Actions', entries: [{ id: 'keys', action: 'shortcuts' }] }]}
                onNavigate={() => undefined}
                onShortcuts={onShortcuts}
                singleKey
            />,
        );
        const entry = screen.getByRole('option', { name: /Keyboard shortcuts/ });
        expect(entry).toHaveTextContent('?');
        fireEvent.click(entry);
        expect(onShortcuts).toHaveBeenCalledOnce();
        expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('shows no ? key on the shortcuts entry while single-key shortcuts are off', () => {
        render(
            <CommandMenu
                open
                onOpenChange={() => undefined}
                sections={[{ heading: 'Actions', entries: [{ id: 'keys', action: 'shortcuts' }] }]}
                onNavigate={() => undefined}
                onShortcuts={() => undefined}
                singleKey={false}
            />,
        );
        expect(screen.getByRole('option', { name: 'Keyboard shortcuts' })).not.toHaveTextContent('?');
    });
});

describe('ChartCard', () => {
    it('gives the chart its text alternative and its periods', () => {
        const onPeriodChange = vi.fn<(period: string) => void>();
        render(
            <ChartCard
                title="Records per day"
                data={[
                    { day: '1', a: 1 },
                    { day: '2', a: 2 },
                ]}
                xKey="day"
                series={[{ key: 'a', label: 'FHIR' }]}
                summary="1 to 2 records a day."
                periods={[
                    { value: '7d', label: '7 days' },
                    { value: '30d', label: '30 days' },
                ]}
                period="7d"
                onPeriodChange={onPeriodChange}
            />,
        );
        expect(screen.getByRole('heading', { name: 'Records per day' })).toBeVisible();
        expect(screen.getByText('1 to 2 records a day.')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: '30 days' }));
        expect(onPeriodChange).toHaveBeenCalledWith('30d');
    });
});

describe('ChartCard kinds', () => {
    const data = [
        { hour: '00:00', fhir: 18, hl7: 10, pmir: 2 },
        { hour: '01:00', fhir: 13, hl7: 7, pmir: 2 },
    ];
    const series = [
        { key: 'fhir', label: 'FHIR' },
        { key: 'hl7', label: 'HL7 v2' },
        { key: 'pmir', label: 'PMIR' },
    ];

    it('colours stacked bars in the accent at falling strength', () => {
        const { container } = render(
            <ChartCard
                kind="stacked-bars"
                title="Records fed per hour"
                data={data}
                xKey="hour"
                series={series}
                summary="52 records in two hours."
            />,
        );
        const style = container.querySelector('style')?.textContent ?? '';
        expect(style).toContain('--color-fhir: var(--chart-1);');
        expect(style).toContain('--color-hl7: color-mix(in oklab, var(--chart-1) 50%, var(--card));');
        expect(style).toContain('--color-pmir: color-mix(in oklab, var(--chart-1) 22%, var(--card));');
        expect(screen.getByText('52 records in two hours.')).toBeVisible();
    });

    it('colours areas one chart colour each', () => {
        const { container } = render(
            <ChartCard title="Records fed" data={data} xKey="hour" series={series} summary="52 records." />,
        );
        const style = container.querySelector('style')?.textContent ?? '';
        expect(style).toContain('--color-hl7: var(--chart-2);');
        expect(style).toContain('--color-pmir: var(--chart-3);');
    });
});
