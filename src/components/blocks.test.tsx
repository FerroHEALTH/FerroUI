// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConfirmDialog } from './confirm-dialog';
import { CopyButton } from './copy-button';
import { DefinitionList, KeyText } from './definition-list';
import { LanguageSelect } from './language-select';
import { TableSkeleton } from './page-skeleton';
import { DataTableFacet } from './data-table-facet';
import { ChoiceField, SwitchField } from './form-fields';
import { LoggedNote } from './logged-note';
import { MaskedIdentifier } from './masked-identifier';
import { NeedsAttention } from './needs-attention';
import { PageHeader } from './page-header';
import { PageTabs } from './page-tabs';
import { PersonSummary } from './person-summary';
import { SettingsSection } from './settings-section';
import { StatCards } from './stat-cards';
import { ForbiddenPage, NotFoundPage, UnavailablePage } from './status-pages';
import { I18nProvider } from '@/i18n';

afterEach(() => {
    vi.useRealTimers();
});

describe('PageHeader', () => {
    it('names the page in one h1 and puts the rest behind More', () => {
        const onSelect = vi.fn<() => void>();
        render(
            <PageHeader
                title="Invented list"
                description="Everything invented."
                primary={<button type="button">Create</button>}
                more={[
                    { id: 'export', label: 'Export', onSelect },
                    { id: 'drop', label: 'Delete…', destructive: true, onSelect },
                ]}
            />,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'Invented list' })).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
        const items = screen.getAllByRole('menuitem');
        expect(items.map((item) => item.textContent)).toEqual(['Export', 'Delete…']);
        fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
        expect(onSelect).toHaveBeenCalledOnce();
    });

    it('draws the initials before the title, hidden from a screen reader', () => {
        render(<PageHeader title="Jordan Sample" avatar="JS" />);
        const initials = screen.getByText('JS');
        expect(initials.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Jordan Sample');
        expect(initials.compareDocumentPosition(screen.getByRole('heading', { level: 1 }))).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it('puts the phone action bar after the header, sticky and drawn last in the page', () => {
        const { container } = render(
            <main>
                <PageHeader title="Invented list" primary={<button type="button">Create</button>} />
            </main>,
        );
        const bar = container.querySelector('main > [data-slot="page-actions"]');
        expect(bar).not.toBeNull();
        expect(bar?.previousElementSibling?.tagName).toBe('HEADER');
        expect(bar).toHaveClass('sticky', 'bottom-0', 'order-last');
    });

    it('draws no action bar without a primary action', () => {
        const { container } = render(<PageHeader title="Invented list" />);
        expect(container.querySelector('[data-slot="page-actions"]')).toBeNull();
    });

    it('breaks a long word in the title, so a URL wraps', () => {
        render(<PageHeader title="https://terminology.example.org/fhir/CodeSystem/invented" />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveClass('wrap-anywhere');
    });
});

describe('NeedsAttention', () => {
    it('links every item to the place that resolves it', () => {
        render(
            <NeedsAttention
                viewAllHref="/queue"
                items={[
                    { id: 'a', title: '12 pairs waited', meta: 'Queue', tone: 'warn', state: 'Waiting', href: '/q' },
                ]}
            />,
        );
        expect(screen.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
        expect(screen.getByRole('link', { name: /12 pairs waited/ })).toHaveAttribute('href', '/q');
        expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/queue');
    });
});

describe('StatCards', () => {
    it('shows at most four figures', () => {
        render(
            <StatCards stats={['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: `Figure ${id}`, value: '1' }))} />,
        );
        expect(screen.getAllByText('Figure d')).not.toHaveLength(0);
        expect(screen.queryAllByText('Figure e')).toHaveLength(0);
    });
});

// A phone's row: 300 px wide holding 600 px of tabs, the current one at 500 to 580 px.
const box = (left: number, width: number) => DOMRect.fromRect({ x: left, y: 0, width, height: 30 });
function narrow() {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.tagName === 'NAV' ? 600 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.tagName === 'NAV' ? 300 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        if (this.tagName === 'NAV') return box(0, 300);
        return this.querySelector('[aria-current="page"]') === null ? box(0, 80) : box(500, 80);
    });
}

describe('PageTabs', () => {
    it('marks the current tab as the current page', () => {
        render(
            <PageTabs
                label="Invented"
                tabs={[
                    { title: 'One', href: '/one', isActive: true },
                    { title: 'Two', href: '/two', count: 4 },
                ]}
            />,
        );
        expect(screen.getByRole('link', { name: 'One' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: /Two/ })).not.toHaveAttribute('aria-current');
    });

    describe('on a row narrower than its tabs', () => {
        const settings = [
            { title: 'General', href: '/general' },
            { title: 'Security', href: '/security' },
            { title: 'Storage', href: '/storage' },
            { title: 'Logging', href: '/logging', isActive: true },
        ];
        afterEach(() => {
            vi.restoreAllMocks();
        });

        it('scrolls the current tab into view, clear of the fade', () => {
            narrow();
            render(<PageTabs label="Settings" tabs={settings} />);
            expect(screen.getByRole('navigation', { name: 'Settings' }).scrollLeft).toBe(304);
        });

        it('fades the edge past which more tabs lie', () => {
            narrow();
            render(<PageTabs label="Settings" tabs={settings.map((tab) => ({ ...tab, isActive: false }))} />);
            const row = screen.getByRole('navigation', { name: 'Settings' });
            expect(row.style.maskImage).toBe(
                'linear-gradient(to right, black, black 24px, black calc(100% - 24px), transparent)',
            );
            row.scrollLeft = 300;
            fireEvent.scroll(row);
            expect(row.style.maskImage).toBe(
                'linear-gradient(to right, transparent, black 24px, black calc(100% - 24px), black)',
            );
        });

        it('draws no fade when every tab shows', () => {
            render(<PageTabs label="Settings" tabs={settings} />);
            expect(screen.getByRole('navigation', { name: 'Settings' }).style.maskImage).toBe('');
        });
    });
});

describe('SettingsSection', () => {
    it('says where each value comes from', () => {
        render(
            <SettingsSection
                title="General"
                section="[server]"
                settings={[
                    { id: 'a', label: 'Profile', value: 'production', source: 'file' },
                    { id: 'b', label: 'Listens on', value: '0.0.0.0:8080', source: 'environment' },
                ]}
            />,
        );
        expect(screen.getByText('production')).toBeVisible();
        expect(screen.getByRole('button', { name: 'From file' })).toBeVisible();
        expect(screen.getByRole('button', { name: 'From environment' })).toBeVisible();
    });

    it('names a command-line value and a value set in the console', () => {
        render(
            <SettingsSection
                title="Sync"
                settings={[
                    { id: 'a', label: 'Log level', value: 'info', source: 'set' },
                    { id: 'b', label: 'Keep records', value: '90 days', source: 'runtime' },
                ]}
            />,
        );
        expect(screen.getByRole('button', { name: 'From the command line' })).toBeVisible();
        expect(screen.getByRole('button', { name: 'Changed here' })).toBeVisible();
    });

    it('names them in Dutch on a Dutch page', () => {
        render(
            <I18nProvider locale="nl-NL" timeZone="Europe/Amsterdam" dateFormat="medium">
                <SettingsSection
                    title="Sync"
                    settings={[
                        { id: 'a', label: 'Log level', value: 'info', source: 'set' },
                        { id: 'b', label: 'Keep records', value: '90 days', source: 'runtime' },
                    ]}
                />
            </I18nProvider>,
        );
        expect(screen.getByRole('button', { name: 'Via de opdrachtregel' })).toBeVisible();
        expect(screen.getByRole('button', { name: 'Hier gewijzigd' })).toBeVisible();
    });
});

describe('ConfirmDialog', () => {
    it('keeps the description muted and draws its content in the foreground colour', () => {
        render(
            <ConfirmDialog
                open
                onOpenChange={() => undefined}
                title="Restrict it?"
                description="Invented description."
                confirmLabel="Restrict"
                onConfirm={() => undefined}
            >
                <span>Invented content</span>
            </ConfirmDialog>,
        );
        expect(screen.getByText('Invented description.')).toHaveClass('text-muted-foreground');
        const content = screen.getByText('Invented content').parentElement;
        expect(content).toHaveClass('text-foreground');
        expect(content).not.toHaveClass('text-muted-foreground');
    });

    it('acts only once the reader typed the word', () => {
        const onConfirm = vi.fn<() => void>();
        render(
            <ConfirmDialog
                open
                onOpenChange={() => undefined}
                title="Delete it?"
                description="This cannot be undone."
                confirmLabel="Delete"
                destructive
                typeToConfirm="M-1"
                onConfirm={onConfirm}
            />,
        );
        const button = screen.getByRole('button', { name: 'Delete' });
        expect(button).toBeDisabled();
        fireEvent.change(screen.getByLabelText('Type M-1 to confirm'), { target: { value: 'M-1' } });
        expect(button).toBeEnabled();
        fireEvent.click(button);
        expect(onConfirm).toHaveBeenCalledOnce();
    });

    it('says what the reader types, with the expected text after it', () => {
        render(
            <ConfirmDialog
                open
                onOpenChange={() => undefined}
                title="Delete this record?"
                description="This cannot be undone."
                confirmLabel="Delete"
                destructive
                typeToConfirm="7d2f9a1c"
                typeToConfirmLabel="Type the first 8 characters of the record id:"
                onConfirm={() => undefined}
            />,
        );
        expect(screen.getByRole('textbox')).toHaveAccessibleName(
            'Type the first 8 characters of the record id: 7d2f9a1c',
        );
        expect(screen.getByText('7d2f9a1c')).toHaveClass('font-mono');
    });

    it('acts at once when nothing needs typing', () => {
        render(
            <ConfirmDialog
                open
                onOpenChange={() => undefined}
                title="Retry?"
                description="The source is asked again."
                confirmLabel="Retry"
                onConfirm={() => undefined}
            />,
        );
        expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled();
    });
});

describe('MaskedIdentifier', () => {
    it('reveals on request and masks again when the time runs out', async () => {
        vi.useFakeTimers();
        render(<MaskedIdentifier last="123" label="National ID" reveal={async () => '999123'} seconds={2} />);
        expect(screen.getByText('ending in 123')).toBeInTheDocument();
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Reveal National ID' }));
        });
        expect(screen.getByText('999123')).toBeVisible();
        expect(screen.getByText('hides in 2 s')).toBeVisible();
        await act(async () => {
            vi.advanceTimersByTime(1000);
        });
        expect(screen.getByText('hides in 1 s')).toBeVisible();
        await act(async () => {
            vi.advanceTimersByTime(1000);
        });
        expect(screen.getByText('ending in 123')).toBeInTheDocument();
        expect(screen.queryByText('999123')).toBeNull();
    });

    it('draws four dots and the last characters, hidden from a screen reader', () => {
        render(<MaskedIdentifier last="4821" label="National ID" reveal={async () => null} />);
        expect(screen.getByText('•••• 4821')).toHaveAttribute('aria-hidden', 'true');
        expect(screen.getByText('ending in 4821')).toHaveClass('sr-only');
    });

    it('reads the last characters in Dutch', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <MaskedIdentifier last="4821" label="BSN" reveal={async () => null} />
            </I18nProvider>,
        );
        expect(screen.getByText('eindigend op 4821')).toBeInTheDocument();
    });

    it('stays masked when the server refuses', async () => {
        render(<MaskedIdentifier last="123" label="National ID" reveal={async () => null} />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Reveal National ID' }));
        });
        expect(screen.getByText('ending in 123')).toBeInTheDocument();
    });

    it('keeps the focus on its one icon button as the value shows and hides', async () => {
        render(<MaskedIdentifier last="123" label="National ID" reveal={async () => '999123'} />);
        const button = screen.getByRole('button', { name: 'Reveal National ID' });
        expect(button).toHaveTextContent('');
        button.focus();
        await act(async () => {
            fireEvent.click(button);
        });
        expect(screen.getByRole('button', { name: 'Hide National ID' })).toHaveFocus();
    });

    it('hides at once on Hide', async () => {
        render(<MaskedIdentifier last="123" label="National ID" reveal={async () => '999123'} />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Reveal National ID' }));
        });
        fireEvent.click(screen.getByRole('button', { name: 'Hide National ID' }));
        expect(screen.queryByText('999123')).toBeNull();
    });
});

