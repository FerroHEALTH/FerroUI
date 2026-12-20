// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Fragment, type ReactNode } from 'react';

/** One fact: what it is and its value. */
export type Definition = { id: string; label: string; value: ReactNode; aside?: ReactNode };

// NOTE: no specification governs this: our own design, the break print gives a long address.
// A line ends before the separator, so each part of a key stays whole.
const breakPoint = /[._]|(?<!\/)\/(?!\/)/g;

/**
 * Draws a key or a path that may wrap before each dot, underscore and single slash.
 *
 * Text with a space wraps at its spaces and is drawn as written.
 */
export function KeyText({ text }: Readonly<{ text: string }>) {
    if (/\s/.test(text)) return text;
    const starts = [0, ...Array.from(text.matchAll(breakPoint), (match) => match.index).filter((at) => at > 0)];
    return starts.map((start, index) => (
        <Fragment key={start}>
            {start > 0 ? <wbr /> : null}
            {text.slice(start, starts[index + 1])}
        </Fragment>
    ));
}

/** Facts as rows of label and value, the shape of a record's details, a health card and About. */
export function DefinitionList({ items }: Readonly<{ items: readonly Definition[] }>) {
    return (
        <dl className="flex flex-col text-sm">
            {items.map((item) => (
                <div key={item.id} className="flex items-baseline gap-3 border-b py-2.5 last:border-b-0">
                    <dt className="w-2/5 min-w-0 shrink-0 text-muted-foreground [overflow-wrap:anywhere]">
                        <KeyText text={item.label} />
                    </dt>
                    <dd className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{item.value}</dd>
                    {item.aside ? <dd className="shrink-0">{item.aside}</dd> : null}
                </div>
            ))}
        </dl>
    );
}
