// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { MenuIcon, PanelLeftIcon, SearchIcon } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';

import { AppSidebar, type AppSidebarProps } from '@/components/app-sidebar';
import { CommandMenu, useCommandShortcut, type CommandSection } from '@/components/command-menu';
import { AppLink } from '@/components/link';
import { ShellContext } from '@/components/shell-context';
import { type ShortcutGroup } from '@/components/shortcut-keys';
import { isShortcutsKey, ShortcutsDialog } from '@/components/shortcuts-dialog';
import { StatusBadge, type Tone } from '@/components/status-badge';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useModifierKey } from '@/hooks/use-modifier-key';
import { useMessages } from '@/i18n';

/** One step of the breadcrumb; the last step is the page itself and has no link. */
export type Crumb = { title: string; href?: string };

/** The state the top bar's pill shows, such as whether the product's upstream answers. */
export type ShellStatus = { tone: Tone; label: string };

/** Everything the console frame draws around a page. */
export type AppShellProps = Omit<AppSidebarProps, 'onShortcuts'> & {
    crumbs: readonly Crumb[];
    status?: ShellStatus;
    commands: readonly CommandSection[];
    commandQuery?: string;
    onCommandQueryChange?: (query: string) => void;
    shortcuts: readonly ShortcutGroup[];
    singleKeyShortcuts?: boolean;
    onNavigate: (href: string) => void;
    children: ReactNode;
};

function Crumbs({ crumbs }: Readonly<{ crumbs: readonly Crumb[] }>) {
    const t = useMessages();
    return (
        <Breadcrumb aria-label={t.shell.breadcrumb} className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
                {crumbs.map((crumb, index) => {
                    const last = index === crumbs.length - 1;
                    return (
                        <Fragment key={`${index}-${crumb.title}`}>
                            {index > 0 ? <BreadcrumbSeparator /> : null}
                            <BreadcrumbItem className="min-w-0">
                                {crumb.href && !last ? (
                                    <BreadcrumbLink render={<AppLink href={crumb.href} />}>
                                        {crumb.title}
                                    </BreadcrumbLink>
                                ) : (
                                    <BreadcrumbPage className="truncate">{crumb.title}</BreadcrumbPage>
                                )}
                            </BreadcrumbItem>
                        </Fragment>
                    );
                })}
            </BreadcrumbList>
        </Breadcrumb>
    );
}

/** The top bar of dashboard-01's SiteHeader; on a phone, the menu button, the page and the search. */
function SiteHeader({
    product,
    crumbs,
    status,
    onSearch,
}: Readonly<{
    product: AppShellProps['product'];
    crumbs: readonly Crumb[];
    status?: ShellStatus;
    onSearch: () => void;
}>) {
    const { isMobile, toggleSidebar } = useSidebar();
    const t = useMessages();
    const mod = useModifierKey();
    if (isMobile) {
        return (
            <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3">
                <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label={t.shell.openMenu}>
                    <MenuIcon aria-hidden="true" />
                </Button>
                <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md [&_img]:size-full">
                    {product.logo}
                </span>
                <span className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-sm font-medium">{crumbs.at(-1)?.title ?? product.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{product.name}</span>
                </span>
                <Button variant="outline" size="icon" onClick={onSearch} aria-label={t.shell.searchLabel}>
                    <SearchIcon aria-hidden="true" />
                </Button>
            </header>
        );
    }
    return (
        <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4">
            <Button variant="ghost" size="icon-sm" className="-ml-1" onClick={toggleSidebar}>
                <PanelLeftIcon aria-hidden="true" />
                <span className="sr-only">{t.shell.toggleSidebar}</span>
            </Button>
            <Separator orientation="vertical" className="mx-1 data-vertical:h-4 data-vertical:self-auto" />
            <Crumbs crumbs={crumbs} />
            <div className="ml-auto flex shrink-0 items-center gap-2">
                {status ? <StatusBadge tone={status.tone}>{status.label}</StatusBadge> : null}
                <Button
                    variant="outline"
                    size="sm"
                    className="min-w-64 justify-start font-normal text-muted-foreground"
                    onClick={onSearch}
                >
                    <SearchIcon aria-hidden="true" />
                    {t.shell.search}
                    <Kbd className="ml-auto">{mod}K</Kbd>
                </Button>
            </div>
        </header>
    );
}

/**
 * The console frame: shadcn's sidebar-07 sidebar on dashboard-01's inset, with the top bar, the
 * ⌘K command menu, the `?` shortcuts dialog, a skip link and the toaster. On a phone the sidebar is
 * the menu sheet.
 */
export function AppShell({
    crumbs,
    status,
    commands,
    commandQuery,
    onCommandQueryChange,
    shortcuts,
    singleKeyShortcuts = true,
    onNavigate,
    children,
    ...sidebar
}: Readonly<AppShellProps>) {
    const t = useMessages();
    const [searching, setSearching] = useState(false);
    const [helping, setHelping] = useState(false);
    useCommandShortcut(setSearching);
    const actions = useMemo(
        () => ({ showShortcuts: () => setHelping(true), showCommandMenu: () => setSearching(true) }),
        [],
    );
    useEffect(() => {
        if (!singleKeyShortcuts) return;
        const onKey = (event: KeyboardEvent) => {
            if (isShortcutsKey(event)) setHelping(true);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [singleKeyShortcuts]);

    return (
        <ShellContext value={actions}>
            <TooltipProvider>
                <SidebarProvider>
                    <a
                        href="#main"
                        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:p-2"
                    >
                        {t.shell.skip}
                    </a>
                    <AppSidebar {...sidebar} onShortcuts={actions.showShortcuts} />
                    <SidebarInset>
                        <SiteHeader
                            product={sidebar.product}
                            crumbs={crumbs}
                            status={status}
                            onSearch={actions.showCommandMenu}
                        />
                        <div
                            id="main"
                            tabIndex={-1}
                            className="flex flex-1 flex-col gap-6 p-4 pb-24 outline-none sm:pb-4 md:p-6"
                        >
                            {children}
                        </div>
                    </SidebarInset>
                    <CommandMenu
                        open={searching}
                        onOpenChange={setSearching}
                        sections={commands}
                        onNavigate={onNavigate}
                        query={commandQuery}
                        onQueryChange={onCommandQueryChange}
                    />
                    <ShortcutsDialog
                        open={helping}
                        onOpenChange={setHelping}
                        groups={shortcuts}
                        singleKey={singleKeyShortcuts}
                        preferencesHref={sidebar.account.preferencesHref}
                    />
                    <Toaster />
                </SidebarProvider>
            </TooltipProvider>
        </ShellContext>
    );
}
