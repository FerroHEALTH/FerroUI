// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen, within } from '@testing-library/react';
import { cloneElement, type ComponentProps, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { I18nProvider } from '@/i18n';

import { ChartCard, type ChartCardProps } from './chart-card';

// jsdom lays nothing out, so the chart gets a fixed size, and the tooltip opens on the second interval.
vi.mock('recharts', async (original) => {
    const recharts = await original<typeof import('recharts')>();
    return {
        ...recharts,
        ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
            cloneElement(children, { width: 400, height: 200 }),
        Tooltip: (props: ComponentProps<typeof recharts.Tooltip>) => <recharts.Tooltip {...props} defaultIndex={1} />,
    };
});

const data = [
    { hour: '08:00', ms: 400 },
    { hour: '09:00', ms: 0 },
    { hour: '10:00', ms: 600 },
];

function Probes({ at }: Readonly<{ at: readonly string[] }>) {
    return (
        <ChartCard
            kind="stacked-bars"
            title="Probes, last 3 hours"
            data={data}
            xKey="hour"
            series={[{ key: 'ms', label: 'Answer time' }]}
            summary="No answer at 09:00."
            failed={{ label: 'No answer', at }}
        />
    );
}

function bars(container: HTMLElement, key: string) {
    return [...container.querySelectorAll(`path[fill="var(--color-${key})"]`)].map((bar) => ({
        y: Number(bar.getAttribute('y')),
        height: Number(bar.getAttribute('height')),
    }));
}

describe('ChartCard with failed intervals', () => {
    it('draws a failed interval at full height in the destructive colour', () => {
        const { container } = render(<Probes at={['09:00']} />);
        const style = container.querySelector('style')?.textContent ?? '';
        expect(style).toContain('--color-failed-interval: var(--destructive);');
        const [failed, ...none] = bars(container, 'failed-interval');
        expect(none).toEqual([]);
        expect(failed?.y).toBe(0);
        const answered = bars(container, 'ms');
        expect(answered).toHaveLength(2);
        for (const bar of answered) expect(bar.height).toBeLessThan(failed?.height ?? 0);
    });

    it('names a failed interval in the legend after the series', () => {
        const { container } = render(<Probes at={['09:00']} />);
        const legend = container.querySelector('.recharts-legend-wrapper');
        expect(legend?.textContent).toBe('Answer timeNo answer');
    });

    it('names a failed interval in its tooltip without a value', () => {
        const { container } = render(<Probes at={['09:00']} />);
        const tooltip = container.querySelector<HTMLElement>('.recharts-tooltip-wrapper');
        expect(tooltip).not.toBeNull();
        const inside = within(tooltip ?? container);
        expect(inside.getByText('09:00')).toBeInTheDocument();
        expect(inside.getByText('No answer')).toBeInTheDocument();
        expect(inside.queryByText('Answer time')).toBeNull();
        expect(tooltip?.querySelector('.font-mono')).toBeNull();
    });

    it('draws every interval failed at full height', () => {
        const { container } = render(<Probes at={['08:00', '09:00', '10:00']} />);
        const failed = bars(container, 'failed-interval');
        expect(failed).toHaveLength(3);
        expect(failed.every((bar) => bar.y === 0)).toBe(true);
        expect(bars(container, 'ms')).toEqual([]);
    });

    it('draws no failed bar and no legend for a single series when no interval failed', () => {
        const { container } = render(<Probes at={[]} />);
        expect(bars(container, 'failed-interval')).toEqual([]);
        expect(container.querySelector('.recharts-legend-wrapper')).toBeNull();
        expect(screen.getByText('No answer at 09:00.')).toBeVisible();
    });
});

function Budget({ kind }: Readonly<{ kind: 'area' | 'stacked-bars' }>) {
    return (
        <ChartCard
            kind={kind}
            title="Probes against the budget"
            data={data}
            xKey="hour"
            series={[{ key: 'ms', label: 'Answer time' }]}
            summary="Every answer under half the 2,000 ms budget."
            failed={kind === 'stacked-bars' ? { label: 'No answer', at: ['09:00'] } : undefined}
            max={2000}
            reference={{ value: 1000, label: '1,000 ms' }}
        />
    );
}

function referenceLine(container: HTMLElement) {
    const line = container.querySelector('.recharts-reference-line line');
    return { y: Number(line?.getAttribute('y1')), dash: line?.getAttribute('stroke-dasharray') };
}

describe('ChartCard on a fixed scale with a reference line', () => {
    it('draws a failed interval up to max and the answers on that scale', () => {
        const { container } = render(<Budget kind="stacked-bars" />);
        const [failed] = bars(container, 'failed-interval');
        expect(failed?.y).toBe(0);
        const plot = failed?.height ?? 0;
        const heights = bars(container, 'ms').map((bar) => bar.height);
        expect(heights).toHaveLength(2);
        expect(heights[0]).toBeCloseTo((plot * 400) / 2000, 0);
        expect(heights[1]).toBeCloseTo((plot * 600) / 2000, 0);
    });

    it('draws the reference as a dashed line at its value, with its label', () => {
        const { container } = render(<Budget kind="stacked-bars" />);
        const [failed] = bars(container, 'failed-interval');
        const line = referenceLine(container);
        expect(line.dash).toBe('4 4');
        expect(line.y).toBeCloseTo((failed?.height ?? 0) / 2, 0);
        expect([...container.querySelectorAll('text')].map((text) => text.textContent)).toContain('1,000 ms');
    });

    it('draws the reference line on an area chart too', () => {
        const { container } = render(<Budget kind="area" />);
        expect(referenceLine(container).dash).toBe('4 4');
        expect([...container.querySelectorAll('text')].map((text) => text.textContent)).toContain('1,000 ms');
    });

    it('keeps the scale at max when the data stays far below it', () => {
        const { container } = render(<Budget kind="area" />);
        const grid = [...container.querySelectorAll('.recharts-cartesian-grid-horizontal line')].map((line) =>
            Number(line.getAttribute('y1')),
        );
        const top = Math.min(...grid);
        const bottom = Math.max(...grid);
        expect(referenceLine(container).y).toBeCloseTo((top + bottom) / 2, 0);
    });

    it('draws no reference line without one', () => {
        const { container } = render(<Probes at={['09:00']} />);
        expect(container.querySelector('.recharts-reference-line')).toBeNull();
    });
});

function Range({ max }: Readonly<{ max?: number }>) {
    return (
        <ChartCard
            title="Answer time against its normal range"
            data={data}
            xKey="hour"
            series={[{ key: 'ms', label: 'Answer time' }]}
            summary="Every answer inside the 500 to 1,500 ms range."
            max={max}
            referenceRange={{ from: 500, to: 1500, label: 'Normal range' }}
        />
    );
}

function band(container: HTMLElement) {
    const rect = container.querySelector('.recharts-reference-area-rect');
    return {
        drawn: rect !== null,
        y: Number(rect?.getAttribute('y')),
        height: Number(rect?.getAttribute('height')),
        fill: rect?.getAttribute('fill'),
    };
}

function gridBounds(container: HTMLElement) {
    const lines = [...container.querySelectorAll('.recharts-cartesian-grid-horizontal line')].map((line) =>
        Number(line.getAttribute('y1')),
    );
    return { top: Math.min(...lines), bottom: Math.max(...lines) };
}

describe('ChartCard with a reference range', () => {
    it('shades the range as a band from its lower to its upper value', () => {
        const { container } = render(<Range max={2000} />);
        const { top, bottom } = gridBounds(container);
        const plot = bottom - top;
        const shaded = band(container);
        expect(shaded.fill).toBe('color-mix(in oklab, var(--muted-foreground) 16%, transparent)');
        expect(shaded.y).toBeCloseTo(top + plot / 4, 0);
        expect(shaded.height).toBeCloseTo(plot / 2, 0);
    });

    it('names the band in the legend after the single series', () => {
        const { container } = render(<Range max={2000} />);
        const legend = container.querySelector('.recharts-legend-wrapper');
        expect(legend?.textContent).toBe('Answer timeNormal range');
        const swatches = [...(legend?.querySelectorAll<HTMLElement>('.rounded-\\[2px\\]') ?? [])];
        expect(swatches.at(-1)?.style.backgroundColor).toContain('color-mix');
    });

    it('reaches the band when the data stays below it', () => {
        const { container } = render(
            <ChartCard
                title="Low results"
                data={[
                    { hour: '08:00', ms: 100 },
                    { hour: '09:00', ms: 200 },
                ]}
                xKey="hour"
                series={[{ key: 'ms', label: 'Answer time' }]}
                summary="Every answer under the range."
                referenceRange={{ from: 500, to: 1500, label: 'Normal range' }}
            />,
        );
        const { top, bottom } = gridBounds(container);
        const shaded = band(container);
        expect(shaded.drawn).toBe(true);
        expect(shaded.y).toBeGreaterThanOrEqual(top);
        expect(shaded.y + shaded.height).toBeLessThanOrEqual(bottom);
        expect(shaded.height).toBeGreaterThan(0);
    });

    it('draws the band under stacked bars too', () => {
        const { container } = render(
            <ChartCard
                kind="stacked-bars"
                title="Probes against their range"
                data={data}
                xKey="hour"
                series={[{ key: 'ms', label: 'Answer time' }]}
                summary="Every answer inside the range."
                referenceRange={{ from: 500, to: 1500, label: 'Normal range' }}
            />,
        );
        expect(band(container).drawn).toBe(true);
    });

    it('draws no band without one', () => {
        const { container } = render(<Budget kind="area" />);
        expect(band(container).drawn).toBe(false);
    });
});

// WCAG 2.2 SC 1.4.3: the axis labels are text, so they take the muted ink the contrast test holds on a card.
describe('ChartCard axis labels', () => {
    it('writes a category axis label in the muted ink', () => {
        const { container } = render(<Probes at={[]} />);
        const labels = [...container.querySelectorAll('.recharts-xAxis-tick-labels text')];
        expect(labels.length).toBeGreaterThan(0);
        for (const label of labels) expect(label.getAttribute('fill')).toBe('var(--muted-foreground)');
    });
});

// The tooltip stands on the second point, so the value under test is the second one's.
function Results({
    value,
    locale = 'en',
    ...more
}: Readonly<{ value: number; locale?: string } & Partial<Pick<ChartCardProps, 'kind' | 'failed' | 'pointText'>>>) {
    return (
        <I18nProvider locale={locale} timeZone="UTC" dateFormat="medium">
            <ChartCard
                title="Troponin"
                data={[
                    { day: '1 Dec', result: 1, stated: '1.0 mg/L' },
                    { day: '2 Dec', result: value, stated: '< 5.0 mg/L' },
                    { day: '3 Dec', result: 2, stated: '2.0 mg/L' },
                ]}
                xKey="day"
                series={[{ key: 'result', label: 'Result' }]}
                summary="Three results."
                {...more}
            />
        </I18nProvider>
    );
}

function shownValue(container: HTMLElement) {
    return container.querySelector('.recharts-tooltip-wrapper .font-mono')?.textContent;
}

describe('ChartCard writes the value of a point', () => {
    it.each([
        [0.0004, '0.0004', '0,0004'],
        [0.0000001, '0.0000001', '0,0000001'],
        [1234567.89, '1,234,567.89', '1.234.567,89'],
        [1.23456, '1.23456', '1,23456'],
    ])('%d with every digit it has, in the page language', (value, english, dutch) => {
        expect(shownValue(render(<Results value={value} />).container)).toBe(english);
        expect(shownValue(render(<Results value={value} locale="nl" />).container)).toBe(dutch);
    });

    it('exactly beside a failed interval too', () => {
        const failed = { label: 'No answer', at: ['1 Dec'] };
        const { container } = render(<Results value={0.0004} kind="stacked-bars" failed={failed} />);
        expect(shownValue(container)).toBe('0.0004');
    });

    it.each(['area', 'stacked-bars'] as const)('as the page gives it on a chart of %s', (kind) => {
        const { container } = render(<Results value={5} kind={kind} pointText={({ point }) => String(point.stated)} />);
        expect(shownValue(container)).toBe('< 5.0 mg/L');
    });

    it('tells the page the value, its series and its point alone', () => {
        const pointText = vi.fn<NonNullable<ChartCardProps['pointText']>>(() => undefined);
        const { container } = render(<Results value={0.0004} pointText={pointText} />);
        expect(pointText).toHaveBeenCalledWith({
            value: 0.0004,
            series: 'result',
            point: { day: '2 Dec', result: 0.0004, stated: '< 5.0 mg/L' },
        });
        expect(shownValue(container)).toBe('0.0004');
    });
});

function marks(container: HTMLElement) {
    return [...container.querySelectorAll('.recharts-line-dot')].map((dot) => ({
        x: Number(dot.getAttribute('cx')),
        y: Number(dot.getAttribute('cy')),
    }));
}

const axisTexts = (container: HTMLElement) =>
    [...container.querySelectorAll('.recharts-yAxis-tick-labels text')].map((text) => text.textContent);

const day = (at: number) => new Date(Date.UTC(2026, 10, 1) + at * 86_400_000).toISOString();

describe('ChartCard of measured values', () => {
    const results = [
        { when: '2026-11-30T14:00:00Z', value: 133 },
        { when: '2026-11-09T08:00:00Z', value: 139 },
        { when: '2026-11-30T06:00:00Z', value: 128 },
    ];
    const range = { from: 135, to: 145, label: 'Normal range' };

    function Measured(
        props: Readonly<Partial<Pick<ChartCardProps, 'data' | 'pointBound' | 'referenceRange' | 'valueText'>>>,
    ) {
        return (
            <ChartCard
                title="Sodium"
                kind="line"
                data={results}
                xKey="when"
                series={[{ key: 'value', label: 'Sodium' }]}
                timeAxis={{ tick: (at) => at.slice(5, 10), point: (at) => at }}
                summary="Three results."
                {...props}
            />
        );
    }

    it('draws straight lines through a mark at every point, in the order of time, and no area', () => {
        const { container } = render(<Measured />);
        const drawn = marks(container);
        expect(drawn).toHaveLength(3);
        expect(drawn.map((mark) => mark.x)).toEqual(drawn.map((mark) => mark.x).toSorted((a, b) => a - b));
        const [first, second, third] = drawn;
        expect(first?.y).toBeLessThan(third?.y ?? 0);
        expect(third?.y).toBeLessThan(second?.y ?? 0);
        const path = container.querySelector('[data-slot="chart-measured"]')?.getAttribute('d') ?? '';
        expect(path).toMatch(/^M[^C]*L[^C]*L[^C]*$/);
        expect(container.querySelector('.recharts-area')).toBeNull();
    });

    it('keeps the distances between the points proportional to the time between them', () => {
        const { container } = render(
            <Measured data={[0, 21, 21.25, 21.5].map((at) => ({ when: day(at), value: 130 + at }))} />,
        );
        const [first = 0, second = 0, third = 0, last = 0] = marks(container).map((mark) => mark.x);
        const width = last - first;
        expect((second - first) / width).toBeCloseTo(21 / 21.5, 5);
        expect((third - second) / width).toBeCloseTo(0.25 / 21.5, 5);
    });

    it('names every point the pointed mark covers, in the order of time', () => {
        const { container } = render(<Measured />);
        const named = [...container.querySelectorAll('[data-slot="chart-point"]')];
        expect(named.map((point) => point.textContent)).toEqual([
            '2026-11-30T06:00:00ZSodium128',
            '2026-11-30T14:00:00ZSodium133',
        ]);
    });

    it('says how many more points a mark covers than it names', () => {
        const crowd = Array.from({ length: 9 }, (_, index) => ({ when: '2026-11-30T06:00:00Z', value: 128 + index }));
        const { container } = render(<Measured data={[...crowd, { when: '2026-12-30T06:00:00Z', value: 130 }]} />);
        expect(container.querySelectorAll('[data-slot="chart-point"]')).toHaveLength(6);
        expect(container.querySelector('.recharts-tooltip-wrapper')?.textContent).toMatch(/and 3 more here$/);
    });

    it('draws one result alone, in the middle', () => {
        const { container } = render(<Measured data={results.slice(0, 1)} />);
        expect(marks(container)).toHaveLength(1);
        const lines = [...container.querySelectorAll('.recharts-cartesian-grid-horizontal line')];
        const from = Number(lines[0]?.getAttribute('x1'));
        const to = Number(lines[0]?.getAttribute('x2'));
        expect(marks(container)[0]?.x).toBeCloseTo((from + to) / 2, 0);
    });

    it('writes round values on an axis that does not start at zero, as the page writes them', () => {
        const { container } = render(<Measured referenceRange={range} valueText={(value) => `${value} mmol/L`} />);
        expect(axisTexts(container)).toEqual(['130 mmol/L', '135 mmol/L', '140 mmol/L', '145 mmol/L']);
    });

    it('writes every number of one axis with the same decimals', () => {
        const weights = [73.2, 74.1, 73.4].map((value, index) => ({ when: day(index), value }));
        const { container } = render(<Measured data={weights} />);
        const texts = axisTexts(container);
        expect(texts.length).toBeGreaterThan(2);
        expect(new Set(texts.map((text) => text?.split('.')[1]?.length))).toEqual(new Set([1]));
    });

    it('gives the decimals of the axis to a page that writes its numbers', () => {
        const weights = [73.2, 74.1, 73.4].map((value, index) => ({ when: day(index), value }));
        const { container } = render(
            <Measured data={weights} valueText={(value, decimals) => `${value.toFixed(decimals)} kg`} />,
        );
        for (const text of axisTexts(container)) expect(text).toMatch(/^7\d\.\d kg$/);
    });

    it('writes a limit the axis does not write at the edge of its band', () => {
        const { container } = render(<Measured referenceRange={{ from: 134.5, to: 145, label: 'Normal range' }} />);
        const shaded = band(container);
        const limits = [...container.querySelectorAll('[data-slot="range-limit"]')];
        expect(limits.map((limit) => limit.textContent)).toEqual(['134.5']);
        expect(Number(limits[0]?.getAttribute('y'))).toBeCloseTo(shaded.y + shaded.height, 1);
    });

    it('keeps the two limits of a narrow band a line of text apart', () => {
        const { container } = render(<Measured referenceRange={{ from: 134.1, to: 134.2, label: 'Normal range' }} />);
        const [upper = 0, lower = 0] = [...container.querySelectorAll('[data-slot="range-limit"]')].map((limit) =>
            Number(limit.getAttribute('y')),
        );
        expect(lower - upper).toBeCloseTo(14, 1);
    });

    it('draws a bound as an open mark with a stroke to its side, dashed lines and a legend', () => {
        const { container } = render(
            <Measured
                data={[...results, { when: '2026-12-10T08:00:00Z', value: 150 }]}
                pointBound={({ point, value }) => (value === 128 ? 'under' : point.value === 150 ? 'over' : undefined)}
            />,
        );
        const drawn = [...container.querySelectorAll('.recharts-surface [data-slot="chart-bound"]')].map((mark) => ({
            bound: mark.getAttribute('data-bound'),
            fill: mark.querySelector('circle')?.getAttribute('fill'),
            down:
                Number(mark.querySelector('line')?.getAttribute('y2')) >
                Number(mark.querySelector('circle')?.getAttribute('cy')),
        }));
        expect(drawn).toContainEqual({ bound: 'under', fill: 'var(--card)', down: true });
        expect(drawn).toContainEqual({ bound: 'over', fill: 'var(--card)', down: false });
        expect(marks(container)).toHaveLength(4);
        expect(container.querySelector('[data-slot="chart-measured"]')).toBeNull();
        const dashed = container.querySelector('[data-slot="chart-bounded"]');
        expect(dashed?.getAttribute('d')).toMatch(/^M[^M]*L[^M]*L[^M]*L[^M]*$/);
        expect(dashed?.getAttribute('stroke-dasharray')).toBe('4 4');
        const legend = container.querySelector('.recharts-legend-wrapper');
        expect(legend?.textContent).toBe('SodiumAt most the value shownAt least the value shown');
        expect(legend?.querySelectorAll('[data-slot="chart-bound"]')).toHaveLength(2);
    });

    it('draws an approximate value as an open mark with a stroke to both sides', () => {
        const { container } = render(<Measured pointBound={({ value }) => (value === 139 ? 'about' : undefined)} />);
        const mark = container.querySelector('.recharts-surface [data-bound="about"]');
        const centre = Number(mark?.querySelector('circle')?.getAttribute('cy'));
        const ends = [...(mark?.querySelectorAll('line') ?? [])].map(
            (line) => Number(line.getAttribute('y2')) - centre,
        );
        expect(ends).toEqual([9, -9]);
        expect(container.querySelector('.recharts-legend-wrapper')?.textContent).toBe('SodiumAbout the value shown');
    });

    it('names no bound in the legend when no value has one', () => {
        const { container } = render(<Measured pointBound={() => undefined} />);
        expect(container.querySelector('.recharts-legend-wrapper')).toBeNull();
        expect(container.querySelector('[data-slot="chart-bounded"]')).toBeNull();
    });

    it('writes no limit without a range', () => {
        const { container } = render(<Measured />);
        expect(container.querySelector('[data-slot="range-limit"]')).toBeNull();
    });
});

const december = (date: number) => `2026-12-${String(date).padStart(2, '0')}T08:00:00Z`;

// The colours of the marks an area chart of two series draws.
function loneMarks(readings: ChartCardProps['data']) {
    const { container } = render(
        <ChartCard
            title="Vitals"
            data={readings}
            xKey="when"
            series={[
                { key: 'rate', label: 'Heart rate' },
                { key: 'saturation', label: 'Saturation' },
            ]}
            timeAxis={{ tick: (when) => when.slice(5, 10), point: (when) => when }}
            summary="Readings."
        />,
    );
    return [...container.querySelectorAll('circle.recharts-line-dot')].map((mark) => mark.getAttribute('fill'));
}

describe('an area chart with readings apart', () => {
    it('marks a value with no neighbour in its own series, at the ends too', () => {
        const marked = loneMarks([
            { when: december(1), rate: 70 },
            { when: december(2), saturation: 97 },
            { when: december(3), saturation: 96, rate: 118 },
            { when: december(4), saturation: 95 },
            { when: december(5), rate: 80 },
        ]);
        expect(marked).toEqual(Array.from({ length: 3 }, () => 'var(--color-rate)'));
    });

    it('marks no value that has a neighbour', () => {
        const marked = loneMarks([
            { when: december(1), rate: 70, saturation: 97 },
            { when: december(2), rate: 71, saturation: 96 },
        ]);
        expect(marked).toEqual([]);
    });
});
