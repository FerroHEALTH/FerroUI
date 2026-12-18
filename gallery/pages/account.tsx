// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { GitCompareIcon, SearchIcon, Undo2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { SwitchField } from '@/components/form-fields';
import { HelpPage } from '@/components/help-page';
import { PreferencesPage } from '@/components/preferences-page';
import { StatusBadge } from '@/components/status-badge';
import { useLocale } from '@/i18n';

import { languages, shortcuts } from '../fixtures';

const firstShortcuts = shortcuts[0]?.shortcuts.slice(0, 4) ?? [];

/** The Preferences page with a section of the product's own choices. */
export function PreferencesExample() {
    const locale = useLocale();
    const [scores, setScores] = useState(true);
    return (
        <PreferencesPage
            kept="account"
            initial={{
                theme: 'light',
                density: 'comfortable',
                language: locale,
                dateFormat: 'medium',
                timeZone: 'Europe/Amsterdam',
                singleKeyShortcuts: true,
            }}
            onSubmit={() => toast.success('Preferences saved')}
            cancelHref="?page=overview"
            languages={languages}
            timeZones={[
                { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam' },
                { value: 'Europe/Berlin', label: 'Europe/Berlin' },
                { value: 'UTC', label: 'UTC' },
            ]}
            shortcuts={firstShortcuts}
            sections={[
                {
                    id: 'matching',
                    legend: 'Matching',
                    content: (
                        <SwitchField
                            label="Show match scores in the review queue"
                            name="showScores"
                            checked={scores}
                            onChange={setScores}
                        />
                    ),
                },
            ]}
        />
    );
}

/** The Help page with About. */
export function HelpExample() {
    return (
        <HelpPage
            docsSearch={{ action: 'https://ferrohealth.eu/book/', param: 'search' }}
            tasks={[
                {
                    id: 't1',
                    title: 'Review your first pair',
                    description: 'Compare two records, then link or defer.',
                    href: '?page=list',
                    icon: <GitCompareIcon aria-hidden="true" />,
                },
                {
                    id: 't2',
                    title: 'Find a person',
                    description: 'Search by identifier or by name and birth date.',
                    href: '?page=form',
                    icon: <SearchIcon aria-hidden="true" />,
                },
                {
                    id: 't3',
                    title: 'Undo a merge',
                    description: 'Only the latest merge of a person can be undone.',
                    href: '?page=detail',
                    icon: <Undo2Icon aria-hidden="true" />,
                },
            ]}
            guides={[
                { id: 'g1', title: 'Steward guide', href: 'https://ferrohealth.eu/book/steward/' },
                { id: 'g2', title: 'Matching, thresholds and weights', href: 'https://ferrohealth.eu/book/matching/' },
                { id: 'g3', title: 'Operator API reference', href: 'https://ferrohealth.eu/book/api/' },
            ]}
            shortcuts={firstShortcuts}
            release={{
                version: '0.9.2',
                notes: [
                    'The review queue opens a pair in a side panel.',
                    'Person history filters by kind, actor and time.',
                ],
                allHref: 'https://ferrohealth.eu/book/changelog/',
            }}
            diagnostic={{
                text: 'server 0.9.2 (a41c7e2, 2026-12-11)\nconsole 0.9.2 · Europe/Amsterdam',
                supportHref: 'https://ferrohealth.eu/support/',
                requestIds: [
                    '4be19c0a7d2e41f8b6a3c9d05e7f1a28',
                    '4be19c0a7d2e41f8b6a3c9d05e7f1a11',
                    '9c2d7e1f3a4b45c6d7e8f90a1b2c3d4e',
                    '0f1e2d3c4b5a49687766554433221100',
                    'aa11bb22cc3344dd55ee66ff77889900',
                ],
            }}
            about={{
                text: 'server 0.9.2 (a41c7e2)',
                sections: [
                    {
                        id: 'server',
                        title: 'Server',
                        facts: [
                            { id: 'v', label: 'Version', value: '0.9.2' },
                            { id: 'c', label: 'Commit', value: <code>a41c7e2</code> },
                            { id: 'l', label: 'Licence', value: 'Business Source License 1.1' },
                        ],
                    },
                    {
                        id: 'components',
                        title: 'Components',
                        facts: [
                            { id: 'ui', label: 'Shell and UI', value: '@ferrohealth/ui 0.8.0' },
                            { id: 'db', label: 'Database', value: 'PostgreSQL 18.1' },
                        ],
                    },
                    {
                        id: 'specs',
                        title: 'Specifications',
                        facts: [
                            { id: 'fhir', label: 'FHIR', value: 'R4 (4.0.1)' },
                            { id: 'pixm', label: 'IHE PIXm', value: '3.1.0' },
                        ],
                    },
                ],
                dependencies: [
                    { id: 'db', name: 'Database', tone: 'ok', state: 'Reachable', detail: '3 ms' },
                    { id: 'audit', name: 'Audit repository', tone: 'ok', state: 'Reachable' },
                    {
                        id: 'notify',
                        name: 'Notifications',
                        tone: 'warn',
                        state: '18 waiting',
                        detail: <StatusBadge tone="info">Pharmacy</StatusBadge>,
                    },
                ],
            }}
        />
    );
}
