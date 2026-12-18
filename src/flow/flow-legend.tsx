// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Tone } from '@/components/status-badge';
import { StateLine } from '@/flow/state-line';

/** One entry of the legend: the word for a state and its tone; with no tone, planned or not reached. */
export type LegendEntry = { tone?: Tone; word: string };

/** What the states of a flow mean, each with the mark the nodes draw for it. */
export function FlowLegend({ label, entries }: Readonly<{ label: string; entries: readonly LegendEntry[] }>) {
    return (
        <ul aria-label={label} className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            {entries.map((entry) => (
                <li key={entry.word}>
                    <StateLine tone={entry.tone} className="text-muted-foreground">
                        {entry.word}
                    </StateLine>
                </li>
            ))}
        </ul>
    );
}