describe('the form fields', () => {
    it('picks a choice card', () => {
        const onChange = vi.fn<(value: string) => void>();
        render(
            <ChoiceField
                legend="Kind"
                name="kind"
                value="a"
                onChange={onChange}
                choices={[
                    { value: 'a', title: 'Local' },
                    { value: 'b', title: 'National', description: 'Issued nationally.' },
                ]}
            />,
        );
        expect(screen.getByRole('radiogroup', { name: 'Kind' })).toBeVisible();
        fireEvent.click(screen.getByRole('radio', { name: /National/ }));
        expect(onChange).toHaveBeenCalledWith('b');
    });

    it('lays its cards out by its own width, a container query, never by the viewport', () => {
        render(
            <ChoiceField
                legend="Kind"
                name="kind"
                value="a"
                onChange={() => {}}
                choices={[
                    { value: 'a', title: 'Local' },
                    { value: 'b', title: 'National' },
                ]}
            />,
        );
        const group = screen.getByRole('radiogroup', { name: 'Kind' });
        expect(group.parentElement).toHaveClass('@container/choice');
        expect(group).toHaveClass('grid', '@lg/choice:grid-flow-col', '@lg/choice:auto-cols-fr');
        expect(group.className).not.toMatch(/(^| )sm:/);
    });

    it('turns a switch on', () => {
        const onChange = vi.fn<(checked: boolean) => void>();
        render(<SwitchField label="Sensitive" name="sensitive" checked={false} onChange={onChange} />);
        fireEvent.click(screen.getByRole('switch', { name: 'Sensitive' }));
        expect(onChange).toHaveBeenCalledWith(true);
    });
});

