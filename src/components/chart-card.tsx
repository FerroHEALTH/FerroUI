// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import type { ComponentProps, ReactNode } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    DefaultZIndexes,
    Line,
    LineChart,
    ReferenceArea,
    ReferenceLine,
    usePlotArea,
    useXAxisScale,
    useYAxisScale,
    XAxis,
    YAxis,
} from 'recharts';

import {
    BOUND_ICONS,
    LoneMark,
    MeasuredLine,
    PointMark,
    type BoundOf,
    type PointBound,
} from '@/components/chart-marks';
import { valueScale } from '@/components/chart-scale';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
    type ChartConfig,
} from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useFormat, useLocale, useMessages } from '@/i18n';
import { decimalsOf, MOST_DECIMALS } from '@/i18n/decimals';

/** One series of the chart: the data key it reads and its name in the legend and tooltip. */
export type ChartSeries = { key: string; label: string };

/** A period the reader can pick; the server sends the data for it. */
export type ChartPeriod = { value: string; label: string };

/** One point in time with a value per series. */
export type ChartPoint = Record<string, string | number>;

/**
 * Writes the text of one point's value: `value` is the number the chart draws, `series` its key and
 * `point` the data it came from. `undefined` leaves the exact number in the page's language.
 */
export type ChartPointText = (drawn: { value: number; series: string; point: ChartPoint }) => string | undefined;

/**
 * How the chart draws: `area` for a count or a rate over time and `stacked-bars` for one bar per
 * interval split by category, both from zero, or `line` for measured values, such as results.
 */
export type ChartKind = 'area' | 'stacked-bars' | 'line';

/**
 * Says how one point's value of a `line` chart differs from a measured one: the real value lies `under`
 * it or at it ("< 5.0 mg/L"), `over` it or at it, or is only `about` it. `undefined` is a measured value.
 */
export type ChartPointBound = (drawn: { value: number; series: string; point: ChartPoint }) => PointBound | undefined;

/** The intervals of a stacked-bars chart that failed, by their `xKey` value, and the word for them. */
export type ChartFailed = { label: string; at: readonly string[] };

/** A value the chart marks with a dashed line across the plot, such as a budget, and its label. */
export type ChartReference = { value: number; label: string };

/** A range the chart shades as a band across the plot, such as a laboratory normal range, and its label. */
export type ChartReferenceRange = { from: number; to: number; label: string };

/**
 * A time axis: every `xKey` value is an ISO 8601 instant, `tick` writes the label of a tick (a day,
 * or the chart's interval) and `point` writes a point's moment in the tooltip.
 */
export type ChartTimeAxis = {
    tick: (at: string) => string;
    point: (at: string) => string;
};

// Writes every number with the same decimals, so the figures of one axis read as one scale.
function evenWriter(locale: string, decimals: number): (value: number) => string {
    const writer = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return (value) => writer.format(value);
}

type ChartRow = Record<string, string | number | null>;

const FAILED = 'failed-interval';
const TIME = 'time-axis';
const RANGE = 'reference-range';
// The height of a line of the axis's text.
const LINE = 14;
// The band is a tint of the muted ink, so the series and a value outside the range read over it.
const BAND = 'color-mix(in oklab, var(--muted-foreground) 16%, transparent)';

// A label takes about 7 px a character in the axis's 12 px type, and two labels keep 16 px apart.
const GLYPH = 7;
const GAP = 16;
// A figure of the value axis takes up to 7.7 px in that type. The axis is given its width, since a
// first digit cut off makes another number, and recharts' own measurement comes too late on a phone.
const FIGURE = 8;
// The width of the mark of a measured value (chart-marks.tsx), and the most points one tooltip names.
const MARK = 6;
const MOST_NAMED = 6;
// recharts draws the legend after the tooltip, and a tooltip of several results reaches down to it.
const OVER_LEGEND = { zIndex: 1 };
// shadcn's ChartContainer colours `.recharts-cartesian-axis-tick text`, which recharts 3.11 no longer draws labels in.
const AXIS_INK = { fill: 'var(--muted-foreground)' };

// A tick candidate: its axis value, its label and its place across the plot, from 0 to 1.
type Tick = { value: string | number; label: string; place: number };

// The time of each point, which a time axis needs of every one.
function moments(data: readonly ChartPoint[], xKey: string): number[] {
    return data.map((point, index) => {
        const at = Date.parse(String(point[xKey]));
        if (Number.isNaN(at)) throw new RangeError(`ChartCard: point ${index} has no ISO 8601 instant in ${xKey}`);
        return at;
    });
}

