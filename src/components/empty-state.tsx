// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

/**
 * What a list or a page shows when it holds nothing yet: shadcn's Empty with an icon, a title, one
 * line, what the reader needs to start (such as the addresses to send to) and the first action.
 */
export function EmptyState({
    icon,
    title,
    description,
    children,
    action,
}: Readonly<{ icon: ReactNode; title: string; description?: string; children?: ReactNode; action?: ReactNode }>) {
    return (
        <Empty>
            <EmptyHeader>
                <EmptyMedia variant="icon">{icon}</EmptyMedia>
                <EmptyTitle>{title}</EmptyTitle>
                {description ? <EmptyDescription>{description}</EmptyDescription> : null}
            </EmptyHeader>
            {children || action ? (
                <EmptyContent>
                    {children}
                    {action ? <div className="flex flex-wrap justify-center gap-2">{action}</div> : null}
                </EmptyContent>
            ) : null}
        </Empty>
    );
}
