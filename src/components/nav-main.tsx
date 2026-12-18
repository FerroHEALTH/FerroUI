// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { ChevronRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';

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

/** A place in a product: a page, or an area with pages under it. */
export type NavArea = {
    title: string;
    url: string;
    icon?: ReactNode;
    isActive?: boolean;
    items?: { title: string; url: string; isActive?: boolean }[];
};

/** The product's areas in the sidebar, from shadcn's sidebar-07 block. */
export function NavMain({ label, areas }: { label: string; areas: NavArea[] }) {
    return (
        <SidebarGroup>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarMenu>
                {areas.map((area) =>
                    area.items?.length ? (
                        <Collapsible
                            key={area.url}
                            defaultOpen={area.isActive}
                            className="group/collapsible"
                            render={<SidebarMenuItem />}
                        >
                            <CollapsibleTrigger
                                render={<SidebarMenuButton tooltip={area.title} isActive={area.isActive} />}
                            >
                                {area.icon}
                                <span>{area.title}</span>
                                <ChevronRightIcon
                                    aria-hidden="true"
                                    className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90"
                                />
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                                <SidebarMenuSub>
                                    {area.items.map((page) => (
                                        <SidebarMenuSubItem key={page.url}>
                                            <SidebarMenuSubButton
                                                isActive={page.isActive}
                                                render={
                                                    <AppLink
                                                        href={page.url}
                                                        aria-current={page.isActive ? 'page' : undefined}
                                                    />
                                                }
                                            >
                                                <span>{page.title}</span>
                                            </SidebarMenuSubButton>
                                        </SidebarMenuSubItem>
                                    ))}
                                </SidebarMenuSub>
                            </CollapsibleContent>
                        </Collapsible>
                    ) : (
                        <SidebarMenuItem key={area.url}>
                            <SidebarMenuButton
                                tooltip={area.title}
                                isActive={area.isActive}
                                render={<AppLink href={area.url} aria-current={area.isActive ? 'page' : undefined} />}
                            >
                                {area.icon}
                                <span>{area.title}</span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ),
                )}
            </SidebarMenu>
        </SidebarGroup>
    );
}
