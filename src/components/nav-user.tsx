// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { ChevronsUpDownIcon, LogOutIcon, MonitorIcon, MoonIcon, Settings2Icon, SunIcon } from 'lucide-react';

import { AppLink } from '@/components/link';
import { isTheme, useTheme } from '@/components/theme-provider';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { useMessages } from '@/i18n';

/** The signed-in person as the shell shows them: a display name and, where shared, a role. */
export type ShellUser = { name: string; role?: string };

function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

/**
 * The user menu at the foot of the sidebar, from shadcn's sidebar-07 block: the theme, the
 * preferences and, last, sign-out.
 */
export function NavUser({
    user,
    preferencesUrl,
    onSignOut,
}: {
    user: ShellUser;
    preferencesUrl?: string;
    onSignOut: () => void;
}) {
    const { isMobile } = useSidebar();
    const { theme, setTheme } = useTheme();
    const t = useMessages();
    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <SidebarMenuButton
                                size="lg"
                                aria-label={t.userMenu.open}
                                className="aria-expanded:bg-muted"
                            />
                        }
                    >
                        <Avatar>
                            <AvatarFallback>{initials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-medium">{user.name}</span>
                            {user.role ? (
                                <span className="truncate text-xs text-muted-foreground">{user.role}</span>
                            ) : null}
                        </div>
                        <ChevronsUpDownIcon aria-hidden="true" className="ml-auto size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="min-w-56"
                        side={isMobile ? 'bottom' : 'right'}
                        align="end"
                        sideOffset={4}
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel>{t.userMenu.theme}</DropdownMenuLabel>
                            <DropdownMenuRadioGroup
                                value={theme}
                                onValueChange={(value: string) => isTheme(value) && setTheme(value)}
                            >
                                <DropdownMenuRadioItem value="system">
                                    <MonitorIcon aria-hidden="true" />
                                    {t.userMenu.system}
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="light">
                                    <SunIcon aria-hidden="true" />
                                    {t.userMenu.light}
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="dark">
                                    <MoonIcon aria-hidden="true" />
                                    {t.userMenu.dark}
                                </DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                        </DropdownMenuGroup>
                        {preferencesUrl ? (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem render={<AppLink href={preferencesUrl} />}>
                                    <Settings2Icon aria-hidden="true" />
                                    {t.userMenu.preferences}
                                </DropdownMenuItem>
                            </>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
                            <LogOutIcon aria-hidden="true" />
                            {t.userMenu.signOut}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
