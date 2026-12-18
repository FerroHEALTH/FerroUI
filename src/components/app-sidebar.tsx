// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import type { ReactNode } from 'react';

import { AppLink } from '@/components/link';
import { NavMain, type NavArea } from '@/components/nav-main';
import { NavUser, type ShellUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';

/** The product a console belongs to: its name, its mark and its home page. */
export type ShellProduct = { name: string; logo: ReactNode; homeUrl: string; tagline?: string };

/** The sidebar of shadcn's sidebar-07 block: the product, its areas and the user menu, collapsible to icons. */
export function AppSidebar({
    product,
    areasLabel,
    areas,
    user,
    preferencesUrl,
    onSignOut,
}: {
    product: ShellProduct;
    areasLabel: string;
    areas: NavArea[];
    user: ShellUser;
    preferencesUrl?: string;
    onSignOut: () => void;
}) {
    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" render={<AppLink href={product.homeUrl} />}>
                            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                                {product.logo}
                            </div>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-medium">{product.name}</span>
                                {product.tagline ? (
                                    <span className="truncate text-xs text-muted-foreground">{product.tagline}</span>
                                ) : null}
                            </div>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <NavMain label={areasLabel} areas={areas} />
            </SidebarContent>
            <SidebarFooter>
                <NavUser user={user} preferencesUrl={preferencesUrl} onSignOut={onSignOut} />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