// A line joins each point to the next in time, in whatever order the page has them.
function inTimeOrder(data: readonly ChartPoint[], xKey: string): ChartPoint[] {
    const times = moments(data, xKey);
    return data
        .map((point, index) => ({ point, at: times[index] ?? 0 }))
        .toSorted((left, right) => left.at - right.at)
        .map(({ point }) => point);
}

// The candidates of a time axis: each point whose label differs from the point before it.
function tickCandidates(data: readonly ChartPoint[], xKey: string, timeAxis: ChartTimeAxis, kind: ChartKind): Tick[] {
    const times = moments(data, xKey);
    const low = Math.min(...times);
    const span = Math.max(...times) - low;
    const candidates: Tick[] = [];
    let previous: string | undefined;
    data.forEach((point, index) => {
        const at = String(point[xKey]);
        const label = timeAxis.tick(at);
        if (label === previous) return;
        previous = label;
        const time = times[index] ?? low;
        candidates.push(
            kind === 'stacked-bars'
                ? { value: at, label, place: (index + 0.5) / data.length }
                : { value: time, label, place: span > 0 ? (time - low) / span : 0 },
        );
    });
    return candidates;
}

// The first and the last candidate always, and between them each one whose label clears both neighbours.
function fitTicks(candidates: readonly Tick[], width: number): Tick[] {
    const first = candidates[0];
    const last = candidates.at(-1);
    if (!first || !last || first === last) return first ? [first] : [];
    const clears = (left: Tick, right: Tick) =>
        (right.place - left.place) * width >= ((left.label.length + right.label.length) * GLYPH) / 2 + GAP;
    const kept = [first];
    for (const tick of candidates.slice(1, -1)) {
        if (clears(kept.at(-1) ?? first, tick) && clears(tick, last)) kept.push(tick);
    }
    kept.push(last);
    return kept;
}

// The x axis of a time axis, thinned to the width of the plot it is drawn in. The axis is inset by
// half its widest end label, so the first and the last label stay inside the card.
function TimeXAxis({
    xKey,
    candidates,
    kind,
}: Readonly<{ xKey: string; candidates: readonly Tick[]; kind: ChartKind }>) {
    const longest = Math.max(candidates[0]?.label.length ?? 0, candidates.at(-1)?.label.length ?? 0);
    const inset = Math.max(0, Math.ceil((longest * GLYPH) / 2) - 4);
    const width = Math.max(0, (usePlotArea()?.width ?? 0) - 2 * inset);
    const ticks = fitTicks(candidates, width);
    const labels = new Map(ticks.map((tick) => [tick.value, tick.label]));
    const shared = {
        tickLine: false,
        axisLine: false,
        tickMargin: 8,
        tick: AXIS_INK,
        interval: 0,
        padding: { left: inset, right: inset },
        ticks: ticks.map((tick) => tick.value),
        tickFormatter: (value: string | number) => labels.get(value) ?? '',
    } as const;
    if (kind === 'stacked-bars') return <XAxis dataKey={xKey} {...shared} />;
    return <XAxis dataKey={TIME} type="number" scale="time" domain={['dataMin', 'dataMax']} {...shared} />;
}

// The limits of a range as numbers beside the plot, each at the height of its edge of the band. A
// limit the axis already writes needs none. Two limits closer than a line of text keep a line apart.
function RangeLimits({ limits, write }: Readonly<{ limits: readonly number[]; write: (value: number) => string }>) {
    const plot = usePlotArea();
    const place = useYAxisScale();
    if (!plot || !place) return null;
    const heights = limits.map((limit) => place(limit) ?? 0);
    const apart = Math.max(...heights) - Math.min(...heights);
    const spread = limits.length > 1 ? Math.max(0, LINE - apart) / 2 : 0;
    return limits.map((limit, index) => (
        <text
            key={limit}
            data-slot="range-limit"
            x={plot.x + plot.width + 6}
            y={(heights[index] ?? 0) + (index === 0 ? -spread : spread)}
            dy="0.355em"
            fontSize={12}
            fill="var(--muted-foreground)"
        >
            {write(limit)}
        </text>
    ));
}

type LegendContentProps = ComponentProps<typeof ChartLegendContent>;

