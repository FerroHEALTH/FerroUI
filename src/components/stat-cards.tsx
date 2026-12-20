// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { TrendingDownIcon, TrendingUpIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

/** One figure of an overview: its label, its value, an optional trend and one muted line. */
export type Stat = {
    id: string;
    label: string;
    value: string;
    trend?: { direction: 'up' | 'down'; label: string };
    line?: string;
};

/** At most four figures in a row, dashboard-01's SectionCards. More than four is a table. */
export function StatCards({ stats }: Readonly<{ stats: readonly Stat[] }>) {
    const shown = stats.slice(0, 4);
    // On a phone the figures are one compact list, each label and its line beside its value.
    return (
        <>
            <Card className="py-1 sm:hidden">
                <dl className="grid grid-cols-[1fr_auto] px-4">
                    {shown.map((stat) => (
                        <div
                            key={stat.id}
                            className="col-span-2 grid grid-cols-subgrid border-b py-2.5 last:border-b-0"
                        >
                            <dt className="flex min-w-0 flex-col text-muted-foreground [overflow-wrap:anywhere]">
                                {stat.label}
                                {stat.line ? <span className="text-xs">{stat.line}</span> : null}
                            </dt>
                            <dd className="self-center font-semibold tabular-nums">{stat.value}</dd>
                        </div>
                    ))}
                </dl>
            </Card>
            <div className="hidden gap-4 sm:grid sm:grid-cols-2 xl:grid-cols-4">
                {shown.map((stat) => (
                    <Card key={stat.id} className="gap-2">
                        <CardHeader>
                            <CardDescription>{stat.label}</CardDescription>
                            <CardTitle className="text-3xl font-semibold tabular-nums">{stat.value}</CardTitle>
                            {stat.trend ? (
                                <CardAction>
                                    <Badge variant="outline">
                                        {stat.trend.direction === 'up' ? (
                                            <TrendingUpIcon aria-hidden="true" />
                                        ) : (
                                            <TrendingDownIcon aria-hidden="true" />
                                        )}
                                        {stat.trend.label}
                                    </Badge>
                                </CardAction>
                            ) : null}
                        </CardHeader>
                        {stat.line ? (
                            <CardFooter className="text-sm text-muted-foreground">{stat.line}</CardFooter>
                        ) : null}
                    </Card>
                ))}
            </div>
        </>
    );
}
