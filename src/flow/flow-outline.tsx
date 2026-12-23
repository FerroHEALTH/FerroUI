// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Node } from '@xyflow/react';
import { ChevronRightIcon } from 'lucide-react';
import { cn } from 'cn';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';

import { isScenery } from '@/flow/layout';

/** One item of the outline: a node's id, its name and what it holds. */
export type OutlineItem = { id: string; label: string; children: OutlineItem[] };

// Reading order of a left-to-right graph: by column, then top to bottom.
function byPlace(a: Node, b: Node) {
    return a.position.x - b.position.x || a.position.y - b.position.y;
}

/** The outline of laid-out nodes: the same items as the graph, containers holding their nodes. */
export function outlineFrom(nodes: readonly Node[]): OutlineItem[] {
    const children = new Map<string | undefined, Node[]>();
    for (const node of nodes.filter((each) => !isScenery(each))) {
        const siblings = children.get(node.parentId) ?? [];
        siblings.push(node);
        children.set(node.parentId, siblings);
    }
    const build = (parent: string | undefined): OutlineItem[] =>
        (children.get(parent) ?? []).toSorted(byPlace).map((node) => ({
            id: node.id,
            label: node.ariaLabel ?? node.id,
            children: build(node.id),
        }));
    return build(undefined);
}

type Row = { item: OutlineItem; level: number; parent?: string };

function visibleRows(items: readonly OutlineItem[], collapsed: ReadonlySet<string>, level = 1, parent?: string): Row[] {
    return items.flatMap((item) => [
        { item, level, parent },
        ...(collapsed.has(item.id) ? [] : visibleRows(item.children, collapsed, level + 1, item.id)),
    ]);
}

/**
 * The flow as a tree (the WAI-ARIA tree view pattern): its text alternative beside the graph and
 * the only view on a narrow screen. Arrow keys move, Right and Left open and close a container,
 * Home and End jump, Enter or Space selects.
 */
export function FlowOutline({
    label,
    items,
    selected,
    onSelect,
}: Readonly<{
    label: string;
    items: readonly OutlineItem[];
    selected?: string | null;
    onSelect?: (id: string) => void;
}>) {
    const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
    const [active, setActive] = useState<string | undefined>(selected ?? undefined);
    const tree = useRef<HTMLUListElement>(null);
    const rows = useMemo(() => visibleRows(items, collapsed), [items, collapsed]);
    const current = rows.find((row) => row.item.id === active) ?? rows[0];

    const focus = (id: string | undefined) => {
        if (id === undefined) return;
        setActive(id);
        tree.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
    };
    const toggle = (id: string, open: boolean) =>
        setCollapsed((was) => {
            const next = new Set(was);
            if (open) next.delete(id);
            else next.add(id);
            return next;
        });

    const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
        if (!current) return;
        const index = rows.indexOf(current);
        const { item, parent } = current;
        const open = item.children.length > 0 && !collapsed.has(item.id);
        const moves: Record<string, () => void> = {
            ArrowDown: () => focus(rows[index + 1]?.item.id),
            ArrowUp: () => focus(rows[index - 1]?.item.id),
            Home: () => focus(rows[0]?.item.id),
            End: () => focus(rows.at(-1)?.item.id),
            ArrowRight: () => {
                if (item.children.length === 0) return;
                if (open) focus(item.children[0]?.id);
                else toggle(item.id, true);
            },
            ArrowLeft: () => {
                if (open) toggle(item.id, false);
                else focus(parent);
            },
            Enter: () => onSelect?.(item.id),
            ' ': () => onSelect?.(item.id),
        };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        move();
    };

    return (
        <ul ref={tree} role="tree" aria-label={label} className="flex flex-col py-1 text-sm">
            {rows.map(({ item, level }) => {
                const group = item.children.length > 0;
                return (
                    <li
                        key={item.id}
                        role="treeitem"
                        data-id={item.id}
                        aria-level={level}
                        aria-expanded={group ? !collapsed.has(item.id) : undefined}
                        aria-selected={item.id === selected}
                        tabIndex={item.id === current?.item.id ? 0 : -1}
                        onKeyDown={onKeyDown}
                        onClick={() => {
                            setActive(item.id);
                            onSelect?.(item.id);
                        }}
                        onFocus={() => setActive(item.id)}
                        className={cn(
                            'flex min-h-9 cursor-default items-start gap-1 rounded-md pr-2 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-accent aria-selected:text-accent-foreground',
                        )}
                        style={{ paddingLeft: `${(level - 1) * 20 + 4}px` }}
                    >
                        {group ? (
                            <ChevronRightIcon
                                aria-hidden="true"
                                className={cn(
                                    'mt-2.5 size-4 shrink-0 transition-transform',
                                    !collapsed.has(item.id) && 'rotate-90',
                                )}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    toggle(item.id, collapsed.has(item.id));
                                }}
                            />
                        ) : (
                            <span aria-hidden="true" className="mt-2.5 size-4 shrink-0" />
                        )}
                        <span className="min-w-0 py-2 wrap-anywhere">{item.label}</span>
                    </li>
                );
            })}
        </ul>
    );
}