// The legend of the series, with the entries recharts does not draw a legend item for after them.
function RangeLegend({
    payload,
    verticalAlign,
    extra,
}: Readonly<
    Pick<LegendContentProps, 'payload' | 'verticalAlign'> & { extra: NonNullable<LegendContentProps['payload']> }
>) {
    return <ChartLegendContent verticalAlign={verticalAlign} payload={[...(payload ?? []), ...extra]} />;
}

// A failed interval reaches the top of the plot: `max`, or a quarter above the tallest answered one.
function markFailed(
    data: readonly ChartPoint[],
    xKey: string,
    series: readonly ChartSeries[],
    at: ReadonlySet<string>,
    max: number | undefined,
) {
    const total = (point: ChartPoint) =>
        series.reduce((sum, one) => {
            const value = point[one.key];
            return typeof value === 'number' ? sum + value : sum;
        }, 0);
    const answered = data.filter((point) => !at.has(String(point[xKey])));
    const tallest = answered.reduce((most, point) => Math.max(most, total(point)), 0);
    const top = max ?? (tallest > 0 ? tallest * 1.25 : 1);
    const rows = data.map((point): ChartRow => {
        if (!at.has(String(point[xKey]))) return { ...point, [FAILED]: null };
        return {
            ...Object.fromEntries(series.map((one) => [one.key, null])),
            [xKey]: point[xKey] ?? null,
            [FAILED]: top,
        };
    });
    return { rows, top };
}

// One row of a tooltip whose text the card writes, in the look of shadcn's ChartTooltipContent.
function TooltipRow({ colour, label, value }: Readonly<{ colour?: string; label: ReactNode; value?: ReactNode }>) {
    return (
        <>
            <div className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: colour }} />
            <div className="flex flex-1 items-center justify-between gap-3 leading-none">
                <span className="text-muted-foreground">{label}</span>
                {value === undefined ? null : (
                    <span className="font-mono font-medium text-foreground tabular-nums">{value}</span>
                )}
            </div>
        </>
    );
}

// The segments of a stacked bar are one hue at falling strength, mixed into the card so they stay opaque.
const STACK_STRENGTH: Readonly<Record<number, readonly number[]>> = {
    1: [100],
    2: [100, 50],
    3: [100, 50, 22],
    4: [100, 62, 36, 18],
    5: [100, 70, 45, 26, 12],
};

function seriesColours(kind: ChartKind, count: number): string[] {
    if (kind !== 'stacked-bars') return Array.from({ length: count }, (_, index) => `var(--chart-${index + 1})`);
    return (STACK_STRENGTH[count] ?? []).map((strength) =>
        strength === 100 ? 'var(--chart-1)' : `color-mix(in oklab, var(--chart-1) ${strength}%, var(--card))`,
    );
}

/** How the x axis writes its values: `formatX` on a category axis, or a `timeAxis`, never both. */
export type ChartXAxis =
    | { formatX?: (value: string) => string; timeAxis?: never }
    | { timeAxis: ChartTimeAxis; formatX?: never };

/** What a `ChartCard` draws: its title, its data and series, its text alternative and its periods. */
export type ChartCardProps = {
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
    failed?: ChartFailed;
    max?: number;
    reference?: ChartReference;
    referenceRange?: ChartReferenceRange;
    pointText?: ChartPointText;
    pointBound?: ChartPointBound;
    valueText?: (value: number, decimals: number) => string;
} & ChartXAxis;

/**
 * The one chart of an overview, after dashboard-01's interactive chart with flat fills: up to five
 * series, as areas over time or as stacked bars per interval, the periods as a toggle group, a
 * legend when there is more than one series, and `summary` as its text alternative under it. A
 * stacked-bars chart draws each `failed` interval as a bar at full height in the destructive colour.
 * `max` fixes the top of the value axis, and `reference` draws a dashed line at a value with its label.
 * `referenceRange` shades a band from one value to another behind the series and names it in the legend.
 * A `line` chart draws what was measured and nothing between: straight lines, a mark at every point, a
 * value axis fitted to the values and the range, and the range's two limits as numbers. They all have
 * the same number of decimals. `valueText` writes them, and gets that number as its second argument. A value `pointBound` calls a bound gets an open mark
 * with a stroke towards the real value, dashed lines and its meaning in the legend. On a `timeAxis` its distances are proportional to
 * the time, and pointing at a mark names every point the mark covers.
 * A `timeAxis` places each point at its time and writes one tick per label change, thinned to fit.
 * The tooltip writes a value as the exact number in the page's language, or as `pointText` gives it,
 * since only the page knows a value's bound, unit and stated precision ("< 5.0 mg/L").
 */
