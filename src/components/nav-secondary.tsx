// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { CircleHelpIcon, SettingsIcon } from 'lucide-react';

import { AppLink } from '@/components/link';
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useMessages } from '@/i18n';

/** Where the sidebar's foot links lead, and which of them is the current page. */
export type NavSecondaryLinks = { settingsHref?: string; helpHref: string; active?: 'settings' | 'help' };

/**
 * The foot of the sidebar content, dashboard-01's NavSecondary: Settings (the product's system
 * settings, shown when the console passes it) and Help.
 */
export function NavSecondary({ links }: Readonly<{ links: NavSecondaryLinks }>) {
    const t = useMessages();
    const items = [
        ...(links.settingsHref
            ? [{ key: 'settings', title: t.shell.settings, href: links.settingsHref, Icon: SettingsIcon }]
            : []),
        { key: 'help', title: t.shell.help, href: links.helpHref, Icon: CircleHelpIcon },
    ];
    return (
        <SidebarGroup className="mt-auto">
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map(({ key, title, href, Icon }) => (
                        <SidebarMenuItem key={key}>
                            <SidebarMenuButton
                                tooltip={title}
                                isActive={links.active === key}
                                render={
                                    <AppLink href={href} aria-current={links.active === key ? 'page' : undefined} />
                                }
                            >
                                <Icon aria-hidden="true" />
                                <span>{title}</span>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
}
