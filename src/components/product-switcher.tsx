// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';

import { AppLink } from '@/components/link';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';
import { useModifierKey } from '@/hooks/use-modifier-key';
import { useMessages } from '@/i18n';

/** A FerroHEALTH console as the switcher lists it: its id, its name, its mark and its entry page. */
export type ShellProduct = { id: string; name: string; logo: ReactNode; href: string };

function Mark({ logo, size }: Readonly<{ logo: ReactNode; size: 'tile' | 'row' }>) {
    return (
        <span
            className={
                size === 'tile'
                    ? 'flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar-primary text-sidebar-primary-foreground [&_img]:size-full [&_svg]:size-4'
                    : 'flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md border [&_img]:size-full [&_svg]:size-3.5'
            }
        >
            {logo}
        </span>
    );
}

/** A link to another console of the site: a full page load, since each console is its own app. */
function SiteLink({ current, children, ...props }: Readonly<ComponentProps<'a'> & { current: boolean }>) {
    return (
        <a {...props} aria-current={current ? 'page' : undefined}>
            {children}
        </a>
    );
}

function Brand({ product, organisation }: Readonly<{ product: ShellProduct; organisation: string }>) {
    return (
        <>
            <Mark logo={product.logo} size="tile" />
            <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{product.name}</span>
                <span className="truncate text-xs text-muted-foreground">{organisation}</span>
            </span>
        </>
    );
}

/**
 * The sidebar header of shadcn's sidebar-07 block (its TeamSwitcher): the current product and the
 * other consoles of the site, each a link to its entry page. With no siblings it is a plain brand row.
 */
export function ProductSwitcher({
    current,
    products,
    organisation,
}: Readonly<{ current: ShellProduct; products: readonly ShellProduct[]; organisation: string }>) {
    const { isMobile } = useSidebar();
    const t = useMessages();
    const mod = useModifierKey();
    const [open, setOpen] = useState(false);
    const siblings = products.length > 1;

    if (!siblings) {
        return (
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton size="lg" render={<AppLink href={current.href} />}>
                        <Brand product={current} organisation={organisation} />
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        );
    }

    // NOTE: the digits only act while the menu is open, so the browser keeps its own tab keys.
    const onKeyDown = (event: KeyboardEvent) => {
        if (!(event.metaKey || event.ctrlKey)) return;
        const target = products[Number(event.key) - 1];
        if (target === undefined) return;
        event.preventDefault();
        window.location.assign(target.href);
    };

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu open={open} onOpenChange={setOpen}>
                    <DropdownMenuTrigger
                        render={
                            <SidebarMenuButton
                                size="lg"
                                className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
                            />
                        }
                    >
                        <Brand product={current} organisation={organisation} />
                        <ChevronsUpDownIcon aria-hidden="true" className="ml-auto text-muted-foreground" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="min-w-58"
                        align="start"
                        side={isMobile ? 'bottom' : 'right'}
                        sideOffset={4}
                        onKeyDown={onKeyDown}
                    >
                        <DropdownMenuGroup>
                            <DropdownMenuLabel className="text-xs text-muted-foreground">
                                {t.shell.products}
                            </DropdownMenuLabel>
                            {products.map((product, index) => (
                                <DropdownMenuItem
                                    key={product.id}
                                    className="gap-2 p-2"
                                    render={<SiteLink href={product.href} current={product.id === current.id} />}
                                >
                                    <Mark logo={product.logo} size="row" />
                                    {product.name}
                                    {product.id === current.id ? (
                                        <CheckIcon aria-hidden="true" className="ml-auto" />
                                    ) : null}
                                    {index < 9 ? (
                                        <DropdownMenuShortcut
                                            className={product.id === current.id ? 'ml-2' : undefined}
                                        >
                                            {mod}
                                            {index + 1}
                                        </DropdownMenuShortcut>
                                    ) : null}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}
