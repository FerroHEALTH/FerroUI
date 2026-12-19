// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen, within } from '@testing-library/react';
import { cloneElement, type ComponentProps, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ChartCard } from './chart-card';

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
