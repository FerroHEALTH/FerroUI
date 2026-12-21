// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render } from '@testing-library/react';
import { cloneElement, type ComponentProps, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ChartCard, type ChartKind, type ChartPoint, type ChartTimeAxis } from './chart-card';

// jsdom lays nothing out, so the chart gets the width a case sets, and the tooltip opens on the second point.
const size = vi.hoisted(() => ({ width: 640 }));
vi.mock('recharts', async (original) => {
    const recharts = await original<typeof import('recharts')>();
    return {
        ...recharts,
        ResponsiveContainer: ({ children }: { children: ReactElement<{ width?: number; height?: number }> }) =>
            cloneElement(children, { width: size.width, height: 200 }),
        Tooltip: (props: ComponentProps<typeof recharts.Tooltip>) => <recharts.Tooltip {...props} defaultIndex={1} />,
    };
});

afterEach(() => {
    size.width = 640;
});

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const moment = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });
const timeAxis: ChartTimeAxis = {
    tick: (at) => day.format(new Date(at)),
    point: (at) => moment.format(new Date(at)),
};

function Results({ data, kind = 'area' }: Readonly<{ data: readonly ChartPoint[]; kind?: ChartKind }>) {
    return (
        <ChartCard
            kind={kind}
            title="Potassium"
            data={data}
            xKey="when"
            series={[{ key: 'value', label: 'Result' }]}
            summary="Invented results."
            timeAxis={timeAxis}
        />
    );
}

function ticks(container: HTMLElement) {
    return [...container.querySelectorAll('.recharts-xAxis-tick-labels .recharts-cartesian-axis-tick-label')].map(
        (tick) => ({
            label: tick.textContent,
            x: Number(tick.querySelector('text')?.getAttribute('x')),
        }),
    );
}

const at = (date: string, value: number) => ({ when: `${date}Z`, value });

// Four results on the morning of 17 December, then one on each of four later days.
const repeated = [
    at('2026-12-10T08:00:00', 4.1),
    at('2026-12-17T06:00:00', 4.4),
    at('2026-12-17T07:30:00', 4.9),
    at('2026-12-17T09:00:00', 5.2),
    at('2026-12-17T11:00:00', 4.8),
    at('2026-12-18T08:00:00', 4.5),
    at('2026-12-19T08:00:00', 4.3),
    at('2026-12-20T08:00:00', 4.2),
];

describe('ChartCard on a time axis', () => {
    it('writes a day once however many points fall on it', () => {
        const { container } = render(<Results data={repeated} />);
        expect(ticks(container).map((tick) => tick.label)).toEqual(['10 Dec', '17 Dec', '18 Dec', '19 Dec', '20 Dec']);
    });

    it('places each point at its time, so a week takes more width than a day', () => {
        const { container } = render(<Results data={repeated} />);
        const [tenth, seventeenth, eighteenth] = ticks(container);
        const week = (seventeenth?.x ?? 0) - (tenth?.x ?? 0);
        const oneDay = (eighteenth?.x ?? 0) - (seventeenth?.x ?? 0);
        expect(week).toBeGreaterThan(5 * oneDay);
    });

    it('keeps the first and the last day of a sparse series', () => {
        const sparse = [at('2025-03-12T09:00:00', 4.0), at('2026-12-20T08:00:00', 4.6)];
        const { container } = render(<Results data={sparse} />);
        expect(ticks(container).map((tick) => tick.label)).toEqual(['12 Mar', '20 Dec']);
    });

    it('writes one tick when every point falls on one day', () => {
        const { container } = render(<Results data={repeated.slice(1, 5)} />);
        expect(ticks(container).map((tick) => tick.label)).toEqual(['17 Dec']);
    });

    it('thins the days to fit a narrow plot and keeps the first and the last', () => {
        const daily = Array.from({ length: 30 }, (_, index) =>
            at(`2026-11-${String(index + 1).padStart(2, '0')}T08:00:00`, 4 + (index % 5) / 10),
        );
        size.width = 320;
        const { container } = render(<Results data={daily} />);
        const narrow = ticks(container);
        expect(narrow.length).toBeLessThan(30);
        expect(narrow.length).toBeGreaterThan(2);
        expect(narrow.at(0)?.label).toBe('1 Nov');
        expect(narrow.at(-1)?.label).toBe('30 Nov');
        expect(new Set(narrow.map((tick) => tick.label)).size).toBe(narrow.length);
        const gaps = narrow.slice(1).map((tick, index) => tick.x - (narrow[index]?.x ?? 0));
        expect(Math.min(...gaps)).toBeGreaterThanOrEqual(40);
    });

    it('draws more days on a wide plot than on a narrow one', () => {
        const daily = Array.from({ length: 30 }, (_, index) =>
            at(`2026-11-${String(index + 1).padStart(2, '0')}T08:00:00`, 4),
        );
        size.width = 320;
        const narrow = ticks(render(<Results data={daily} />).container).length;
        size.width = 1200;
        const wide = ticks(render(<Results data={daily} />).container).length;
        expect(wide).toBeGreaterThan(narrow);
    });

    it('keeps the first and the last label inside the card', () => {
        const drawn = ticks(render(<Results data={repeated} />).container);
        expect(drawn.at(0)?.x).toBeGreaterThanOrEqual(21);
        expect(drawn.at(-1)?.x).toBeLessThanOrEqual(640 - 21);
    });

    it('writes a time axis label in the muted ink', () => {
        const { container } = render(<Results data={repeated} />);
        const labels = [...container.querySelectorAll('.recharts-xAxis-tick-labels text')];
        expect(labels.length).toBe(5);
        for (const label of labels) expect(label.getAttribute('fill')).toBe('var(--muted-foreground)');
    });

    it('names the point moment in the tooltip', () => {
        const { container } = render(<Results data={repeated} />);
        const tooltip = container.querySelector('.recharts-tooltip-wrapper');
        expect(tooltip?.textContent).toContain('17 Dec 2026, 06:00');
    });

    it('writes each day once under stacked bars', () => {
        const { container } = render(<Results data={repeated} kind="stacked-bars" />);
        expect(ticks(container).map((tick) => tick.label)).toEqual(['10 Dec', '17 Dec', '18 Dec', '19 Dec', '20 Dec']);
    });

    it('refuses a point without an instant', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => render(<Results data={[at('2026-12-17T06:00:00', 4), { when: 'soon', value: 4 }]} />)).toThrow(
            /point 1 has no ISO 8601 instant/,
        );
    });
});
