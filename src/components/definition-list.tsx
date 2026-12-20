// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Fragment, type ReactNode } from 'react';

import { cn } from 'cn';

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

/**
 * Facts as rows of label and value, the shape of a record's details, a health card and About.
 *
 * Below 28 rem of its own width the list draws an aside under its value, so the value keeps its column.
 */
export function DefinitionList({ items }: Readonly<{ items: readonly Definition[] }>) {
    return (
        <dl className="@container/definitions flex flex-col text-sm">
            {items.map((item) => (
                <div
                    key={item.id}
                    className={cn(
                        'grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-x-3 gap-y-1 border-b py-2.5 last:border-b-0 @md/definitions:flex',
                        item.aside ? 'grid-rows-[auto_1fr]' : null,
                    )}
                >
                    <dt
                        className={cn(
                            'min-w-0 text-muted-foreground [overflow-wrap:anywhere] @md/definitions:w-2/5 @md/definitions:shrink-0',
                            item.aside ? 'row-span-2' : null,
                        )}
                    >
                        <KeyText text={item.label} />
                    </dt>
                    <dd className="min-w-0 font-medium [overflow-wrap:anywhere] @md/definitions:flex-1">
                        {item.value}
                    </dd>
                    {item.aside ? (
                        <dd className="col-start-2 justify-self-start @md/definitions:shrink-0">{item.aside}</dd>
                    ) : null}
                </div>
            ))}
        </dl>
    );
}
