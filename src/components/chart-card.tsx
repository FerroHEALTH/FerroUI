// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

/** One line of the chart: the data key it reads and its name in the legend and tooltip. */
export type ChartSeries = { key: string; label: string };

/** A period the reader can pick; the server sends the data for it. */
export type ChartPeriod = { value: string; label: string };

/** One point in time with a value per series. */
export type ChartPoint = Record<string, string | number>;

/**
 * The one chart of an overview, dashboard-01's interactive area chart with flat fills: up to five
 * series over time, the periods as a toggle group, and `summary` as its text alternative under it.
 */
export function ChartCard({
    title,
    description,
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
    data: readonly ChartPoint[];
    xKey: string;
    series: readonly ChartSeries[];
    summary: string;
    periods?: readonly ChartPeriod[];
    period?: string;
    onPeriodChange?: (period: string) => void;
    formatX?: (value: string) => string;
}>) {
    const config: ChartConfig = Object.fromEntries(
        series.slice(0, 5).map((line, index) => [line.key, { label: line.label, color: `var(--chart-${index + 1})` }]),
    );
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
                    <AreaChart data={[...data]} margin={{ left: 4, right: 4 }} accessibilityLayer={false}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey={xKey}
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                            minTickGap={32}
                            tickFormatter={formatX}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        {series.slice(0, 5).map((line) => (
                            <Area
                                key={line.key}
                                dataKey={line.key}
                                type="monotone"
                                fill={`var(--color-${line.key})`}
                                fillOpacity={0.15}
                                stroke={`var(--color-${line.key})`}
                                strokeWidth={2}
                                isAnimationActive={false}
                            />
                        ))}
                    </AreaChart>
                </ChartContainer>
            </CardContent>
            <CardFooter className="text-sm text-muted-foreground">{summary}</CardFooter>
        </Card>
    );
}
