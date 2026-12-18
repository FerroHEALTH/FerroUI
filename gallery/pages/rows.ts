// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Tone } from '@/components/status-badge';

/** An invented row of a list: no name, identifier or value in it belongs to anyone. */
export type DemoRow = { id: string; name: string; state: string; tone: Tone; updated: string };

const states: [string, Tone][] = [
    ['Active', 'ok'],
    ['Overdue', 'warn'],
    ['Failed', 'bad'],
    ['Running', 'info'],
    ['Draft', 'neutral'],
];

/** The rows of one page of an invented list of 312 rows. */
export function demoRows(pageIndex: number, pageSize: number, total = 312): DemoRow[] {
    const first = pageIndex * pageSize;
    return Array.from({ length: Math.max(0, Math.min(pageSize, total - first)) }, (_, offset) => {
        const n = first + offset + 1;
        const [state, tone] = states[n % states.length] ?? ['Draft', 'neutral'];
        return {
            id: `row-${n}`,
            name: `Sample work plan ${n}`,
            state,
            tone,
            updated: `2026-12-${String((n % 28) + 1).padStart(2, '0')}`,
        };
    });
}
