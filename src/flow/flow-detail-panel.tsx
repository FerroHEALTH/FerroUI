// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

/**
 * The details of the picked node, beside the graph: its kind in small capitals, its title, its id
 * and whatever the console puts below (its facts, a note, a link to act on it).
 */
export function FlowDetailPanel({
    kind,
    title,
    id,
    children,
}: Readonly<{ kind: string; title: string; id?: string; children?: ReactNode }>) {
    return (
        <aside aria-label={title} className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
            <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{kind}</span>
                <h2 className="text-lg font-semibold">{title}</h2>
                {id ? <code className="text-xs text-muted-foreground">{id}</code> : null}
            </div>
            {children}
        </aside>
    );
}
