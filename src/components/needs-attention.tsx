// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ChevronRightIcon } from 'lucide-react';

import { AppLink } from '@/components/link';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Card } from '@/components/ui/card';
import { Item, ItemActions, ItemContent, ItemDescription, ItemSeparator, ItemTitle } from '@/components/ui/item';
import { useMessages } from '@/i18n';

/** One thing that needs a person: what it is, where it sits, its state, and the page that handles it. */
export type AttentionItem = { id: string; title: string; meta?: string; tone: Tone; state: string; href: string };

/**
 * The "Needs attention" list of an overview: each row a link to the page that deals with it, with
 * its state as a badge. When nothing needs attention it draws its heading and the quiet line
 * `empty`, or nothing at all without one.
 */
export function NeedsAttention({
    items,
    title,
    viewAllHref,
    empty,
}: Readonly<{ items: readonly AttentionItem[]; title?: string; viewAllHref?: string; empty?: string }>) {
    const t = useMessages();
    if (items.length === 0 && !empty) return null;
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
            {items.length === 0 ? (
                <p className="text-sm text-muted-foreground">{empty}</p>
            ) : (
                <Card className="py-0">
                    <ul className="flex w-full flex-col">
                        {items.map((item, index) => (
                            <li key={item.id}>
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
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </section>
    );
}
