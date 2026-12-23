// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Tone } from '@/components/status-badge';

/** An invented person of a list: no name, date or identifier in it belongs to anyone. */
export type DemoRow = {
    id: string;
    name: string;
    born: string;
    sex: string;
    records: number;
    sources: string;
    state: string;
    tone: Tone;
    updated: string;
};

const names = ['Jordan Sample', 'Tim Dummy', 'Eva Specimen', 'Max Mock', 'Sam Proef', 'Lotte Voorbeeld', 'Noor Test'];
const states: [string, Tone][] = [
    ['Active', 'ok'],
    ['Needs review', 'warn'],
    ['Failed', 'bad'],
    ['Merged', 'info'],
    ['Inactive', 'neutral'],
];
// A person registered here with no outside source has none, so a phone line opens on its state.
const sources = [
    'Regional hospital EHR · Laboratory · GP network',
    'GP network',
    'Pharmacy · GP network',
    'Laboratory',
    '',
];

/** The rows of one page of an invented list of 312 persons. */
export function demoRows(pageIndex: number, pageSize: number, total = 312): DemoRow[] {
    const first = pageIndex * pageSize;
    return Array.from({ length: Math.max(0, Math.min(pageSize, total - first)) }, (_, offset) => {
        const n = first + offset + 1;
        const [state, tone] = states[n % states.length] ?? ['Inactive', 'neutral'];
        return {
            id: `0193f2${String(n).padStart(2, '0')}-7c1e`,
            name: `${names[n % names.length] ?? 'Jordan Sample'} ${n}`,
            born: `${(n % 28) + 1} Jan ${1940 + (n % 70)}`,
            sex: n % 2 === 0 ? 'Female' : 'Male',
            records: (n % 4) + 1,
            sources: sources[n % sources.length] ?? 'GP network',
            state,
            tone,
            updated: `${(n % 23) + 1} h ago`,
        };
    });
}