describe('DataTableFacet', () => {
    it('adds and clears a value', () => {
        const onChange = vi.fn<(selected: string[]) => void>();
        render(
            <DataTableFacet
                title="State"
                clearLabel="Clear filter"
                options={[
                    { value: 'a', label: 'Active', count: 3 },
                    { value: 'b', label: 'Merged' },
                ]}
                selected={['b']}
                onChange={onChange}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: /State/ }));
        fireEvent.click(screen.getByRole('option', { name: /Active/ }));
        expect(onChange).toHaveBeenLastCalledWith(['b', 'a']);
        fireEvent.click(screen.getByRole('option', { name: 'Clear filter' }));
        expect(onChange).toHaveBeenLastCalledWith([]);
    });

    // WAI-ARIA 1.2, listbox: its required owned elements are option and group.
    it('owns only options and groups in its open listbox', () => {
        render(
            <DataTableFacet
                title="State"
                clearLabel="Clear filter"
                options={[
                    { value: 'a', label: 'Active', count: 3 },
                    { value: 'b', label: 'Merged' },
                ]}
                selected={['b']}
                onChange={vi.fn<(selected: string[]) => void>()}
            />,
        );
        fireEvent.click(screen.getByRole('button', { name: /State/ }));
        const roles = [...screen.getByRole('listbox').querySelectorAll('[role]')].map((each) =>
            each.getAttribute('role'),
        );
        expect(roles).toContain('option');
        expect(roles.filter((role) => !['option', 'group', 'presentation', 'none'].includes(role ?? ''))).toEqual([]);
    });
});

