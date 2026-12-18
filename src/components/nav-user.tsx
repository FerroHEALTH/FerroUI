// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import {
    EllipsisVerticalIcon,
    GlobeIcon,
    KeyboardIcon,
    LogInIcon,
    LogOutIcon,
    SlidersHorizontalIcon,
    SunMoonIcon,
    UserIcon,
} from 'lucide-react';
import { useRef, type ComponentProps, type ReactNode } from 'react';

import { AppLink } from '@/components/link';
import { LanguageSelect, type Language } from '@/components/language-select';
import { isTheme, themes, useTheme, type Theme } from '@/components/theme-provider';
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
    DropdownMenuShortcut,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMessages, type Messages } from '@/i18n';

/** The signed-in person as the shell shows them. */
export type ShellUser = { name: string; email?: string; role?: string };

/**
 * Who the shell draws for: a signed-in person, with their Profile and where Log out posts, or a
 * visitor of a console that reads without a session, with where Sign in goes.
 */
export type Viewer =
    | { kind: 'person'; user: ShellUser; profileHref: string; signOut: SignOut }
    | { kind: 'visitor'; signInHref: string };

/** What the user menu offers: who it is for, Preferences, and the language list the console passes. */
export type AccountMenu = {
    viewer: Viewer;
    preferencesHref: string;
    languages: readonly Language[];
    language: string;
    onLanguageChange: (code: string) => void;
};

/**
 * Where Log out posts: the session's logout address and the fields the console's form carries,
 * such as its CSRF token.
 */
export type SignOut = { action: string; fields?: Readonly<Record<string, string>> };

// Log out submits a real form, so the browser follows the session's answer wherever it redirects,
// the provider's end-session endpoint included (OpenID Connect RP-Initiated Logout 1.0 §2).
function useSignOutForm(viewer: Viewer): { form: ReactNode; submit: () => void } {
    const ref = useRef<HTMLFormElement>(null);
    if (viewer.kind === 'visitor') return { form: null, submit: () => undefined };
    const form = (
        <form ref={ref} method="post" action={viewer.signOut.action} hidden data-sign-out="">
            {Object.entries(viewer.signOut.fields ?? {}).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
            ))}
        </form>
    );
    return { form, submit: () => ref.current?.requestSubmit() };
}

/** Sign in: a full page load, since the session answers it with a redirect to the provider. */
function SignInLink({ children, ...props }: Readonly<ComponentProps<'a'>>) {
    return <a {...props}>{children}</a>;
}

/** The two letters of a name the avatar shows. */
export function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('');
}

function themeWord(t: Messages, theme: Theme): string {
    return { system: t.userMenu.system, light: t.userMenu.light, dark: t.userMenu.dark }[theme];
}

function Who({ viewer, detail }: Readonly<{ viewer: Viewer; detail: 'role' | 'all' }>) {
    const t = useMessages();
    if (viewer.kind === 'visitor') {
        return (
            <>
                <Avatar className="rounded-lg after:rounded-lg">
                    <AvatarFallback className="rounded-lg">
                        <UserIcon aria-hidden="true" className="size-4" />
                    </AvatarFallback>
                </Avatar>
                <span className="flex-1 truncate text-left text-sm font-medium">{t.userMenu.visitor}</span>
            </>
        );
    }
    const { user } = viewer;
    return (
        <>
            <Avatar className="rounded-lg after:rounded-lg">
                <AvatarFallback className="rounded-lg text-xs font-semibold">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                {detail === 'all' && user.email ? (
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                ) : null}
                {user.role ? <span className="truncate text-xs text-muted-foreground">{user.role}</span> : null}
            </span>
        </>
    );
}

