// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { ActionMenu, type MenuAction } from '@/components/action-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useMessages } from '@/i18n';

/**
 * The head of a page: its title, at most one short line, the one primary action, the secondary
 * buttons, and every other action in the More menu. A record's page passes `avatar`, the initials
 * drawn in a round avatar before the title and hidden from a screen reader, which reads the title.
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
    return (
        <>
            <header className="flex items-start gap-2 sm:flex-wrap sm:items-end">
                <div className="mr-auto flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                    {avatar ? (
                        <Avatar aria-hidden="true" className="size-10 sm:size-11">
                            <AvatarFallback className="font-semibold text-foreground">{avatar}</AvatarFallback>
                        </Avatar>
                    ) : null}
                    <div className="flex min-w-0 flex-col gap-1">
                        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{title}</h1>
                        {description ? <p className="text-muted-foreground">{description}</p> : null}
                        {children}
                    </div>
                </div>
                {secondary}
                <div className="hidden sm:contents">{primary}</div>
                {more && more.length > 0 ? <ActionMenu actions={more} label={t.common.more} /> : null}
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
