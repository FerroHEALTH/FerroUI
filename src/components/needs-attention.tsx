// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ChevronRightIcon } from 'lucide-react';

import { AppLink } from '@/components/link';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Card } from '@/components/ui/card';
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemSeparator,
    ItemTitle,
} from '@/components/ui/item';
import { useMessages } from '@/i18n';

/** One thing that needs a person: what it is, where it sits, its state, and the page that handles it. */
export type AttentionItem = { id: string; title: string; meta?: string; tone: Tone; state: string; href: string };

/**
 * The "Needs attention" list an overview opens with: each row a link to the page that deals with it,
 * with its state as a badge. It shows nothing when nothing needs attention.
 */
export function NeedsAttention({
    items,
    title,
    viewAllHref,
}: Readonly<{ items: readonly AttentionItem[]; title?: string; viewAllHref?: string }>) {
    const t = useMessages();
    if (items.length === 0) return null;
    return (
        <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
                <h2 className="mr-auto text-base font-semibold">{title ?? t.attention.title}</h2>
                {viewAllHref ? (
                    <AppLink href={viewAllHref} className="text-sm text-muted-foreground hover:text-foreground">
                        {t.attention.viewAll}
                    </AppLink>
                ) : null}
            </div>
            <Card className="py-0">
                <ItemGroup>
                    {items.map((item, index) => (
                        <div key={item.id}>
                            {index > 0 ? <ItemSeparator className="my-0" /> : null}
                            <Item render={<AppLink href={item.href} />} className="rounded-none">
                                <ItemContent className="min-w-0">
                                    <ItemTitle>{item.title}</ItemTitle>
                                    {item.meta ? <ItemDescription>{item.meta}</ItemDescription> : null}
                                </ItemContent>
                                <ItemActions>
                                    <StatusBadge tone={item.tone}>{item.state}</StatusBadge>
                                    <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                                </ItemActions>
                            </Item>
                        </div>
                    ))}
                </ItemGroup>
            </Card>
        </section>
    );
}
