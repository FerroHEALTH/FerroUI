// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { Kbd, KbdGroup } from '@/components/ui/kbd';

/** One keyboard shortcut: what it does and the keys pressed one after the other. */
export type Shortcut = { label: string; keys: readonly string[] };

/** A titled group of shortcuts. */
export type ShortcutGroup = { heading: string; shortcuts: readonly Shortcut[] };

/** The keys of a shortcut, each in its own key cap. */
export function ShortcutKeys({ keys }: Readonly<{ keys: readonly string[] }>) {
    return (
        <KbdGroup>
            {keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
            ))}
        </KbdGroup>
    );
}

/** Shortcuts as rows of what they do and their keys, the list the dialog, Help and Preferences show. */
export function ShortcutList({ shortcuts }: Readonly<{ shortcuts: readonly Shortcut[] }>) {
    return (
        <dl className="flex flex-col">
            {shortcuts.map((shortcut) => (
                <div key={shortcut.label} className="flex items-center gap-4 border-b py-2 text-sm last:border-b-0">
                    <dt className="mr-auto min-w-0 [overflow-wrap:anywhere]">{shortcut.label}</dt>
                    <dd className="shrink-0">
                        <ShortcutKeys keys={shortcut.keys} />
                    </dd>
                </div>
            ))}
        </dl>
    );
}