describe('the small pieces', () => {
    it('says a view is logged', () => {
        render(<LoggedNote />);
        expect(screen.getByRole('note')).toHaveTextContent(/logged/);
    });

    it('summarises a person and links to them', () => {
        render(<PersonSummary name="Invented Person" birthDate="1 Jan 1980" sex="Female" id="0193" href="/p" />);
        expect(screen.getByRole('link', { name: 'Invented Person' })).toHaveAttribute('href', '/p');
        expect(screen.getByText(/1 Jan 1980/)).toBeVisible();
    });
});

describe('the status pages', () => {
    it('names a refusal with its code, request and the way back', () => {
        render(
            <ForbiddenPage
                title="You need the Administrator role"
                description="Your account has another role."
                back={{ label: 'Back', href: '/back' }}
                requestId="req-1"
                at="today"
            />,
        );
        expect(screen.getByRole('heading', { level: 1, name: 'You need the Administrator role' })).toBeVisible();
        expect(screen.getByText('Error 403 · request req-1 · today')).toBeVisible();
        expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/back');
        expect(screen.getByRole('note')).toBeVisible();
    });

    it('draws the facts of a refusal between its text and its links, with a second way out', () => {
        render(
            <ForbiddenPage
                title="You do not have access to this page"
                description="This page needs a role your account does not hold."
                facts={[
                    {
                        id: 'needed',
                        label: 'Role needed',
                        value: 'Records administrator',
                    },
                    { id: 'held', label: 'Your roles', value: 'CLINICIAN' },
                ]}
                back={{ label: 'Back', href: '/back' }}
                help={{ label: 'Get help', href: '/help' }}
            />,
        );
        const needed = screen.getByText('Records administrator');
        const back = screen.getByRole('link', { name: 'Back' });
        const after = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Role needed', 'Your roles']);
        expect(screen.getByText(/needs a role/).compareDocumentPosition(needed) & after).toBe(after);
        expect(needed.compareDocumentPosition(back) & after).toBe(after);
        expect(screen.getByRole('link', { name: 'Get help' })).toHaveAttribute('href', '/help');
    });

    it('draws no list and one link for a refusal without facts and help', () => {
        render(<ForbiddenPage title="No access" description="Ask." facts={[]} back={{ label: 'Back', href: '/b' }} />);
        expect(screen.queryByRole('term')).not.toBeInTheDocument();
        expect(screen.getAllByRole('link')).toHaveLength(1);
    });

    it('offers the next places on a 404', () => {
        render(<NotFoundPage title="Nothing here" description="Gone." links={[{ label: 'Search', href: '/s' }]} />);
        expect(screen.getByText('Error 404')).toBeVisible();
        expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/s');
    });

    it('retries when the service is unavailable', () => {
        const onRetry = vi.fn<() => void>();
        render(
            <UnavailablePage
                title="No database"
                description="It did not answer."
                onRetry={onRetry}
                statusHref="https://status.example/"
            />,
        );
        expect(screen.getByText('Error 503')).toBeVisible();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetry).toHaveBeenCalledOnce();
        expect(within(document.body).getByRole('link', { name: /Service status/ })).toHaveAttribute(
            'href',
            'https://status.example/',
        );
    });
});

