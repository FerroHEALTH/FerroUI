// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { GitCompareIcon } from 'lucide-react';
import { useState } from 'react';

import { DefinitionList } from '@/components/definition-list';
import { AppLink } from '@/components/link';
import { OverviewPage } from '@/components/overview-page';
import { PersonSummary } from '@/components/person-summary';
import { StatusBadge } from '@/components/status-badge';
import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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

// Invented pairs: every name and birth date is made up for the gallery.
const oldest = [
    {
        pair: '00010470',
        name: 'Tim Dummy',
        born: '3 Oct 2012',
        sex: 'Male',
        sources: 'Laboratory · GP network',
        score: 71,
        waited: '15 d',
    },
    {
        pair: '00010472',
        name: 'Eva Specimen',
        born: '11 Apr 1939',
        sex: 'Female',
        sources: 'GP network · Hospital EHR',
        score: 74,
        waited: '14 d',
    },
    {
        pair: '00010474',
        name: 'Max Mock',
        born: '22 Dec 1983',
        sex: 'Male',
        sources: 'Hospital EHR · Pharmacy',
        score: 76,
        waited: '13 d',
    },
    {
        pair: '00010479',
        name: 'Sam Proef',
        born: '5 May 1966',
        sex: 'Female',
        sources: 'GP network · Laboratory',
        score: 79,
        waited: '9 d',
    },
];

/** An overview after FerroPIX's and the canvas PIX-Dashboard, drawn by `OverviewPage`. */
export function OverviewExample() {
    const [period, setPeriod] = useState('30d');
    return (
        <OverviewPage
            description="Matching across 5 sources."
            primary={
                <AppLink href="?page=list" className={buttonVariants()}>
                    <GitCompareIcon aria-hidden="true" />
                    Review queue
                </AppLink>
            }
            stats={[
                { id: 'pairs', label: 'Open pairs', value: '37', line: '12 waiting over 7 days' },
                { id: 'auto', label: 'Auto-link rate', value: '88%', line: '161 of 184 in 24 h' },
                { id: 'fed', label: 'Records fed today', value: '2,412', line: 'From 5 sources, 23 refused' },
                { id: 'merges', label: 'Merges this week', value: '214', line: 'By 4 stewards, 3 undone' },
            ]}
            attention={{
                items: [
                    {
                        id: 'waiting',
                        title: '12 pairs have waited more than 7 days',
                        tone: 'warn',
                        state: 'Waiting',
                        href: '?page=list',
                    },
                    {
                        id: 'behind',
                        title: 'GPNET|ADT is 4 min behind',
                        meta: 'Its last message arrived late',
                        tone: 'warn',
                        state: 'Behind',
                        href: '?page=detail',
                    },
                    {
                        id: 'pharmacy',
                        title: 'Notifications to Pharmacy are failing',
                        meta: '18 retrying, 2 given up in 24 h',
                        tone: 'bad',
                        state: 'Failing',
                        href: '?page=detail',
                    },
                    {
                        id: 'subscription',
                        title: '1 subscription is in error',
                        tone: 'bad',
                        state: 'Failing',
                        href: '?page=detail',
                    },
                ],
            }}
            charts={[
                {
                    title: 'Queue depth',
                    description: 'Pairs still open for review at the end of each day.',
                    data: period === '7d' ? days.slice(-7) : days,
                    xKey: 'day',
                    series: [{ key: 'open', label: 'Open pairs' }],
                    summary: 'Today, 37',
                    periods: [
                        { value: '30d', label: '30 days' },
                        { value: '7d', label: '7 days' },
                    ],
                    period,
                    onPeriodChange: setPeriod,
                },
                {
                    kind: 'stacked-bars',
                    title: 'Records fed per hour, by channel',
                    data: hours,
                    xKey: 'hour',
                    series: [
                        { key: 'fhir', label: 'FHIR' },
                        { key: 'hl7', label: 'HL7 v2' },
                        { key: 'pmir', label: 'PMIR' },
                    ],
                    summary: '2,412 today',
                },
            ]}
            details={{
                status: {
                    title: 'Listeners',
                    link: { label: 'Settings', href: '?page=settings' },
                    children: (
                        <DefinitionList
                            items={[
                                {
                                    id: 'http',
                                    label: 'HTTP API',
                                    value: 'port 8080, 212 requests a minute',
                                    aside: <StatusBadge tone="ok">Serving</StatusBadge>,
                                },
                                {
                                    id: 'mllp',
                                    label: 'MLLP listener',
                                    value: 'port 2575, last message 10:59',
                                    aside: <StatusBadge tone="ok">Listening</StatusBadge>,
                                },
                                { id: 'senders', label: 'Senders seen today', value: '4 of 4 admitted' },
                                {
                                    id: 'backlog',
                                    label: 'Notification backlog',
                                    value: '18 waiting',
                                    aside: <span className="text-sm text-muted-foreground">to Pharmacy</span>,
                                },
                            ]}
                        />
                    ),
                },
                table: {
                    title: 'Oldest in the queue',
                    link: { label: 'View queue', href: '?page=list' },
                    children: (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Pair</TableHead>
                                    <TableHead>Person</TableHead>
                                    <TableHead>Sources</TableHead>
                                    <TableHead className="text-right">Score</TableHead>
                                    <TableHead className="text-right">Waiting</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {oldest.map((row) => (
                                    <TableRow key={row.pair}>
                                        <TableCell>
                                            <AppLink href="?page=detail" className="font-mono text-xs underline">
                                                {row.pair}
                                            </AppLink>
                                        </TableCell>
                                        <TableCell>
                                            <PersonSummary name={row.name} birthDate={row.born} sex={row.sex} />
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{row.sources}</TableCell>
                                        <TableCell className="text-right tabular-nums">{row.score}</TableCell>
                                        <TableCell className="text-right tabular-nums">{row.waited}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ),
                },
            }}
        />
    );
}