export function ChartCard({
    title,
    description,
    kind = 'area',
    data: given,
    xKey,
    series,
    summary,
    periods,
    period,
    onPeriodChange,
    formatX,
    timeAxis,
    failed,
    max,
    reference,
    referenceRange,
    pointText,
    pointBound,
    valueText,
}: Readonly<ChartCardProps>) {
    const { number } = useFormat();
    const locale = useLocale();
    const messages = useMessages();
    const data = kind === 'line' && timeAxis ? inTimeOrder(given, xKey) : given;
    const shown = series.slice(0, 5);
    const colours = seriesColours(kind, shown.length);
    const config: ChartConfig = Object.fromEntries(
        shown.map((one, index) => [one.key, { label: one.label, color: colours[index] }]),
    );
    const failedAt = new Set(kind === 'stacked-bars' && failed ? failed.at : []);
    const marked = failed && failedAt.size > 0 ? markFailed(data, xKey, shown, failedAt, max) : null;
    if (failed && marked) config[FAILED] = { label: failed.label, color: 'var(--destructive)' };
    // The value axis is fixed at `max`, or at the top a failed interval needs, and hidden either way.
    const top = max ?? marked?.top;
    const measured = kind === 'line' ? valueScale(measuredValues(data, shown, reference, referenceRange)) : null;
    // The numbers of the limits stand in the margin beside the plot.
    const limits =
        measured && referenceRange
            ? [referenceRange.to, referenceRange.from].filter((limit) => !measured.ticks.includes(limit))
            : [];
    // One axis has one number of decimals: "73.0" under "73.5".
    const decimals = Math.max(0, ...[...(measured?.ticks ?? []), ...limits].map(decimalsOf));
    const even = decimals > MOST_DECIMALS ? number : evenWriter(locale, decimals);
    const write = (value: number) => (valueText ?? even)(value, decimals);
    const longest = (values: readonly number[]) => Math.max(...values.map((value) => write(value).length));
    const hidden = top === undefined ? null : <YAxis hide domain={[0, top]} allowDataOverflow />;
    const scale = measured ? (
        <YAxis
            type="number"
            domain={[measured.low, measured.high]}
            ticks={measured.ticks}
            tickFormatter={write}
            interval={0}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={AXIS_INK}
            tickSize={0}
            width={longest(measured.ticks) * FIGURE + 12}
        />
    ) : (
        hidden
    );
    const line = reference ? (
        <ReferenceLine
            y={reference.value}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            label={{
                value: reference.label,
                position: 'insideBottomLeft',
                fill: 'var(--muted-foreground)',
                fontSize: 11,
            }}
        />
    ) : null;
    if (referenceRange) config[RANGE] = { label: referenceRange.label, color: BAND };
    const band = referenceRange ? (
        <ReferenceArea
            y1={referenceRange.from}
            y2={referenceRange.to}
            fill={BAND}
            fillOpacity={1}
            stroke="none"
            ifOverflow="extendDomain"
            zIndex={DefaultZIndexes.barBackground}
        />
    ) : null;
    // On a time axis an area or a line places each point by its time; bars keep one slot per interval.
    const numeric = kind !== 'stacked-bars';
    const axis = timeAxis ? (
        <TimeXAxis xKey={xKey} candidates={tickCandidates(data, xKey, timeAxis, kind)} kind={kind} />
    ) : (
        <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={AXIS_INK}
            minTickGap={32}
            tickFormatter={formatX}
        />
    );
    const times = timeAxis && numeric ? moments(data, xKey) : null;
    const rows = times ? data.map((point, index) => ({ ...point, [TIME]: times[index] ?? 0 })) : [...data];
    const beside = limits.length > 0 ? longest(limits) * FIGURE + 8 : 4;
    const moment = timeAxis ? pointLabel(xKey, timeAxis) : undefined;
    const tooltip = marked || pointText ? pointTooltip(config, number, pointText) : undefined;
    // The legend keeps the order of `series`, with failed intervals and then the reference range last.
    const order = [...shown.map((one) => one.key), FAILED];
    const boundOf = (key: string): BoundOf => {
        return (row) => {
            const value = (row as ChartRow | undefined)?.[key];
            if (!pointBound || typeof value !== 'number') return undefined;
            return pointBound({ value, series: key, point: pagePoint(row as ChartRow) });
        };
    };
    const bounds = (['under', 'over', 'about'] as const).filter(
        (bound) => kind === 'line' && rows.some((row) => shown.some((one) => boundOf(one.key)(row) === bound)),
    );
    for (const bound of bounds) config[bound] = { label: messages.chart[bound], icon: BOUND_ICONS[bound] };
    const boundItems = bounds.map((bound) => ({ value: bound, dataKey: bound, type: 'circle' as const }));
    const bandItem = referenceRange
        ? [{ value: referenceRange.label, dataKey: RANGE, color: BAND, type: 'square' as const }]
        : [];
    const legend =
        shown.length > 1 || marked || referenceRange || bounds.length > 0 ? (
            <ChartLegend
                content={<RangeLegend extra={[...boundItems, ...bandItem]} />}
                itemSorter={(item) => order.indexOf(String(item.dataKey))}
            />
        ) : null;
    return (
        <Card>
            <CardHeader className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="grid min-w-0 flex-[1_1_14rem] gap-1">
                    <h2 className="text-base font-medium">{title}</h2>
                    {description ? <CardDescription>{description}</CardDescription> : null}
                </div>
                {periods && period && onPeriodChange ? (
                    <div data-slot="chart-periods">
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
                    </div>
                ) : null}
            </CardHeader>
            <CardContent className="px-2 sm:px-6">
                <ChartContainer config={config} className="aspect-auto h-60 w-full" aria-hidden="true">
                    {kind === 'stacked-bars' ? (
                        <BarChart
                            data={marked ? marked.rows : rows}
                            margin={{ left: 4, right: 4 }}
                            barCategoryGap="15%"
                            accessibilityLayer={false}
                        >
                            <CartesianGrid vertical={false} />
                            {band}
                            {axis}
                            {scale}
                            <ChartTooltip
                                cursor={false}
                                wrapperStyle={OVER_LEGEND}
                                content={
                                    <ChartTooltipContent indicator="dot" formatter={tooltip} labelFormatter={moment} />
                                }
                            />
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
                            {marked ? (
                                <Bar
                                    dataKey={FAILED}
                                    stackId="total"
                                    fill={`var(--color-${FAILED})`}
                                    isAnimationActive={false}
                                />
                            ) : null}
                            {line}
                        </BarChart>
                    ) : kind === 'line' ? (
                        <LineChart data={rows} margin={{ left: 0, right: beside, top: 8 }} accessibilityLayer={false}>
                            <CartesianGrid vertical={false} />
                            {band}
                            {axis}
                            {scale}
                            <ChartTooltip
                                cursor={false}
                                wrapperStyle={OVER_LEGEND}
                                content={
                                    timeAxis ? (
                                        <CoveredPoints
                                            rows={rows}
                                            series={shown}
                                            moment={(row) => timeAxis.point(String(row[xKey]))}
                                            text={pageText(pointText, number)}
                                            more={messages.chart.more}
                                        />
                                    ) : (
                                        <ChartTooltipContent
                                            indicator="dot"
                                            formatter={tooltip}
                                            labelFormatter={moment}
                                        />
                                    )
                                }
                            />
                            {legend}
                            {shown.map((one) => (
                                <Line
                                    key={one.key}
                                    dataKey={one.key}
                                    type="linear"
                                    stroke={`var(--color-${one.key})`}
                                    shape={
                                        <MeasuredLine colour={`var(--color-${one.key})`} boundOf={boundOf(one.key)} />
                                    }
                                    dot={<PointMark colour={`var(--color-${one.key})`} boundOf={boundOf(one.key)} />}
                                    activeDot={
                                        <PointMark
                                            active
                                            colour={`var(--color-${one.key})`}
                                            boundOf={boundOf(one.key)}
                                        />
                                    }
                                    isAnimationActive={false}
                                />
                            ))}
                            {line}
                            <RangeLimits limits={limits} write={write} />
                        </LineChart>
                    ) : (
                        <AreaChart data={rows} margin={{ left: 4, right: 4 }} accessibilityLayer={false}>
                            <CartesianGrid vertical={false} />
                            {band}
                            {axis}
                            {scale}
                            <ChartTooltip
                                cursor={false}
                                wrapperStyle={OVER_LEGEND}
                                content={
                                    <ChartTooltipContent indicator="dot" formatter={tooltip} labelFormatter={moment} />
                                }
                            />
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
                                    dot={<LoneMark colour={`var(--color-${one.key})`} />}
                                    isAnimationActive={false}
                                />
                            ))}
                            {line}
                        </AreaChart>
                    )}
                </ChartContainer>
            </CardContent>
            <CardFooter className="text-sm text-muted-foreground">{summary}</CardFooter>
        </Card>
    );
}

