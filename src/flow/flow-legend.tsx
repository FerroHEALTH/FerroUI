// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { StatusBadge, type Tone } from '@/components/status-badge';

/** One entry of the legend: a tone and the word it stands for in this flow. */
export type LegendEntry = { tone: Tone; word: string };

/** What the states of a flow mean, each a badge as the nodes draw it. */
export function FlowLegend({ label, entries }: Readonly<{ label: string; entries: readonly LegendEntry[] }>) {
    return (
        <ul aria-label={label} className="flex flex-wrap gap-2 rounded-md border bg-card p-1.5">
            {entries.map((entry) => (
                <li key={entry.word}>
                    <StatusBadge tone={entry.tone}>{entry.word}</StatusBadge>
                </li>
            ))}
        </ul>
    );
}