/** The user menu laid out in the phone menu sheet, where a dropdown would open off the screen. */
function InlineAccount({ account }: Readonly<{ account: AccountMenu }>) {
    const t = useMessages();
    const { viewer } = account;
    const { form, submit } = useSignOutForm(viewer);
    const { theme, setTheme } = useTheme();
    return (
        <SidebarMenu className="gap-1 border-t pt-2">
            <SidebarMenuItem className="flex items-center gap-2 p-2">
                <Who viewer={viewer} detail="all" />
            </SidebarMenuItem>
            {viewer.kind === 'person' ? (
                <SidebarMenuItem>
                    <SidebarMenuButton render={<AppLink href={viewer.profileHref} />}>
                        <UserIcon aria-hidden="true" />
                        <span>{t.userMenu.profile}</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            ) : null}
            <SidebarMenuItem>
                <SidebarMenuButton render={<AppLink href={account.preferencesHref} />}>
                    <SlidersHorizontalIcon aria-hidden="true" />
                    <span>{t.userMenu.preferences}</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem className="flex items-center gap-2 px-2 text-sm">
                <GlobeIcon aria-hidden="true" className="size-4" />
                <span>{t.userMenu.language}</span>
                <LanguageSelect
                    languages={account.languages}
                    value={account.language}
                    onChange={account.onLanguageChange}
                    className="ml-auto"
                />
            </SidebarMenuItem>
            <SidebarMenuItem className="flex items-center gap-2 px-2 text-sm">
                <SunMoonIcon aria-hidden="true" className="size-4" />
                <span>{t.userMenu.theme}</span>
                <ToggleGroup
                    aria-label={t.userMenu.theme}
                    variant="outline"
                    size="sm"
                    spacing={0}
                    className="ml-auto"
                    value={[theme]}
                    onValueChange={(value: string[]) => {
                        const next = value[0] ?? null;
                        if (isTheme(next)) setTheme(next);
                    }}
                >
                    {themes.map((choice) => (
                        <ToggleGroupItem key={choice} value={choice}>
                            {themeWord(t, choice)}
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
            </SidebarMenuItem>
            <SidebarMenuItem>
                {viewer.kind === 'person' ? (
                    <>
                        <SidebarMenuButton onClick={submit}>
                            <LogOutIcon aria-hidden="true" />
                            <span>{t.userMenu.signOut}</span>
                        </SidebarMenuButton>
                        {form}
                    </>
                ) : (
                    <SidebarMenuButton render={<SignInLink href={viewer.signInHref} />}>
                        <LogInIcon aria-hidden="true" />
                        <span>{t.userMenu.signIn}</span>
                    </SidebarMenuButton>
                )}
            </SidebarMenuItem>
        </SidebarMenu>
    );
}

/**
 * The user menu at the foot of the sidebar, dashboard-01's NavUser: who is signed in, Profile,
 * Preferences, the Language and Theme submenus, Keyboard shortcuts and, last, Log out. A visitor's
 * menu has no Profile and ends in Sign in.
 */
export function NavUser({ account, onShortcuts }: Readonly<{ account: AccountMenu; onShortcuts: () => void }>) {
    const { isMobile } = useSidebar();
    const { theme, setTheme } = useTheme();
    const t = useMessages();
    const { viewer } = account;
    const { form, submit } = useSignOutForm(viewer);
    if (isMobile) return <InlineAccount account={account} />;
    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={<SidebarMenuButton size="lg" className="aria-expanded:bg-sidebar-accent" />}
                    >
                        <Who viewer={viewer} detail="role" />
                        <EllipsisVerticalIcon aria-hidden="true" className="ml-auto size-4 text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-60" side="right" align="end" sideOffset={4}>
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="flex items-center gap-2 px-1 py-1.5 font-normal text-foreground">
                                <Who viewer={viewer} detail="all" />
                            </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            {viewer.kind === 'person' ? (
                                <DropdownMenuItem render={<AppLink href={viewer.profileHref} />}>
                                    <UserIcon aria-hidden="true" />
                                    {t.userMenu.profile}
                                </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem render={<AppLink href={account.preferencesHref} />}>
                                <SlidersHorizontalIcon aria-hidden="true" />
                                {t.userMenu.preferences}
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                    <GlobeIcon aria-hidden="true" />
                                    {t.userMenu.language}
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent className="max-h-80 min-w-44 overflow-y-auto">
                                    <DropdownMenuRadioGroup
                                        value={account.language}
                                        onValueChange={(code: string) => account.onLanguageChange(code)}
                                    >
                                        {account.languages.map((language) => (
                                            <DropdownMenuRadioItem
                                                key={language.code}
                                                value={language.code}
                                                lang={language.code}
                                            >
                                                {language.name}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                    <SunMoonIcon aria-hidden="true" />
                                    {t.userMenu.theme}
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent className="min-w-44">
                                    <DropdownMenuRadioGroup
                                        value={theme}
                                        onValueChange={(value: string) => isTheme(value) && setTheme(value)}
                                    >
                                        {themes.map((choice) => (
                                            <DropdownMenuRadioItem key={choice} value={choice}>
                                                {themeWord(t, choice)}
                                            </DropdownMenuRadioItem>
                                        ))}
                                    </DropdownMenuRadioGroup>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuItem onClick={onShortcuts}>
                                <KeyboardIcon aria-hidden="true" />
                                {t.userMenu.shortcuts}
                                <DropdownMenuShortcut>?</DropdownMenuShortcut>
                            </DropdownMenuItem>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        {viewer.kind === 'person' ? (
                            <DropdownMenuItem onClick={submit}>
                                <LogOutIcon aria-hidden="true" />
                                {t.userMenu.signOut}
                            </DropdownMenuItem>
                        ) : (
                            <DropdownMenuItem render={<SignInLink href={viewer.signInHref} />}>
                                <LogInIcon aria-hidden="true" />
                                {t.userMenu.signIn}
                            </DropdownMenuItem>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
                {form}
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
