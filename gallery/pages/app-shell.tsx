// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ActivityIcon, LayersIcon, ListChecksIcon, Settings2Icon } from 'lucide-react';

import { AppShell } from '@/components/app-shell';
import type { NavArea } from '@/components/nav-main';

import { DataTablePage } from './data-table';

const areas: NavArea[] = [
    {
        title: 'Definitions',
        url: '#definitions',
        icon: <LayersIcon aria-hidden="true" />,
        isActive: true,
        items: [
            { title: 'Work plans', url: '#work-plans', isActive: true },
            { title: 'Decision modules', url: '#modules' },
        ],
    },
    { title: 'Executions', url: '#executions', icon: <ActivityIcon aria-hidden="true" /> },
    { title: 'Tasks', url: '#tasks', icon: <ListChecksIcon aria-hidden="true" /> },
    { title: 'Settings', url: '#settings', icon: <Settings2Icon aria-hidden="true" /> },
];

/** The console frame of sidebar-07 around a list page. */
export function AppShellPage() {
    return (
        <AppShell
            product={{
                name: 'FerroUI',
                tagline: 'Gallery',
                logo: <LayersIcon aria-hidden="true" className="size-4" />,
                homeUrl: '#',
            }}
            areasLabel="Console"
            areas={areas}
            user={{ name: 'Sam Example', role: 'Operator' }}
            crumbs={[{ title: 'Definitions', url: '#definitions' }, { title: 'Work plans' }]}
            preferencesUrl="#preferences"
            onSignOut={() => undefined}
            onNavigate={() => undefined}
        >
            <h1 className="text-2xl font-semibold">Work plans</h1>
            <DataTablePage />
        </AppShell>
    );
}
