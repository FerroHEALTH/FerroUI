// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState } from 'react';

import { ChartCard } from '@/components/chart-card';
import { DefinitionList } from '@/components/definition-list';
import { AppLink } from '@/components/link';
import { NeedsAttention } from '@/components/needs-attention';
import { PageHeader } from '@/components/page-header';
import { StatCards } from '@/components/stat-cards';
import { StatusBadge } from '@/components/status-badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

const days = Array.from({ length: 30 }, (_, index) => ({
    day: `${index + 1} Dec`,
    fhir: 40 + ((index * 7) % 23),
    hl7: 20 + ((index * 5) % 17),
}));

/** An overview: the header, four figures, what needs attention, the one chart and a health card. */
export function OverviewExample() {
    const [period, setPeriod] = useState('30d');
    return (
        <>
            <PageHeader
                title="Overview"
                description="Matching across 5 sources."
                primary={
                    <AppLink href="?page=list" className={buttonVariants()}>
                        Review queue
                    </AppLink>
                }
                more={[{ id: 'audit', label: 'Open audit trail', href: '?page=audit-trail' }]}
            />
            <StatCards
                stats={[
                    {
                        id: 'queue',
                        label: 'Waiting for review',
                        value: '37',
                        trend: { direction: 'down', label: '-12%' },
                        line: '12 waited more than 7 days',
                    },
                    {
                        id: 'persons',
                        label: 'Persons',
                        value: '482,113',
                        trend: { direction: 'up', label: '+0.4%' },
                        line: 'From 5 sources',
                    },
                    { id: 'merges', label: 'Merges this week', value: '64', line: '2 undone' },
                    { id: 'sources', label: 'Sources', value: '5', line: '1 failing' },
                ]}
            />
            <NeedsAttention
                viewAllHref="?page=list"
                items={[
                    {
                        id: 'a1',
                        title: '12 pairs have waited more than 7 days',
                        meta: 'Review queue',
                        tone: 'warn',
                        state: 'Waiting',
                        href: '?page=list',
                    },
                    {
                        id: 'a2',
                        title: 'Notifications to Pharmacy are failing',
                        meta: 'Source · since 09:12',
                        tone: 'bad',
                        state: 'Failing',
                        href: '?page=detail',
                    },
                    {
                        id: 'a3',
                        title: 'GP network is 4 minutes behind',
                        meta: 'Source',
                        tone: 'info',
                        state: 'Slow',
                        href: '?page=detail',
                    },
                ]}
            />
            <div className="grid gap-4 xl:grid-cols-2">
                <ChartCard
                    title="Records fed per day"
                    data={days}
                    xKey="day"
                    series={[
                        { key: 'fhir', label: 'FHIR' },
                        { key: 'hl7', label: 'HL7 v2' },
                    ]}
                    summary="1 to 30 Dec: 40 to 62 FHIR records and 20 to 36 HL7 v2 messages a day."
                    periods={[
                        { value: '7d', label: '7 days' },
                        { value: '30d', label: '30 days' },
                    ]}
                    period={period}
                    onPeriodChange={setPeriod}
                />
                <Card>
                    <CardHeader>
                        <h2 className="text-base font-medium">Listeners</h2>
                    </CardHeader>
                    <CardContent>
                        <DefinitionList
                            items={[
                                { id: 'http', label: 'HTTP API', value: <StatusBadge tone="ok">Serving</StatusBadge> },
                                {
                                    id: 'mllp',
                                    label: 'MLLP listener',
                                    value: <StatusBadge tone="ok">Listening</StatusBadge>,
                                },
                                { id: 'senders', label: 'Senders seen today', value: '4 of 4 admitted' },
                                {
                                    id: 'backlog',
                                    label: 'Notification backlog',
                                    value: <StatusBadge tone="warn">18 waiting</StatusBadge>,
                                },
                            ]}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
