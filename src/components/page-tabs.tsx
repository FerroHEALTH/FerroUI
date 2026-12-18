// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AppLink } from '@/components/link';
import { Badge } from '@/components/ui/badge';
import { tabsListVariants } from '@/components/ui/tabs';

/** A view of a record that is its own page, such as a person's identifiers, records and history. */
export type PageTab = { title: string; href: string; isActive?: boolean; count?: number | string };

/**
 * The tabs of a detail page whose views are pages of their own: links drawn as shadcn's tabs, the
 * current one marked with `aria-current`. Tabs inside one page use `Tabs` instead.
 */
export function PageTabs({ label, tabs }: Readonly<{ label: string; tabs: readonly PageTab[] }>) {
    return (
        <nav aria-label={label} className="max-w-full overflow-x-auto">
            <ul className={tabsListVariants({ className: 'h-9' })}>
                {tabs.map((tab) => (
                    <li key={tab.href} className="h-full">
                        <AppLink
                            href={tab.href}
                            aria-current={tab.isActive ? 'page' : undefined}
                            className="inline-flex h-full items-center gap-1.5 rounded-md border border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30"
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
