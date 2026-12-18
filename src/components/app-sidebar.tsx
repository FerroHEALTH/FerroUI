// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { NavMain, type NavGroup } from '@/components/nav-main';
import { NavSecondary, type NavSecondaryLinks } from '@/components/nav-secondary';
import { NavUser, type AccountMenu, type ShellUser } from '@/components/nav-user';
import { ProductSwitcher, type ShellProduct } from '@/components/product-switcher';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarRail,
    useSidebar,
} from '@/components/ui/sidebar';

/** What the sidebar draws: the product and its siblings, the pages, the foot links and the person. */
export type AppSidebarProps = {
    product: ShellProduct;
    products?: readonly ShellProduct[];
    organisation: string;
    nav: readonly NavGroup[];
    links: NavSecondaryLinks;
    user: ShellUser;
    account: AccountMenu;
    onShortcuts: () => void;
};

/**
 * The sidebar of shadcn's sidebar-07 block with dashboard-01's foot: the product switcher, the
 * product's groups, Settings and Help, and the user menu. It collapses to icons, and on a phone
 * it is the menu sheet.
 */
export function AppSidebar({
    product,
    products,
    organisation,
    nav,
    links,
    user,
    account,
    onShortcuts,
}: Readonly<AppSidebarProps>) {
    const { isMobile } = useSidebar();
    const you = <NavUser user={user} account={account} onShortcuts={onShortcuts} />;
    // The phone menu scrolls as one page, the account after the pages, so no page hides behind it.
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <ProductSwitcher current={product} products={products ?? [product]} organisation={organisation} />
            </SidebarHeader>
            <SidebarContent>
                <NavMain groups={nav} />
                <NavSecondary links={links} />
                {isMobile ? <div className="px-2 pb-4">{you}</div> : null}
            </SidebarContent>
            {isMobile ? null : <SidebarFooter>{you}</SidebarFooter>}
            <SidebarRail />
        </Sidebar>
    );
}
