// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { EllipsisIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { AppLink } from '@/components/link';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * One action of a More or row menu: a link or a handler. A destructive action comes last, after a
 * separator, in the destructive tone; its label ends in an ellipsis when a confirmation follows.
 */
export type MenuAction = { id: string; label: string; icon?: ReactNode; destructive?: boolean } & (
    | { href: string; onSelect?: undefined }
    | { href?: undefined; onSelect: () => void }
);

function Entry({ action }: Readonly<{ action: MenuAction }>) {
    const variant = action.destructive ? 'destructive' : 'default';
    return action.href === undefined ? (
        <DropdownMenuItem variant={variant} onClick={action.onSelect}>
            {action.icon}
            {action.label}
        </DropdownMenuItem>
    ) : (
        <DropdownMenuItem variant={variant} render={<AppLink href={action.href} />}>
            {action.icon}
            {action.label}
        </DropdownMenuItem>
    );
}

/** The ⋯ menu that holds every action but the page's one primary action, and each row's actions. */
export function ActionMenu({
    actions,
    label,
    size = 'icon',
}: Readonly<{ actions: readonly MenuAction[]; label: string; size?: 'icon' | 'icon-sm' }>) {
    const plain = actions.filter((action) => !action.destructive);
    const destructive = actions.filter((action) => action.destructive);
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant={size === 'icon' ? 'outline' : 'ghost'} size={size} aria-label={label} />}
            >
                <EllipsisIcon aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuGroup>
                    {plain.map((action) => (
                        <Entry key={action.id} action={action} />
                    ))}
                </DropdownMenuGroup>
                {plain.length > 0 && destructive.length > 0 ? <DropdownMenuSeparator /> : null}
                {destructive.length > 0 ? (
                    <DropdownMenuGroup>
                        {destructive.map((action) => (
                            <Entry key={action.id} action={action} />
                        ))}
                    </DropdownMenuGroup>
                ) : null}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
