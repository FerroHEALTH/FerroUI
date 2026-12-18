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

const openPairs = [
    54, 50, 48, 53, 57, 61, 59, 55, 52, 49, 46, 50, 47, 44, 42, 45, 43, 40, 39, 37, 41, 44, 40, 38, 42, 39, 36, 40, 38,
    37,
];
const days = openPairs.map((open, index) => ({ day: `${index + 1} Dec`, open }));

const perHour = [
    30, 22, 18, 15, 14, 20, 48, 96, 140, 162, 170, 158, 149, 160, 166, 151, 138, 120, 92, 70, 58, 49, 41, 35,
];
const hours = perHour.map((total, index) => {
    const fhir = Math.round(total * 0.61);
    const pmir = Math.max(1, Math.round(total * 0.06));
    return { hour: `${String(index).padStart(2, '0')}:00`, fhir, hl7: total - fhir - pmir, pmir };
});

/** An overview: the header, four figures, what needs attention, two charts and a health card. */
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
                    title="Queue depth"
                    data={period === '7d' ? days.slice(-7) : days}
                    xKey="day"
                    series={[{ key: 'open', label: 'Open pairs' }]}
                    summary="Open pairs a day fell from a high of 61 to 37 today."
                    periods={[
                        { value: '7d', label: '7 days' },
                        { value: '30d', label: '30 days' },
                    ]}
                    period={period}
                    onPeriodChange={setPeriod}
                />
                <ChartCard
                    kind="stacked-bars"
                    title="Records fed per hour, by channel"
                    data={hours}
                    xKey="hour"
                    series={[
                        { key: 'fhir', label: 'FHIR' },
                        { key: 'hl7', label: 'HL7 v2' },
                        { key: 'pmir', label: 'PMIR' },
                    ]}
                    summary="Today: 2,122 records, most between 08:00 and 17:00; FHIR 61%, HL7 v2 33%, PMIR 6%."
                />
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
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
