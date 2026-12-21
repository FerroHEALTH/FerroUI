// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';

import { AppLink } from '@/components/link';
import { Badge } from '@/components/ui/badge';
import { tabsListVariants } from '@/components/ui/tabs';

/** A view of a record that is its own page, such as a person's identifiers, records and history. */
export type PageTab = { title: string; href: string; isActive?: boolean; count?: number | string };

type More = { start: boolean; end: boolean };

// The width in pixels of the fade at an edge where more tabs lie; the current tab scrolls clear of it.
const fade = 24;

/** Whether more tabs lie past the start and past the end of the row, kept as the row scrolls or resizes. */
function useMore(ref: RefObject<HTMLElement | null>): More {
    const [more, setMore] = useState<More>({ start: false, end: false });
    useLayoutEffect(() => {
        const row = ref.current;
        if (!row) return;
        const measure = () => {
            const scrolled = row.scrollLeft;
            const start = scrolled > 0;
            const end = scrolled + row.clientWidth < row.scrollWidth - 1;
            setMore((current) => (current.start === start && current.end === end ? current : { start, end }));
        };
        measure();
        row.addEventListener('scroll', measure, { passive: true });
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        if (row.firstElementChild) observer.observe(row.firstElementChild);
        return () => {
            row.removeEventListener('scroll', measure);
            observer.disconnect();
        };
    }, [ref]);
    return more;
}

/** The mask that fades the edges where more tabs lie, or none when every tab shows. */
function edgeFade({ start, end }: More): CSSProperties | undefined {
    if (!start && !end) return undefined;
    const image = `linear-gradient(to right, ${start ? 'transparent' : 'black'}, black ${fade}px, black calc(100% - ${fade}px), ${end ? 'transparent' : 'black'})`;
    return { maskImage: image };
}

/**
 * The tabs of a detail page whose views are pages of their own: links drawn as shadcn's tabs, the
 * current one marked with `aria-current`. On a phone they keep one row that scrolls inside its own
 * width, with the current tab scrolled into view and a fade at each edge where more tabs lie; from
 * `sm` up they wrap onto further rows. Tabs inside one page use `Tabs` instead.
 */
export function PageTabs({ label, tabs }: Readonly<{ label: string; tabs: readonly PageTab[] }>) {
    const row = useRef<HTMLElement>(null);
    const more = useMore(row);
    const current = tabs.find((tab) => tab.isActive)?.href;
    useLayoutEffect(() => {
        if (current === undefined) return;
        const nav = row.current;
        const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement;
        if (!nav || !tab) return;
        const box = tab.getBoundingClientRect();
        const left = box.left - nav.getBoundingClientRect().left + nav.scrollLeft;
        const right = left + box.width;
        if (left < nav.scrollLeft + fade) nav.scrollLeft = Math.floor(left - fade);
        else if (right > nav.scrollLeft + nav.clientWidth - fade)
            nav.scrollLeft = Math.ceil(right - nav.clientWidth + fade);
    }, [current]);
    return (
        <nav
            ref={row}
            aria-label={label}
            style={edgeFade(more)}
            className="max-w-full min-w-0 overflow-x-auto sm:overflow-x-visible"
        >
            <ul className={tabsListVariants({ className: 'h-auto min-h-9 gap-0.5 sm:flex-wrap sm:justify-start' })}>
                {tabs.map((tab) => (
                    <li key={tab.href} className="h-7.5 shrink-0">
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
