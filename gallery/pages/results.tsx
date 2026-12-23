// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ChartCard } from '@/components/chart-card';
import { PageHeader } from '@/components/page-header';
import { useFormat } from '@/i18n';

// Invented potassium results: one a week through November, then four on the morning of 17 December.
const results = [
    ['2026-11-02T08:10:00Z', 4.1],
    ['2026-11-09T08:05:00Z', 4.3],
    ['2026-11-16T08:20:00Z', 4.0],
    ['2026-11-23T08:00:00Z', 4.4],
    ['2026-11-30T08:15:00Z', 4.6],
    ['2026-12-07T08:10:00Z', 4.8],
    ['2026-12-14T08:00:00Z', 5.1],
    ['2026-12-17T06:00:00Z', 5.6],
    ['2026-12-17T07:30:00Z', 5.4],
    ['2026-12-17T09:00:00Z', 5.0],
    ['2026-12-17T11:00:00Z', 4.7],
    ['2026-12-18T08:00:00Z', 4.5],
    ['2026-12-20T08:00:00Z', 4.3],
] as const;
const data = results.map(([when, value]) => ({ when, value }));

// Invented results of a second analyte as their laboratory stated them: under the lowest value it
// measures, with the decimals it reports, and very small.
const stated = [
    { when: '2026-12-01T08:00:00Z', value: 5, text: '< 5.0 mg/L' },
    { when: '2026-12-08T08:00:00Z', value: 12, text: '12.0 mg/L' },
    { when: '2026-12-15T08:00:00Z', value: 7.25, text: '7.25 mg/L' },
];
const traces = [
    { when: '2026-12-01T08:00:00Z', value: 0.0004 },
    { when: '2026-12-08T08:00:00Z', value: 0.0000001 },
    { when: '2026-12-15T08:00:00Z', value: 0.00125 },
];

/** A record's laboratory results after EHR-Results: one analyte over time on a time axis, with its normal range as a band. */
export function ResultsExample() {
    const { dayMonth, moment } = useFormat();
    return (
        <>
            <PageHeader title="Potassium" avatar="JS" description="mmol/L · 13 results" />
            <ChartCard
                title="Results over time"
                data={data}
                xKey="when"
                series={[{ key: 'value', label: 'Potassium (mmol/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                referenceRange={{ from: 3.5, to: 5, label: 'Normal range (3.5 to 5.0)' }}
                summary="13 results from 2 Nov to 20 Dec 2026, four of them on 17 Dec; three above the 3.5 to 5.0 mmol/L range, the latest 4.3 mmol/L inside it."
            />
            <ChartCard
                title="Results as the laboratory stated them"
                data={stated}
                xKey="when"
                series={[{ key: 'value', label: 'C-reactive protein' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                pointText={({ point }) => String(point.text)}
                summary="Three results from 1 to 15 Dec 2026: under 5.0, 12.0 and 7.25 mg/L."
            />
            <ChartCard
                title="Very small results"
                data={traces}
                xKey="when"
                series={[{ key: 'value', label: 'Tracer (mg/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                summary="Three results from 1 to 15 Dec 2026: 0.0004, 0.0000001 and 0.00125 mg/L."
            />
        </>
    );
}