// Every number the scale of a line chart has to reach.
function measuredValues(
    data: readonly ChartPoint[],
    series: readonly ChartSeries[],
    reference: ChartReference | undefined,
    range: ChartReferenceRange | undefined,
): number[] {
    const drawn = data.flatMap((point) => series.map((one) => point[one.key]));
    return [...drawn, reference?.value, range?.from, range?.to].filter((value) => typeof value === 'number');
}

type CoveredProps = {
    active?: boolean;
    payload?: readonly { payload?: unknown }[];
    rows: readonly ChartRow[];
    series: readonly ChartSeries[];
    moment: (row: ChartRow) => string;
    text: (value: number, key: string, row: ChartRow) => string;
    more: (count: number) => string;
};

// The tooltip of measured values on a time axis: the point the reader points at and every other whose
// mark it covers across the plot, in the order of time, since a mark can hide the next one.
function CoveredPoints({ active, payload, rows, series, moment, text, more }: Readonly<CoveredProps>) {
    const place = useXAxisScale();
    const pointed = payload?.[0]?.payload as ChartRow | undefined;
    const at = pointed ? place?.(pointed[TIME]) : undefined;
    if (!active || !pointed || at === undefined) return null;
    const covered = rows.filter((row) => Math.abs((place?.(row[TIME]) ?? Number.NaN) - at) < MARK);
    const named = covered.slice(0, MOST_NAMED);
    return (
        <div className="grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
            {named.map((row) => (
                <div key={rows.indexOf(row)} data-slot="chart-point" className="grid gap-1">
                    <div className="font-medium">{moment(row)}</div>
                    {series.map((one, index) => {
                        const value = row[one.key];
                        return typeof value === 'number' ? (
                            <div key={one.key} className="flex items-center gap-2">
                                <TooltipRow
                                    colour={`var(--chart-${index + 1})`}
                                    label={one.label}
                                    value={text(value, one.key, row)}
                                />
                            </div>
                        ) : null;
                    })}
                </div>
            ))}
            {covered.length > named.length ? (
                <div className="text-muted-foreground">{more(covered.length - named.length)}</div>
            ) : null}
        </div>
    );
}

