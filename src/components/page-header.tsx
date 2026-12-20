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
        <header className="flex items-start gap-2 sm:flex-wrap sm:items-end">
            <div className="mr-auto flex min-w-0 items-start gap-3 sm:items-center sm:gap-4">
                {avatar ? (
                    <Avatar aria-hidden="true" className="size-10 sm:size-11">
                        <AvatarFallback className="font-semibold text-foreground">{avatar}</AvatarFallback>
                    </Avatar>
                ) : null}
                <div className="flex min-w-0 flex-col gap-1">
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    {description ? <p className="text-muted-foreground">{description}</p> : null}
                    {children}
                </div>
            </div>
            {secondary}
            <div className="hidden sm:contents">{primary}</div>
            {more && more.length > 0 ? <ActionMenu actions={more} label={t.common.more} /> : null}
            {primary ? (
                // On a phone the one primary action sits at the foot of the screen, under the thumb.
                <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-background p-3 sm:hidden [&>*]:w-full">
                    {primary}
                </div>
            ) : null}
        </header>
    );
}
