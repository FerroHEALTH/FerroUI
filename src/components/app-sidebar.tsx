// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { useEffect, useRef } from 'react';

import { NavMain, type NavGroup } from '@/components/nav-main';
import { NavSecondary, type NavSecondaryLinks } from '@/components/nav-secondary';
import { NavUser, type AccountMenu } from '@/components/nav-user';
import { ProductSwitcher, type ShellProduct } from '@/components/product-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar';

/** What the sidebar draws: the product and its siblings, the pages, the foot links and the user menu. */
export type AppSidebarProps = {
    product: ShellProduct;
    products?: readonly ShellProduct[];
    organisation: string;
    nav: readonly NavGroup[];
    links: NavSecondaryLinks;
    account: AccountMenu;
    onShortcuts: () => void;
};

// The room an item keeps to the edge of the list it is brought into view in.
const ROOM = 8;

// The address of the page in view, among the pages of the sidebar.
function currentPage(nav: readonly NavGroup[], links: NavSecondaryLinks): string | undefined {
    const items = nav.flatMap((group) => group.items);
    const page = items.flatMap((item) => item.items ?? [item]).find((one) => one.isActive);
    return page?.href ?? links.active;
}

// Scrolls the list it stands in until the item of `page` shows, when the list opens and when the page
// changes, so in between it stays where the reader scrolled it. `scrollIntoView` would move the page too.
function CurrentInView({ page }: Readonly<{ page: string | undefined }>) {
    const place = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const list = place.current?.parentElement;
        const item = list?.querySelector('[aria-current="page"]')?.getBoundingClientRect();
        if (!list || !item || page === undefined) return;
        const { top, bottom } = list.getBoundingClientRect();
        if (item.bottom + ROOM > bottom) list.scrollTop += item.bottom + ROOM - bottom;
        else if (item.top - ROOM < top) list.scrollTop -= top + ROOM - item.top;
    }, [page]);
    return <span ref={place} hidden />;
}

/**
 * The sidebar of shadcn's sidebar-07 block with dashboard-01's foot: the product switcher, the
 * product's groups, Settings and Help, and the user menu. It collapses to icons, and on a phone
 * it is the menu sheet. The item of the page in view is scrolled into sight, and neither the page nor
 * the focus moves for it.
 */
export function AppSidebar({
    product,
    products,
    organisation,
    nav,
    links,
    account,
    onShortcuts,
}: Readonly<AppSidebarProps>) {
    const { isMobile } = useSidebar();
    const you = <NavUser account={account} onShortcuts={onShortcuts} />;
    // The phone menu scrolls as one page, the account after the pages, so no page hides behind it.
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <ProductSwitcher current={product} products={products ?? [product]} organisation={organisation} />
            </SidebarHeader>
            <SidebarContent className="scroll-fade">
                <CurrentInView page={currentPage(nav, links)} />
                <NavMain groups={nav} />
                <NavSecondary links={links} />
                {isMobile ? <div className="px-2 pb-4">{you}</div> : null}
            </SidebarContent>
            {isMobile ? null : <SidebarFooter>{you}</SidebarFooter>}
            <SidebarRail />
        </Sidebar>
    );
}
