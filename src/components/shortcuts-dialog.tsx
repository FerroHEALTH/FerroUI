// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AppLink } from '@/components/link';
import { ShortcutList, type ShortcutGroup } from '@/components/shortcut-keys';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMessages } from '@/i18n';

/**
 * Tells a single-key shortcut's press (no Command, Control or Alt, and outside a field the person
 * types in) from any other key press.
 */
export function isSingleKey(event: KeyboardEvent): boolean {
    const target = event.target;
    const typing =
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
    return !typing && !event.metaKey && !event.ctrlKey && !event.altKey;
}

/** The `?` dialog: every keyboard shortcut of the product, in groups, with a link to Preferences. */
export function ShortcutsDialog({
    open,
    onOpenChange,
    groups,
    singleKey,
    preferencesHref,
}: Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: readonly ShortcutGroup[];
    singleKey: boolean;
    preferencesHref: string;
}>) {
    const t = useMessages();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{t.shortcuts.title}</DialogTitle>
                    <DialogDescription>
                        <AppLink href={preferencesHref} className="underline underline-offset-4">
                            {singleKey ? t.shortcuts.on : t.shortcuts.off}
                        </AppLink>
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 sm:grid-cols-2">
                    {groups.map((group) => (
                        <section key={group.heading} className="flex flex-col gap-1">
                            <h3 className="text-sm font-medium">{group.heading}</h3>
                            <ShortcutList shortcuts={group.shortcuts} />
                        </section>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
