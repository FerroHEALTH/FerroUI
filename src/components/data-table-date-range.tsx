// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { CalendarIcon } from 'lucide-react';
import type { DateRange } from 'react-day-picker';
import { enGB, nl } from 'react-day-picker/locale';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useFormat, useLocale } from '@/i18n';

/** A range of calendar days, both ends ISO days (`YYYY-MM-DD`) and included; one day has `from` equal to `to`. */
export type DayRange = { from: string; to: string };

// The ISO day of a calendar day the picker hands over, which it gives as local midnight.
function isoDay(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

// The local midnight the picker shows for an ISO day.
function localDay(day: string): Date {
    const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
    return new Date(year, month - 1, date);
}

/**
 * A filter of the data table's toolbar by a range of days: a dashed button in the facet's look that
 * names the chosen days, opening shadcn's calendar in range mode. The server filters on the days.
 */
export function DataTableDateRange({
    title,
    value,
    onChange,
    clearLabel,
}: Readonly<{
    title: string;
    value: DayRange | null;
    onChange: (value: DayRange | null) => void;
    clearLabel: string;
}>) {
    const format = useFormat();
    const locale = useLocale();
    const chosen = value ? format.dayRange(value.from, value.to) : null;
    const pick = (range: DateRange | undefined) =>
        onChange(range?.from ? { from: isoDay(range.from), to: isoDay(range.to ?? range.from) } : null);
    return (
        <Popover>
            <PopoverTrigger render={<Button variant="outline" size="sm" className="border-dashed" />}>
                <CalendarIcon aria-hidden="true" />
                {title}
                {chosen ? (
                    <>
                        <Separator orientation="vertical" className="mx-1 data-vertical:h-4" />
                        <span className="font-normal">{chosen}</span>
                    </>
                ) : null}
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start" aria-label={title}>
                <Calendar
                    mode="range"
                    locale={locale.toLowerCase().startsWith('nl') ? nl : enGB}
                    selected={value ? { from: localDay(value.from), to: localDay(value.to) } : undefined}
                    defaultMonth={value ? localDay(value.from) : undefined}
                    onSelect={pick}
                />
                {value ? (
                    <div className="border-t p-1">
                        <Button variant="ghost" size="sm" className="w-full" onClick={() => onChange(null)}>
                            {clearLabel}
                        </Button>
                    </div>
                ) : null}
            </PopoverContent>
        </Popover>
    );
}
