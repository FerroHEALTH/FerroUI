// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { DownloadIcon, TriangleAlertIcon } from 'lucide-react';

import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { StatusBadge } from '@/components/status-badge';
import { Stepper, type Step } from '@/components/stepper';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const taken = [
    { item: 'SNOMED CT NL edition 2026-11-30', origin: 'Feed', size: '1.1 GB', state: 'Building' },
    { item: 'ValueSet EHDS allergy reactions 8.3.0', origin: 'FHIR API', size: '48 KB', state: 'Served' },
];

const steps: Step[] = [
    { id: 'read', title: 'Read the feed and FHIR API', state: 'done', detail: '38 s' },
    { id: 'download', title: 'Downloaded, digests checked', state: 'done', detail: '4 min' },
    { id: 'build', title: 'Build the SNOMED CT index', state: 'current', detail: '2 min so far' },
    {
        id: 'reload',
        title: 'Reload the server',
        state: 'todo',
        detail: 'The new index serves once it loads; the old one answers until then.',
    },
    { id: 'revalidate', title: 'Revalidate 9 local resources', state: 'todo' },
];

/** A sync run while it builds, after TERM-SyncRun: what it took and its steps in order. */
export function RunExample() {
    return (
        <>
            <PageHeader
                title="Run of 18 Dec 2026, 09:12"
                description={
                    <span className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone="info">Running</StatusBadge>
                        <span>Run now by Sam Example · 7 min so far</span>
                    </span>
                }
                secondary={
                    <Button variant="outline">
                        <DownloadIcon aria-hidden="true" />
                        Download the record
                    </Button>
                }
            />
            <Alert>
                <TriangleAlertIcon aria-hidden="true" className="text-warn!" />
                <AlertTitle className="font-normal">
                    The release being built changes 3 codes your own value sets name. You decide what to change.
                </AlertTitle>
            </Alert>
            <PageTabs
                label="Run"
                tabs={[
                    { title: 'Summary', href: '?page=run', isActive: true },
                    { title: 'Findings', href: '?page=list', count: 3 },
                    { title: 'Errors', href: '?page=empty', count: 0 },
                ]}
            />
            <div className="flex flex-wrap items-start gap-8">
                <section aria-labelledby="run-taken" className="flex min-w-0 flex-[3_1_32rem] flex-col gap-3">
                    <h2 id="run-taken" className="text-base font-semibold">
                        Taken
                    </h2>
                    <div className="overflow-x-auto rounded-lg border">
                        <Table>
                            <TableHeader className="bg-muted">
                                <TableRow>
                                    <TableHead>Item</TableHead>
                                    <TableHead>Origin</TableHead>
                                    <TableHead className="text-right">Size</TableHead>
                                    <TableHead>State</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {taken.map((row) => (
                                    <TableRow key={row.item}>
                                        <TableCell className="font-medium">{row.item}</TableCell>
                                        <TableCell className="text-muted-foreground">{row.origin}</TableCell>
                                        <TableCell className="text-right tabular-nums">{row.size}</TableCell>
                                        <TableCell>
                                            <StatusBadge tone={row.state === 'Served' ? 'ok' : 'info'}>
                                                {row.state}
                                            </StatusBadge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </section>
                <section aria-labelledby="run-steps" className="flex min-w-0 flex-[2_1_18rem] flex-col gap-3">
                    <h2 id="run-steps" className="text-base font-semibold">
                        Steps
                    </h2>
                    <Stepper label="Steps of the run" steps={steps} />
                </section>
            </div>
        </>
    );
}
