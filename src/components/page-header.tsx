// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { ActionMenu, type MenuAction } from '@/components/action-menu';
import { useMessages } from '@/i18n';

/**
 * The head of a page: its title, at most one short line, the one primary action, the secondary
 * buttons, and every other action in the More menu.
 */
export function PageHeader({
    title,
    description,
    primary,
    secondary,
    more,
    children,
}: Readonly<{
    title: string;
    description?: ReactNode;
    primary?: ReactNode;
    secondary?: ReactNode;
    more?: readonly MenuAction[];
    children?: ReactNode;
}>) {
    const t = useMessages();
    return (
        <header className="flex flex-wrap items-end gap-2">
            <div className="mr-auto flex min-w-0 flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                {description ? <p className="text-muted-foreground">{description}</p> : null}
                {children}
            </div>
            {secondary}
            {primary}
            {more && more.length > 0 ? <ActionMenu actions={more} label={t.common.more} /> : null}
        </header>
    );
}
