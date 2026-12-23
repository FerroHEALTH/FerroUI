// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { ChevronRightIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { AppLink } from '@/components/link';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
} from '@/components/ui/sidebar';

/** A page under a sidebar item. */
export type NavSubItem = { title: string; href: string; count?: number | string; isActive?: boolean };

/**
 * A page in the sidebar, or an item that opens to the pages under it. The item with the active page
 * opens by itself; `defaultOpen` opens another one at first.
 */
export type NavItem = {
    title: string;
    icon?: ReactNode;
    count?: number | string;
    isActive?: boolean;
} & ({ href: string; items?: undefined } | { href?: undefined; items: NavSubItem[]; defaultOpen?: boolean });

/** A labelled group of sidebar items. */
export type NavGroup = { label?: string; items: NavItem[] };

function Count({ value }: Readonly<{ value: number | string | undefined }>) {
    return value === undefined ? null : (
        <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">{value}</span>
    );
}

/**
 * An item with pages under it. It opens when the page in view becomes one of its pages, on every
 * visit, and is the reader's to open and close in between: one closed by hand stays closed until
 * they go to another page in it.
 */
function Parent({ item }: Readonly<{ item: NavItem & { items: NavSubItem[]; defaultOpen?: boolean } }>) {
    // The page of this item in view: its address, or the item itself where it names none of its pages.
    const active = item.items.find((page) => page.isActive)?.href ?? (item.isActive ? item.title : null);
    const [open, setOpen] = useState(active !== null || (item.defaultOpen ?? false));
    const [seen, setSeen] = useState(active);
    if (active !== seen) {
        setSeen(active);
        if (active !== null) setOpen(true);
    }
    return (
        <Collapsible open={open} onOpenChange={setOpen} className="group/collapsible" render={<SidebarMenuItem />}>
            <CollapsibleTrigger render={<SidebarMenuButton tooltip={item.title} />}>
                {item.icon}
                <span>{item.title}</span>
                <Count value={item.count} />
                <ChevronRightIcon
                    aria-hidden="true"
                    className={`${item.count === undefined ? 'ml-auto ' : ''}text-muted-foreground transition-transform duration-200 group-data-open/collapsible:rotate-90`}
                />
            </CollapsibleTrigger>
            <CollapsibleContent>
                <SidebarMenuSub>
                    {item.items.map((page) => (
                        <SidebarMenuSubItem key={page.href}>
                            <SidebarMenuSubButton
                                isActive={page.isActive}
                                render={<AppLink href={page.href} aria-current={page.isActive ? 'page' : undefined} />}
                            >
                                <span className="min-w-0 truncate">{page.title}</span>
                                <Count value={page.count} />
                            </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                    ))}
                </SidebarMenuSub>
            </CollapsibleContent>
        </Collapsible>
    );
}

/** The product's groups of pages in the sidebar, from shadcn's sidebar-07 block, with counts and sub-items. */
export function NavMain({ groups }: Readonly<{ groups: readonly NavGroup[] }>) {
    return groups.map((group, index) => (
        <SidebarGroup key={group.label ?? `group-${index}`}>
            {group.label ? <SidebarGroupLabel>{group.label}</SidebarGroupLabel> : null}
            <SidebarMenu>
                {group.items.map((item) =>
                    item.items ? (
                        <Parent key={item.title} item={item} />
                    ) : (
                        <SidebarMenuItem key={item.href}>
                            <SidebarMenuButton
                                tooltip={item.title}
                                isActive={item.isActive}
                                render={<AppLink href={item.href} aria-current={item.isActive ? 'page' : undefined} />}
                            >
                                {item.icon}
                                <span>{item.title}</span>
                                <Count value={item.count} />
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ),
                )}
            </SidebarMenu>
        </SidebarGroup>
    ));
}
