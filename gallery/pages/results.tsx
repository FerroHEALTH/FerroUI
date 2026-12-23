// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ChartCard } from '@/components/chart-card';
import { PageHeader } from '@/components/page-header';
import { useFormat, useLocale } from '@/i18n';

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
// Invented sodium results: one, then nothing for three weeks, then six on 30 November.
const dense = [
    ['2026-11-09T08:00:00Z', 139],
    ['2026-11-30T06:00:00Z', 128],
    ['2026-11-30T08:30:00Z', 130],
    ['2026-11-30T11:00:00Z', 129],
    ['2026-11-30T14:00:00Z', 133],
    ['2026-11-30T18:00:00Z', 134],
    ['2026-11-30T22:00:00Z', 136],
].map(([when, value]) => ({ when: String(when), value: Number(value) }));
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
    const locale = useLocale();
    const oneDecimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 });
    return (
        <>
            <PageHeader title="Potassium" avatar="JS" description="mmol/L · 13 results" />
            <ChartCard
                title="Results over time"
                kind="line"
                valueText={(value) => oneDecimal.format(value)}
                data={data}
                xKey="when"
                series={[{ key: 'value', label: 'Potassium (mmol/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                referenceRange={{ from: 3.5, to: 5, label: 'Normal range (3.5 to 5.0)' }}
                summary="13 results from 2 Nov to 20 Dec 2026, four of them on 17 Dec; three above the 3.5 to 5.0 mmol/L range, the latest 4.3 mmol/L inside it."
            />
            <ChartCard
                title="Six results in one day"
                kind="line"
                data={dense}
                xKey="when"
                series={[{ key: 'value', label: 'Sodium (mmol/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                referenceRange={{ from: 135, to: 145, label: 'Normal range (135 to 145)' }}
                summary="Seven results from 9 to 30 Nov 2026, six of them on 30 Nov; five under the 135 to 145 mmol/L range, the latest 136 mmol/L inside it."
            />
            <ChartCard
                title="One result"
                kind="line"
                data={dense.slice(0, 1)}
                xKey="when"
                series={[{ key: 'value', label: 'Sodium (mmol/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                summary="One result on 9 Nov 2026: 139 mmol/L."
            />
            <ChartCard
                title="Results as the laboratory stated them"
                kind="line"
                data={stated}
                xKey="when"
                series={[{ key: 'value', label: 'C-reactive protein' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                pointText={({ point }) => String(point.text)}
                summary="Three results from 1 to 15 Dec 2026: under 5.0, 12.0 and 7.25 mg/L."
            />
            <ChartCard
                title="Very small results"
                kind="line"
                data={traces}
                xKey="when"
                series={[{ key: 'value', label: 'Tracer (mg/L)' }]}
                timeAxis={{ tick: dayMonth, point: moment }}
                summary="Three results from 1 to 15 Dec 2026: 0.0004, 0.0000001 and 0.00125 mg/L."
            />
        </>
    );
}
