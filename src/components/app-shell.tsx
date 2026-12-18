// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { Fragment, type ReactNode } from 'react';

import { AppSidebar, type ShellProduct } from '@/components/app-sidebar';
import { CommandMenu } from '@/components/command-menu';
import { AppLink } from '@/components/link';
import type { NavArea } from '@/components/nav-main';
import type { ShellUser } from '@/components/nav-user';
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useMessages } from '@/i18n';

/** One step of the breadcrumb; the last step is the page itself and has no link. */
export type Crumb = { title: string; url?: string };

/**
 * The console frame of shadcn's sidebar-07 block: a skip link, the sidebar, and the inset with the
 * header (sidebar trigger, breadcrumb, search) above the page.
 */
export function AppShell({
    product,
    areasLabel,
    areas,
    user,
    crumbs,
    preferencesUrl,
    onSignOut,
    onNavigate,
    children,
}: {
    product: ShellProduct;
    areasLabel: string;
    areas: NavArea[];
    user: ShellUser;
    crumbs: Crumb[];
    preferencesUrl?: string;
    onSignOut: () => void;
    onNavigate: (url: string) => void;
    children: ReactNode;
}) {
    const t = useMessages();
    return (
        <TooltipProvider>
            <SidebarProvider>
                <a
                    href="#main"
                    className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:p-2"
                >
                    {t.shell.skip}
                </a>
                <AppSidebar
                    product={product}
                    areasLabel={areasLabel}
                    areas={areas}
                    user={user}
                    preferencesUrl={preferencesUrl}
                    onSignOut={onSignOut}
                />
                <SidebarInset id="main" tabIndex={-1} className="outline-none">
                    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
                        <div className="flex flex-1 items-center gap-2 px-4">
                            <SidebarTrigger className="-ml-1" aria-label={t.shell.toggleSidebar} />
                            <Separator
                                orientation="vertical"
                                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
                            />
                            <Breadcrumb aria-label={t.shell.breadcrumb}>
                                <BreadcrumbList>
                                    {crumbs.map((crumb, index) => (
                                        <Fragment key={`${index}-${crumb.title}`}>
                                            {index > 0 ? <BreadcrumbSeparator className="hidden md:block" /> : null}
                                            <BreadcrumbItem
                                                className={index < crumbs.length - 1 ? 'hidden md:block' : undefined}
                                            >
                                                {crumb.url && index < crumbs.length - 1 ? (
                                                    <BreadcrumbLink render={<AppLink href={crumb.url} />}>
                                                        {crumb.title}
                                                    </BreadcrumbLink>
                                                ) : (
                                                    <BreadcrumbPage>{crumb.title}</BreadcrumbPage>
                                                )}
                                            </BreadcrumbItem>
                                        </Fragment>
                                    ))}
                                </BreadcrumbList>
                            </Breadcrumb>
                            <div className="ml-auto">
                                <CommandMenu areas={areas} onNavigate={onNavigate} />
                            </div>
                        </div>
                    </header>
                    <div className="flex flex-1 flex-col gap-4 p-4">{children}</div>
                </SidebarInset>
                <Toaster />
            </SidebarProvider>
        </TooltipProvider>
    );
}
