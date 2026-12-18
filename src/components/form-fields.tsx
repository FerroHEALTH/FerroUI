// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { useId } from 'react';

import {
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
    FieldLegend,
    FieldSet,
    FieldTitle,
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';

/** One choice of a set: its value, its name and one line on what it means. */
export type Choice = { value: string; title: string; description?: string };

/** A set of exclusive choices drawn as shadcn's choice cards, each with its one line. */
export function ChoiceField({
    legend,
    name,
    choices,
    value,
    onChange,
}: Readonly<{
    legend: string;
    name: string;
    choices: readonly Choice[];
    value: string;
    onChange: (value: string) => void;
}>) {
    const id = useId();
    return (
        <FieldSet>
            <FieldLegend id={`${id}-legend`} variant="label">
                {legend}
            </FieldLegend>
            <RadioGroup
                aria-labelledby={`${id}-legend`}
                name={name}
                value={value}
                onValueChange={(next: unknown) => typeof next === 'string' && onChange(next)}
                className="grid gap-3 sm:grid-cols-3"
            >
                {choices.map((choice) => (
                    <FieldLabel key={choice.value} htmlFor={`${id}-${choice.value}`}>
                        <Field orientation="horizontal">
                            <FieldContent>
                                <FieldTitle>{choice.title}</FieldTitle>
                                {choice.description ? <FieldDescription>{choice.description}</FieldDescription> : null}
                            </FieldContent>
                            <RadioGroupItem value={choice.value} id={`${id}-${choice.value}`} />
                        </Field>
                    </FieldLabel>
                ))}
            </RadioGroup>
        </FieldSet>
    );
}

/** An on or off setting: its label, one line on what it does, and the switch. */
export function SwitchField({
    label,
    description,
    name,
    checked,
    onChange,
}: Readonly<{
    label: string;
    description?: string;
    name: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}>) {
    const id = useId();
    return (
        <Field orientation="horizontal">
            <FieldContent>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {description ? <FieldDescription>{description}</FieldDescription> : null}
            </FieldContent>
            <Switch id={id} name={name} checked={checked} onCheckedChange={(next: boolean) => onChange(next)} />
        </Field>
    );
}
