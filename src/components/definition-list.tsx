// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

/** One fact: what it is and its value. */
export type Definition = { id: string; label: string; value: ReactNode; aside?: ReactNode };

/** Facts as rows of label and value, the shape of a record's details, a health card and About. */
export function DefinitionList({ items }: Readonly<{ items: readonly Definition[] }>) {
    return (
        <dl className="flex flex-col text-sm">
            {items.map((item) => (
                <div key={item.id} className="flex items-baseline gap-3 border-b py-2.5 last:border-b-0">
                    <dt className="w-2/5 shrink-0 text-muted-foreground">{item.label}</dt>
                    <dd className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{item.value}</dd>
                    {item.aside ? <dd className="shrink-0">{item.aside}</dd> : null}
                </div>
            ))}
        </dl>
    );
}
