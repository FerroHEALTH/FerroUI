// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from 'recharts';

import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

/** One series of the chart: the data key it reads and its name in the legend and tooltip. */
export type ChartSeries = { key: string; label: string };

/** A period the reader can pick; the server sends the data for it. */
export type ChartPeriod = { value: string; label: string };

/** One point in time with a value per series. */
export type ChartPoint = Record<string, string | number>;

/** How the chart draws: a line over time, or one bar per interval split by category. */
export type ChartKind = 'area' | 'stacked-bars';

// The segments of a stacked bar are one hue at falling strength, mixed into the card so they stay opaque.
const STACK_STRENGTH: Readonly<Record<number, readonly number[]>> = {
    1: [100],
    2: [100, 50],
    3: [100, 50, 22],
    4: [100, 62, 36, 18],
    5: [100, 70, 45, 26, 12],
};

function seriesColours(kind: ChartKind, count: number): string[] {
    if (kind === 'area') return Array.from({ length: count }, (_, index) => `var(--chart-${index + 1})`);
    return (STACK_STRENGTH[count] ?? []).map((strength) =>
        strength === 100 ? 'var(--chart-1)' : `color-mix(in oklab, var(--chart-1) ${strength}%, var(--card))`,
    );
}

/**
 * The one chart of an overview, after dashboard-01's interactive chart with flat fills: up to five
 * series, as areas over time or as stacked bars per interval, the periods as a toggle group, a
 * legend when there is more than one series, and `summary` as its text alternative under it.
 */
export function ChartCard({
    title,
    description,
    kind = 'area',
    data,
    xKey,
    series,
    summary,
    periods,
    period,
    onPeriodChange,
    formatX,
}: Readonly<{
    title: string;
    description?: string;
    kind?: ChartKind;
    data: readonly ChartPoint[];
    xKey: string;
    series: readonly ChartSeries[];
    summary: string;
    periods?: readonly ChartPeriod[];
    period?: string;
    onPeriodChange?: (period: string) => void;
    formatX?: (value: string) => string;
}>) {
    const shown = series.slice(0, 5);
    const colours = seriesColours(kind, shown.length);
    const config: ChartConfig = Object.fromEntries(
        shown.map((one, index) => [one.key, { label: one.label, color: colours[index] }]),
    );
    const axis = (
        <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={formatX}
        />
    );
    const legend = shown.length > 1 ? <ChartLegend content={<ChartLegendContent />} /> : null;
    return (
        <Card>
            <CardHeader>
                <h2 className="text-base font-medium">{title}</h2>
                {description ? <CardDescription>{description}</CardDescription> : null}
                {periods && period && onPeriodChange ? (
                    <CardAction>
                        <ToggleGroup
                            aria-label={title}
                            variant="outline"
                            size="sm"
                            spacing={0}
                            value={[period]}
                            onValueChange={(value: string[]) => value[0] && onPeriodChange(value[0])}
                        >
                            {periods.map((choice) => (
                                <ToggleGroupItem key={choice.value} value={choice.value}>
                                    {choice.label}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    </CardAction>
                ) : null}
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
                <ChartContainer config={config} className="aspect-auto h-60 w-full" aria-hidden="true">
                    {kind === 'stacked-bars' ? (
                        <BarChart
                            data={[...data]}
                            margin={{ left: 4, right: 4 }}
                            barCategoryGap="15%"
                            accessibilityLayer={false}
                        >
                            <CartesianGrid vertical={false} />
                            {axis}
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                            {legend}
                            {shown.map((one) => (
                                <Bar
                                    key={one.key}
                                    dataKey={one.key}
                                    stackId="total"
                                    fill={`var(--color-${one.key})`}
                                    isAnimationActive={false}
                                />
                            ))}
                        </BarChart>
                    ) : (
                        <AreaChart data={[...data]} margin={{ left: 4, right: 4 }} accessibilityLayer={false}>
                            <CartesianGrid vertical={false} />
                            {axis}
                            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                            {legend}
                            {shown.map((one) => (
                                <Area
                                    key={one.key}
                                    dataKey={one.key}
                                    type="monotone"
                                    fill={`var(--color-${one.key})`}
                                    fillOpacity={0.15}
                                    stroke={`var(--color-${one.key})`}
                                    strokeWidth={2}
                                    isAnimationActive={false}
                                />
                            ))}
                        </AreaChart>
                    )}
                </ChartContainer>
            </CardContent>
            <CardFooter className="text-sm text-muted-foreground">{summary}</CardFooter>
        </Card>
    );
}
