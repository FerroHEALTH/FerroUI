// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { ChartCard, type ChartCardProps } from '@/components/chart-card';
import { AppLink } from '@/components/link';
import { NeedsAttention, type AttentionItem } from '@/components/needs-attention';
import { PageHeader } from '@/components/page-header';
import { StatCards, type Stat } from '@/components/stat-cards';
import { Card, CardAction, CardContent, CardHeader } from '@/components/ui/card';
import { useMessages } from '@/i18n';

/** A figure of the overview: a stat whose context line is required, so no number stands bare. */
export type OverviewStat = Stat & { line: string };

/** The overview's figures: exactly four, one row. */
export type OverviewStats = readonly [OverviewStat, OverviewStat, OverviewStat, OverviewStat];

/** What needs a person, the page that lists all of it, and the quiet line shown when nothing does. */
export type OverviewAttention = { items: readonly AttentionItem[]; viewAllHref?: string; empty?: string };

/** The overview's charts: one at full width, or two side by side. */
export type OverviewCharts = readonly [ChartCardProps] | readonly [ChartCardProps, ChartCardProps];

/** A detail card of the overview: its title, a link to the page that holds all of it, and its body. */
export type OverviewCard = { title: string; link?: { label: string; href: string }; children: ReactNode };

/**
 * The overview's detail cards, at most one of each: the state of the parts that serve (listeners,
 * lanes, services) and a table of the items that matter most (the oldest, the most recent).
 */
export type OverviewDetails = { status?: OverviewCard; table?: OverviewCard };

function DetailCard({ card }: Readonly<{ card: OverviewCard }>) {
    return (
        <Card className="min-w-0">
            <CardHeader>
                <h2 className="text-base font-semibold">{card.title}</h2>
                {card.link ? (
                    <CardAction>
                        <AppLink href={card.link.href} className="text-sm text-muted-foreground hover:text-foreground">
                            {card.link.label}
                        </AppLink>
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent>{card.children}</CardContent>
        </Card>
    );
}

/**
 * The first page of every console, after FerroPIX's overview: the title "Overview" with one line
 * and one primary action, four figures, what needs attention, one or two charts, and at most a
 * status card and a table card. Everything else lives on its own page, linked from these. On a
 * phone every part stacks in the same order.
 */
export function OverviewPage({
    description,
    primary,
    stats,
    attention,
    charts,
    details,
}: Readonly<{
    description: string;
    primary: ReactNode;
    stats: OverviewStats;
    attention: OverviewAttention;
    charts: OverviewCharts;
    details?: OverviewDetails;
}>) {
    const t = useMessages();
    const { status, table } = details ?? {};
    return (
        <>
            <PageHeader title={t.overview.title} description={description} primary={primary} />
            <StatCards stats={stats} />
            <NeedsAttention
                items={attention.items}
                viewAllHref={attention.viewAllHref}
                empty={attention.empty ?? t.attention.none}
            />
            <div className={charts.length === 2 ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
                {charts.map((chart) => (
                    <ChartCard key={chart.title} {...chart} />
                ))}
            </div>
            {status || table ? (
                <div className={status && table ? 'grid gap-4 lg:grid-cols-[2fr_3fr]' : 'grid gap-4'}>
                    {status ? <DetailCard card={status} /> : null}
                    {table ? <DetailCard card={table} /> : null}
                </div>
            ) : null}
        </>
    );
}
