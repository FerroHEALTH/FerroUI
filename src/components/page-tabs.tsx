// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useRef } from 'react';

import { AppLink } from '@/components/link';
import { Badge } from '@/components/ui/badge';
import { tabsListVariants } from '@/components/ui/tabs';
import { useScrollRow } from '@/hooks/use-scroll-row';

/** A view of a record that is its own page, such as a person's identifiers, records and history. */
export type PageTab = { title: string; href: string; isActive?: boolean; count?: number | string };

/**
 * The tabs of a detail page whose views are pages of their own: links drawn as shadcn's tabs, the
 * current one marked with `aria-current`. On a phone they keep one row that scrolls inside its own
 * width, with the current tab scrolled into view and a fade at each edge where more tabs lie; from
 * `sm` up they wrap onto further rows. Tabs inside one page use `Tabs` instead.
 */
export function PageTabs({ label, tabs }: Readonly<{ label: string; tabs: readonly PageTab[] }>) {
    const row = useRef<HTMLElement>(null);
    const fades = useScrollRow(row, 'li:has([aria-current="page"])');
    return (
        <nav
            ref={row}
            aria-label={label}
            style={fades}
            className="max-w-full min-w-0 overflow-x-auto sm:overflow-x-visible"
        >
            <ul className={tabsListVariants({ className: 'h-auto min-h-9 gap-0.5 sm:flex-wrap sm:justify-start' })}>
                {tabs.map((tab) => (
                    <li key={tab.href} className="h-7.5 shrink-0">
                        <AppLink
                            href={tab.href}
                            aria-current={tab.isActive ? 'page' : undefined}
                            className="inline-flex h-full items-center gap-1.5 rounded-md border border-transparent px-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30"
                        >
                            {tab.title}
                            {tab.count === undefined ? null : <Badge variant="secondary">{tab.count}</Badge>}
                        </AppLink>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
