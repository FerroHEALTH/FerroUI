// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';

/** One segment: the value it chooses and its word. */
export type Segment = { value: string; label: string };

/**
 * A one-of choice compact enough to sit beside a search field: Base UI's radio group drawn as
 * shadcn's tabs list, named by `label`, with the arrow keys of the WAI-ARIA radio group pattern.
 */
export function SegmentedChoice({
    label,
    name,
    choices,
    value,
    onChange,
}: Readonly<{
    label: string;
    name: string;
    choices: readonly Segment[];
    value: string;
    onChange: (value: string) => void;
}>) {
    return (
        <RadioGroupPrimitive
            data-slot="segmented-choice"
            aria-label={label}
            name={name}
            value={value}
            onValueChange={(next: unknown) => typeof next === 'string' && onChange(next)}
            className="inline-flex h-9 w-fit items-center rounded-lg bg-muted p-[3px] text-muted-foreground"
        >
            {choices.map((choice) => (
                <RadioPrimitive.Root
                    key={choice.value}
                    value={choice.value}
                    className="inline-flex h-full items-center justify-center rounded-md border border-transparent px-2.5 text-sm font-medium whitespace-nowrap outline-none transition-colors hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-background data-checked:text-foreground data-checked:shadow-sm dark:data-checked:border-input dark:data-checked:bg-input/30"
                >
                    {choice.label}
                </RadioPrimitive.Root>
            ))}
        </RadioGroupPrimitive>
    );
}
