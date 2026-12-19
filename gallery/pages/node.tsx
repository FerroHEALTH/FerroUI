// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { RotateCwIcon, TriangleAlertIcon } from 'lucide-react';

import { ChartCard } from '@/components/chart-card';
import { DefinitionList } from '@/components/definition-list';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// One probe every 3 minutes from 08:14; from 09:41 on the node gives no answer.
const probes = Array.from({ length: 40 }, (_, index) => {
    const minutes = 8 * 60 + 14 + index * 3;
    const hour = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    return { hour, ms: index >= 29 ? 0 : 380 + ((index * 53) % 300) };
});
const unanswered = probes.slice(29).map((probe) => probe.hour);

/** A node's page after FED-Node: an outage in an alert, and the probes with the intervals that got no answer. */
export function NodeExample() {
    return (
        <>
            <PageHeader
                title="eastgate-ehr-1"
                description="Node of Eastgate Hospital · FerroEHR 0.9.2 · from the directory"
                secondary={
                    <AppLink href="?page=detail" className={buttonVariants({ variant: 'outline' })}>
                        Credentials
                    </AppLink>
                }
                primary={
                    <Button>
                        <RotateCwIcon aria-hidden="true" />
                        Probe now
                    </Button>
                }
            />
            <Alert>
                <TriangleAlertIcon aria-hidden="true" className="text-destructive!" />
                <AlertTitle>No answer since 09:41</AlertTitle>
                <AlertDescription>
                    The last 11 probes ran out of the 2,000 ms per-node budget. Queries leave this node out and say so
                    in each answer.
                </AlertDescription>
                <div className="col-start-2 mt-2 text-foreground">
                    <AppLink href="?page=list" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                        Affected queries
                    </AppLink>
                </div>
            </Alert>
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <ChartCard
                    kind="stacked-bars"
                    title="Probes, last 2 hours"
                    data={probes}
                    xKey="hour"
                    series={[{ key: 'ms', label: 'Answer time (ms)' }]}
                    failed={{ label: 'No answer', at: unanswered }}
                    max={2000}
                    reference={{ value: 1000, label: '1,000 ms' }}
                    summary="Answers took 380 to 664 ms of the 2,000 ms budget until 09:41; the 11 probes since got no answer."
                />
                <Card>
                    <CardContent>
                        <DefinitionList
                            items={[
                                { id: 'system', label: 'System id', value: 'ehr1.eastgate.example' },
                                { id: 'answers', label: 'Answers today', value: '312, down 41%' },
                                { id: 'p95', label: 'p95 before outage', value: '780 ms' },
                                { id: 'owner', label: 'Owner', value: 'Directory, read-only' },
                            ]}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
