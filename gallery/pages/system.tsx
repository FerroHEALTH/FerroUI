// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ClockIcon } from 'lucide-react';
import { useState } from 'react';

import { AuditTrail, type AuditEntry } from '@/components/audit-trail';
import { CopyButton } from '@/components/copy-button';
import { DataTableDateRange, type DayRange } from '@/components/data-table-date-range';
import type { DataTableCountedPage } from '@/components/data-table-pager';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { SettingsSection } from '@/components/settings-section';

/** The Settings page: read-only system settings with where each value comes from. */
export function SettingsExample() {
    return (
        <>
            <PageHeader
                title="Settings"
                description="Read from the configuration file and the environment at start."
                secondary={<CopyButton text="[server]" label="Copy as TOML" />}
            />
            <div className="grid gap-4 xl:grid-cols-2">
                <SettingsSection
                    title="General"
                    section="[server]"
                    settings={[
                        { id: 'profile', label: 'Profile', value: 'production', source: 'file' },
                        { id: 'address', label: 'Public address', value: 'https://pix.acme.example', source: 'file' },
                        { id: 'listen', label: 'Listens on', value: '0.0.0.0:8080', source: 'environment' },
                        { id: 'log', label: 'Log level', value: 'info', source: 'set' },
                    ]}
                />
                <SettingsSection
                    title="Audit"
                    section="[audit]"
                    settings={[
                        {
                            id: 'repo',
                            label: 'Audit repository',
                            value: 'syslog+tls://audit.acme.example:6514',
                            source: 'file',
                        },
                        { id: 'spool', label: 'Spool now', value: '0 records', source: 'live' },
                        { id: 'retention', label: 'Keep records', value: '90 days', source: 'runtime' },
                        { id: 'cap', label: 'Reveal cap', value: '30 seconds', source: 'default' },
                    ]}
                />
                <SettingsSection
                    title="Clinical data repository"
                    section="[cdr.endpoint.credentials]"
                    settings={[
                        {
                            id: 'client',
                            label: 'cdr.endpoint.credentials.oauth.client_id',
                            value: 'ferrohealth-console',
                            source: 'file',
                        },
                        {
                            id: 'token',
                            label: 'cdr.endpoint.credentials.oauth.token_url',
                            value: 'https://smart.acme.example/oauth2/token',
                            source: 'environment',
                        },
                        { id: 'connections', label: 'hl7v2.max_connections', value: '64', source: 'default' },
                    ]}
                />
            </div>
        </>
    );
}

const actions = ['Viewed person', 'Revealed identifier', 'Linked records', 'Undid merge', 'Signed in'];

function entries(page: DataTableCountedPage): AuditEntry[] {
    return Array.from({ length: Math.min(page.size, page.total - page.index * page.size) }, (_, offset) => {
        const n = page.index * page.size + offset + 1;
        return {
            id: `audit-${n}`,
            at: `18 Dec 14:${String(59 - (n % 60)).padStart(2, '0')}`,
            actor: n % 3 === 0 ? 'Ava Steward' : 'Sam Example',
            action: actions[n % actions.length] ?? 'Viewed person',
            subject: `0193f2${String(n % 90).padStart(2, '0')}…`,
            subjectHref: '?page=detail',
            reason: n % 2 === 0 ? 'Duplicate check' : '',
            requestId: `req-8f${(4000 + n).toString(16)}`,
            details: [{ id: 'client', label: 'Client', value: 'Console' }],
        };
    });
}

/** The audit trail, paged by the server, with one record picked. */
export function AuditTrailExample() {
    const [page, setPage] = useState<DataTableCountedPage>({ index: 0, size: 25, total: 1208 });
    const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([{ id: 'at', desc: true }]);
    const [query, setQuery] = useState('');
    const [days, setDays] = useState<DayRange | null>({ from: '2026-12-01', to: '2026-12-18' });
    return (
        <>
            <PageHeader title="Audit trail" description="Every steward action, newest first." />
            <AuditTrail
                entries={entries(page)}
                page={page}
                sorting={sorting}
                onPageChange={(next) => setPage({ ...page, ...next })}
                onSortingChange={setSorting}
                subjectLabel="Person"
                search={{ kind: 'live', value: query, onChange: setQuery, placeholder: 'Filter by person id' }}
                filters={<DataTableDateRange title="Date" value={days} onChange={setDays} clearLabel="Clear dates" />}
                empty={<EmptyState icon={<ClockIcon aria-hidden="true" />} title="Nothing recorded yet" />}
            />
        </>
    );
}
