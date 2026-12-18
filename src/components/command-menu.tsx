// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { EyeIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { useMessages } from '@/i18n';

/** One entry of the command menu: a page or a record to open, or an action to run. */
export type CommandEntry = {
    id: string;
    title: string;
    description?: string;
    icon?: ReactNode;
    keywords?: string[];
} & ({ href: string; onSelect?: undefined } | { href?: undefined; onSelect: () => void });

/** A titled group of entries; `note` is one muted line under them, such as that opening a record is logged. */
export type CommandSection = { heading: string; entries: readonly CommandEntry[]; note?: string };

/** Opens and closes the menu on Ctrl or Cmd and K, anywhere on the page. */
export function useCommandShortcut(setOpen: (change: (was: boolean) => boolean) => void) {
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen((was) => !was);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [setOpen]);
}

/**
 * The ⌘K menu, shadcn's command dialog: pages, actions and records in sections the console passes.
 * With `onQueryChange` the console searches its records on the server and the menu shows what it
 * sends back as it is; without it the menu filters its entries itself.
 */
export function CommandMenu({
    open,
    onOpenChange,
    sections,
    onNavigate,
    query,
    onQueryChange,
}: Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    sections: readonly CommandSection[];
    onNavigate: (href: string) => void;
    query?: string;
    onQueryChange?: (query: string) => void;
}>) {
    const t = useMessages();
    const run = (entry: CommandEntry) => {
        onOpenChange(false);
        if (entry.href === undefined) entry.onSelect();
        else onNavigate(entry.href);
    };
    return (
        <CommandDialog
            open={open}
            onOpenChange={onOpenChange}
            title={t.command.title}
            description={t.command.placeholder}
        >
            <Command shouldFilter={onQueryChange === undefined}>
                <CommandInput placeholder={t.command.placeholder} value={query} onValueChange={onQueryChange} />
                <CommandList className="max-h-96">
                    <CommandEmpty>{t.command.nothing}</CommandEmpty>
                    {sections.map((section) => (
                        <CommandGroup key={section.heading} heading={section.heading}>
                            {section.entries.map((entry) => (
                                <CommandItem
                                    key={entry.id}
                                    value={`${section.heading} ${entry.title} ${entry.id}`}
                                    keywords={entry.keywords}
                                    onSelect={() => run(entry)}
                                >
                                    {entry.icon}
                                    <span className="flex min-w-0 flex-col">
                                        <span className="truncate">{entry.title}</span>
                                        {entry.description ? (
                                            <span className="truncate text-xs text-muted-foreground">
                                                {entry.description}
                                            </span>
                                        ) : null}
                                    </span>
                                </CommandItem>
                            ))}
                            {section.note ? (
                                <p className="flex items-center gap-1.5 px-2 py-1 text-xs text-muted-foreground">
                                    <EyeIcon aria-hidden="true" className="size-3.5" />
                                    {section.note}
                                </p>
                            ) : null}
                        </CommandGroup>
                    ))}
                </CommandList>
            </Command>
        </CommandDialog>
    );
}
