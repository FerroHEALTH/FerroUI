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
        </>
    );
}
