// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { ActionMenu, type MenuAction } from '@/components/action-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useMessages } from '@/i18n';
import { cn } from 'cn';

// On a phone, buttons that are icons alone stand in the row of the title.
const ICONS_BESIDE =
    'max-sm:not-has-[>:not([data-size^=icon])]:col-span-1 max-sm:not-has-[>:not([data-size^=icon])]:row-start-1 max-sm:not-has-[>:not([data-size^=icon])]:mt-0';

/**
 * The head of a page: its title, at most one short line, the one primary action, the secondary
 * buttons, and every other action in the More menu. A record's page passes `avatar`, the initials
 * drawn in a round avatar before the title and hidden from a screen reader, which reads the title.
 *
 * The buttons stand beside the title as one group, and as one group under it where the title would
 * keep less than 20 rem. On a phone the title and its line take the page's width, with More beside
 * the title and the secondary buttons below. Secondary buttons that are icons alone stay beside it too.
 *
 * On a phone the primary action moves to a bar at the foot of the page. The bar is a sibling of
 * the header in `AppShell`'s main column, drawn last in it and sticky at the bottom: it stays at
 * the foot of the screen while the page scrolls and lies under the last card when the page ends.
 */
export function PageHeader({
    title,
    avatar,
    description,
    primary,
    secondary,
    more,
    children,
}: Readonly<{
    title: string;
    avatar?: string;
    description?: ReactNode;
    primary?: ReactNode;
    secondary?: ReactNode;
    more?: readonly MenuAction[];
    children?: ReactNode;
}>) {
    const t = useMessages();
    const menu = more && more.length > 0 ? more : null;
    const both = secondary !== undefined && secondary !== null && menu !== null;
    return (
        <>
            <header
                data-slot="page-header"
                className={cn(
                    'grid items-start gap-x-3 gap-y-1 sm:flex sm:flex-wrap sm:items-end sm:gap-x-4 sm:gap-y-3',
                    avatar && 'max-sm:[&_h1]:self-center',
                    avatar
                        ? both
                            ? 'grid-cols-[auto_minmax(0,1fr)_auto_auto]'
                            : 'grid-cols-[auto_minmax(0,1fr)_auto]'
                        : both
                          ? 'grid-cols-[minmax(0,1fr)_auto_auto]'
                          : 'grid-cols-[minmax(0,1fr)_auto]',
                )}
            >
                <div className="contents sm:flex sm:min-w-0 sm:flex-1 sm:basis-80 sm:items-center sm:gap-4">
                    {avatar ? (
                        <Avatar aria-hidden="true" className="size-10 sm:size-11">
                            <AvatarFallback className="font-semibold text-foreground">{avatar}</AvatarFallback>
                        </Avatar>
                    ) : null}
                    <div className="contents sm:flex sm:min-w-0 sm:flex-col sm:gap-1">
                        <h1 className="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere">{title}</h1>
                        {description ? <p className="col-span-full text-muted-foreground">{description}</p> : null}
                        {children ? (
                            <div className="col-span-full flex min-w-0 flex-col items-start gap-1">{children}</div>
                        ) : null}
                    </div>
                </div>
                {secondary || primary || menu ? (
                    <div
                        data-slot="page-header-actions"
                        className="contents sm:flex sm:max-w-full sm:flex-wrap sm:items-center sm:gap-2"
                    >
                        {secondary ? (
                            <div
                                className={cn(
                                    'col-span-full mt-2 flex flex-wrap items-center gap-2 empty:hidden sm:contents',
                                    ICONS_BESIDE,
                                    both
                                        ? 'max-sm:not-has-[>:not([data-size^=icon])]:col-start-[-3]'
                                        : 'max-sm:not-has-[>:not([data-size^=icon])]:col-start-[-2]',
                                )}
                            >
                                {secondary}
                            </div>
                        ) : null}
                        <div className="hidden sm:contents">{primary}</div>
                        {menu ? (
                            <div className="col-start-[-2] row-start-1 sm:contents">
                                <ActionMenu actions={menu} label={t.common.more} />
                            </div>
                        ) : null}
                    </div>
                ) : null}
            </header>
            {primary ? (
                <div
                    data-slot="page-actions"
                    className="sticky bottom-0 z-10 order-last -mx-4 mt-auto -mb-4 border-t bg-background p-3 sm:hidden [&>*]:w-full"
                >
                    {primary}
                </div>
            ) : null}
        </>
    );
}