// The page's own point behind a drawn row, without the keys the card adds to it.
function pagePoint(row: ChartRow): ChartPoint {
    const { [TIME]: _time, [FAILED]: _failed, ...point } = row as ChartPoint;
    return point;
}

// Writes a value as the page gives it for its own point, or as the exact number.
function pageText(
    pointText: ChartPointText | undefined,
    write: (value: number) => string,
): (value: number, series: string, row: ChartRow) => string {
    return (value, series, row) => {
        return pointText?.({ value, series, point: pagePoint(row) }) ?? write(value);
    };
}

type TooltipFormatter = NonNullable<ComponentProps<typeof ChartTooltipContent>['formatter']>;

// The tooltip rows of a card with a point text or a failed interval, which is named without the height
// it is drawn at.
function pointTooltip(
    config: ChartConfig,
    write: (value: number) => string,
    pointText: ChartPointText | undefined,
): TooltipFormatter {
    return (value, name, item) => {
        const text = () => {
            if (name === FAILED) return undefined;
            if (typeof value !== 'number') return String(value);
            // Two points can share a moment, so the drawn row is the one place that says which this is.
            return pageText(pointText, write)(value, String(name), item.payload as ChartRow);
        };
        return <TooltipRow colour={item.color} label={config[String(name)]?.label ?? name} value={text()} />;
    };
}

type LabelFormatter = NonNullable<ComponentProps<typeof ChartTooltipContent>['labelFormatter']>;

// The tooltip of a time axis names the point's moment, whatever value the axis places it by.
function pointLabel(xKey: string, timeAxis: ChartTimeAxis): LabelFormatter {
    return (_, payload) => {
        const row: unknown = payload[0]?.payload;
        const at = row && typeof row === 'object' ? (row as ChartRow)[xKey] : undefined;
        return typeof at === 'string' ? timeAxis.point(at) : null;
    };
}
