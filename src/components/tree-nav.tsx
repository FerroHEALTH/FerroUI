// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useId, useState, type KeyboardEvent, type MouseEvent } from 'react';

import { AppLink } from '@/components/link';

/**
 * One visible row of the tree, in document order: its depth from 0, `open` on a node with
 * children (absent on a leaf), `current` on the page the reader is on, and an optional count.
 */
export type TreeRow = {
    id: string;
    label: string;
    href: string;
    depth: number;
    open?: boolean;
    current?: boolean;
    count?: number | string;
};

type Placed = TreeRow & { parent: number | undefined; setSize: number; position: number };

// The parent of a row is the nearest row above it one level up; its siblings share that parent.
function place(rows: readonly TreeRow[]): Placed[] {
    const parents = rows.map((row, index) => {
        for (let above = index - 1; above >= 0; above -= 1) {
            if ((rows[above]?.depth ?? 0) < row.depth) return above;
        }
        return undefined;
    });
    return rows.map((row, index) => {
        const siblings = rows.flatMap((other, at) =>
            parents[at] === parents[index] && other.depth === row.depth ? [at] : [],
        );
        return { ...row, parent: parents[index], setSize: siblings.length, position: siblings.indexOf(index) + 1 };
    });
}

/**
 * A tree of links after the WAI-ARIA Authoring Practices' navigation treeview: one tab stop, Up
 * and Down to move, Right to open or enter, Left to close or reach the parent, Home, End, a
 * letter to jump, and Enter to follow the link. Opening and closing call `onToggle`, and the
 * console sends the rows that are visible then. A name longer than its row wraps, so names that
 * start alike still read apart, with the toggle and the count beside its first line.
 */
export function TreeNav({
    label,
    rows,
    onToggle,
}: Readonly<{ label: string; rows: readonly TreeRow[]; onToggle: (id: string) => void }>) {
    const uid = useId();
    const placed = place(rows);
    const [active, setActive] = useState<string | undefined>(undefined);
    const focusable = placed.some((row) => row.id === active)
        ? active
        : (placed.find((row) => row.current) ?? placed[0])?.id;
    const itemId = (id: string) => `${uid}-${id}`;

    function focus(index: number) {
        const row = placed[index];
        if (!row) return;
        setActive(row.id);
        document.getElementById(itemId(row.id))?.focus();
    }

    function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
        const target = event.target instanceof HTMLElement ? event.target.id : '';
        const index = placed.findIndex((row) => itemId(row.id) === target);
        const row = placed[index];
        if (!row) return;
        const key = event.key;
        if (key === 'ArrowDown') focus(index + 1);
        else if (key === 'ArrowUp') focus(index - 1);
        else if (key === 'Home') focus(0);
        else if (key === 'End') focus(placed.length - 1);
        else if (key === 'ArrowRight') {
            if (row.open === false) onToggle(row.id);
            else if (row.open === true && (placed[index + 1]?.depth ?? -1) > row.depth) focus(index + 1);
        } else if (key === 'ArrowLeft') {
            if (row.open === true) onToggle(row.id);
            else if (row.parent !== undefined) focus(row.parent);
        } else if (key.length === 1 && /\S/u.test(key) && !event.altKey && !event.ctrlKey && !event.metaKey) {
            const letter = key.toLocaleLowerCase();
            const order = [...placed.slice(index + 1), ...placed.slice(0, index)];
            const next = order.find((other) => other.label.toLocaleLowerCase().startsWith(letter));
            if (!next) return;
            focus(placed.indexOf(next));
        } else return;
        event.preventDefault();
    }

    function toggle(event: MouseEvent<HTMLSpanElement>, id: string) {
        event.preventDefault();
        event.stopPropagation();
        onToggle(id);
    }

    return (
        <ul role="tree" aria-label={label} onKeyDown={onKeyDown} className="flex flex-col gap-0.5">
            {placed.map((row) => (
                <li key={row.id} role="none">
                    <AppLink
                        id={itemId(row.id)}
                        href={row.href}
                        role="treeitem"
                        tabIndex={row.id === focusable ? 0 : -1}
                        aria-level={row.depth + 1}
                        aria-expanded={row.open}
                        aria-setsize={row.setSize}
                        aria-posinset={row.position}
                        aria-current={row.current ? 'page' : undefined}
                        style={{ paddingLeft: `${8 + row.depth * 12}px` }}
                        className="flex min-h-[30px] items-start gap-1.5 rounded-md py-[5px] pr-2 text-sm outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:font-medium"
                    >
                        <span
                            aria-hidden="true"
                            className="flex h-5 w-4 shrink-0 items-center justify-center text-muted-foreground"
                            onClick={row.open === undefined ? undefined : (event) => toggle(event, row.id)}
                        >
                            {row.open === undefined ? null : row.open ? (
                                <ChevronDownIcon className="size-3.5" />
                            ) : (
                                <ChevronRightIcon className="size-3.5" />
                            )}
                        </span>
                        <span className="min-w-0 wrap-anywhere">{row.label}</span>
                        {row.count === undefined ? null : (
                            <span className="ml-auto shrink-0 text-xs/5 text-muted-foreground tabular-nums">
                                {row.count}
                            </span>
                        )}
                    </AppLink>
                </li>
            ))}
        </ul>
    );
}