describe('the small controls', () => {
    it('copies a text and says so', async () => {
        const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        render(<CopyButton text="req-1" label="Copy request id" />);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Copy request id' }));
        });
        expect(writeText).toHaveBeenCalledWith('req-1');
    });

    it('draws the icon alone, named by its label, and copies the text it never shows', async () => {
        const writeText = vi.fn<(text: string) => Promise<void>>(async () => undefined);
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        render(<CopyButton text="https://example.org/fhir/CodeSystem/x" label="Copy URL" iconOnly />);
        const button = screen.getByRole('button', { name: 'Copy URL' });
        expect(button).toHaveTextContent('');
        expect(screen.queryByText('https://example.org/fhir/CodeSystem/x')).toBeNull();
        await act(async () => {
            fireEvent.click(button);
        });
        expect(writeText).toHaveBeenCalledWith('https://example.org/fhir/CodeSystem/x');
    });

    it('shows the language chosen from the list the console passes', () => {
        const onChange = vi.fn<(code: string) => void>();
        render(
            <LanguageSelect
                languages={[
                    { code: 'en', name: 'English' },
                    { code: 'nl', name: 'Nederlands' },
                ]}
                value="en"
                onChange={onChange}
            />,
        );
        expect(screen.getByRole('combobox', { name: 'Language' })).toHaveTextContent('English');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('draws a loading list as skeleton rows', () => {
        render(<TableSkeleton label="Loading the queue" rows={3} />);
        expect(screen.getByLabelText('Loading the queue')).toHaveAttribute('aria-busy', 'true');
    });

    it('lists definitions with their asides', () => {
        render(<DefinitionList items={[{ id: 'a', label: 'Version', value: '9.9.9', aside: <span>new</span> }]} />);
        expect(screen.getByText('Version')).toBeVisible();
        expect(screen.getByText('9.9.9')).toBeVisible();
        expect(screen.getByText('new')).toBeVisible();
    });

    it('lets a one-token term wrap before each dot and underscore, inside its column', () => {
        const { container } = render(
            <DefinitionList items={[{ id: 'a', label: 'cdr.endpoint.oauth.client_id', value: 'console' }]} />,
        );
        const term = container.querySelector('dt');
        expect(term).toHaveTextContent('cdr.endpoint.oauth.client_id');
        expect(term?.innerHTML).toBe('cdr<wbr>.endpoint<wbr>.oauth<wbr>.client<wbr>_id');
        expect(term).toHaveClass('min-w-0', '[overflow-wrap:anywhere]');
    });

    it('draws a term with spaces as written', () => {
        const { container } = render(<KeyText text="Version 1.2 of the_api" />);
        expect(container.innerHTML).toBe('Version 1.2 of the_api');
    });

    it('breaks a path before a single slash and never inside a double one', () => {
        const { container } = render(<KeyText text="https://acme.example/fhir" />);
        expect(container.innerHTML).toBe('https://acme<wbr>.example<wbr>/fhir');
    });

    it('lets the section key of a settings card wrap before its dots', () => {
        const { container } = render(<SettingsSection title="Repository" section="[cdr.endpoint]" settings={[]} />);
        const key = container.querySelector('code');
        expect(key?.innerHTML).toBe('[cdr<wbr>.endpoint]');
        expect(key).toHaveClass('min-w-0', '[overflow-wrap:anywhere]');
    });
});
