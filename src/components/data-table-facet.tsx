// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { CirclePlusIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useMessages } from '@/i18n';

/** One value a list can be filtered on, with how many rows carry it when the server says. */
export type FacetOption = { value: string; label: string; count?: number };

/**
 * A filter of the data table's toolbar, the faceted filter of shadcn's tasks example: a dashed
 * button that opens the values to pick; the server filters on what is picked.
 */
export function DataTableFacet({
    title,
    options,
    selected,
    onChange,
    clearLabel,
}: Readonly<{
    title: string;
    options: readonly FacetOption[];
    selected: readonly string[];
    onChange: (selected: string[]) => void;
    clearLabel: string;
}>) {
    const t = useMessages();
    const picked = new Set(selected);
    const toggle = (value: string) =>
        onChange(picked.has(value) ? selected.filter((each) => each !== value) : [...selected, value]);
    return (
        <Popover>
            <PopoverTrigger render={<Button variant="outline" size="sm" className="border-dashed" />}>
                <CirclePlusIcon aria-hidden="true" />
                {title}
                {selected.length > 0 ? (
                    <>
                        <Separator orientation="vertical" className="mx-1 data-vertical:h-4" />
                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                            {selected.length}
                        </Badge>
                    </>
                ) : null}
            </PopoverTrigger>
            <PopoverContent className="w-56 p-0" align="start">
                <Command>
                    <CommandInput placeholder={title} />
                    <CommandList>
                        <CommandEmpty>{t.command.nothing}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.label}
                                    data-checked={picked.has(option.value)}
                                    onSelect={() => toggle(option.value)}
                                >
                                    {option.label}
                                    {picked.has(option.value) ? (
                                        <span className="sr-only">{t.common.selected}</span>
                                    ) : null}
                                    {option.count === undefined ? null : (
                                        <span className="ml-auto font-mono text-xs text-muted-foreground">
                                            {option.count}
                                        </span>
                                    )}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        {selected.length > 0 ? (
                            <>
                                <CommandSeparator />
                                <CommandGroup>
                                    <CommandItem onSelect={() => onChange([])} className="justify-center text-center">
                                        {clearLabel}
                                    </CommandItem>
                                </CommandGroup>
                            </>
                        ) : null}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
