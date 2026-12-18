// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { SearchIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import type { NavArea } from '@/components/nav-main';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { useMessages } from '@/i18n';

/** The search of the header: shadcn's command dialog over the product's areas and pages, opened with Ctrl or Cmd and K. */
export function CommandMenu({ areas, onNavigate }: { areas: NavArea[]; onNavigate: (url: string) => void }) {
    const [open, setOpen] = useState(false);
    const t = useMessages();

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setOpen((was) => !was);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    const go = (url: string) => {
        setOpen(false);
        onNavigate(url);
    };

    return (
        <>
            <Button variant="outline" size="sm" className="gap-2 text-muted-foreground" onClick={() => setOpen(true)}>
                <SearchIcon aria-hidden="true" />
                <span>{t.shell.search}</span>
                <Kbd className="hidden sm:inline-flex">Ctrl K</Kbd>
            </Button>
            <CommandDialog
                open={open}
                onOpenChange={setOpen}
                title={t.shell.search}
                description={t.shell.searchPlaceholder}
            >
                <Command>
                    <CommandInput placeholder={t.shell.searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{t.shell.searchNothing}</CommandEmpty>
                        {areas.map((area) => (
                            <CommandGroup key={area.url} heading={area.title}>
                                {(area.items?.length ? area.items : [area]).map((page) => (
                                    <CommandItem
                                        key={page.url}
                                        value={`${area.title} ${page.title}`}
                                        onSelect={() => go(page.url)}
                                    >
                                        {page.title}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        ))}
                    </CommandList>
                </Command>
            </CommandDialog>
        </>
    );
}
