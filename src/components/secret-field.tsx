// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useId } from 'react';

import { StatusBadge } from '@/components/status-badge';
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useMessages } from '@/i18n';

/** What saving does to a write-only secret: keep it, set it from a value or a file, or clear it. */
export type SecretMode = 'keep' | 'value' | 'file' | 'clear';

/** A secret as the reader is changing it: the mode, the new value and the file path. */
export type SecretDraft = { mode: SecretMode; value: string; file: string };

/**
 * The modes a secret offers. Keep stays while one is set, and for an optional secret that is not
 * set it leaves it unset; Clear is offered only while an optional secret is set.
 */
export function secretModes(set: boolean, required: boolean): SecretMode[] {
    const keep: SecretMode[] = set || !required ? ['keep'] : [];
    const clear: SecretMode[] = set && !required ? ['clear'] : [];
    return [...keep, 'value', 'file', ...clear];
}

/** The ids that describe a control, or none. */
function described(...ids: (string | false)[]): string | undefined {
    return ids.filter(Boolean).join(' ') || undefined;
}

/** The draft a form starts from: Keep, or Set a value for a required secret that is not set. */
export function secretDraft(set: boolean, required: boolean): SecretDraft {
    return { mode: secretModes(set, required)[0] ?? 'value', value: '', file: '' };
}

/**
 * A secret the server writes and never shows back: an OAuth client secret, a password, a client
 * certificate with its key. It draws the secret's name and whether it is set, never its value, and
 * a choice of what saving does, drawn as shadcn's choice cards, two to a row once the field is
 * 20 rem wide. A new value goes in a password input (`new-password`), or a textarea for a PEM when
 * `multiline`; leaving Set a value empties the value, so a typed secret does not stay in the
 * draft. `lines` replaces the package's line under a mode where the product says more. An error
 * marks the input and keeps the words in ink.
 */
export function SecretField({
    label,
    name,
    set,
    required = false,
    multiline = false,
    hint,
    lines,
    value,
    onChange,
    error,
}: Readonly<{
    label: string;
    name: string;
    set: boolean;
    required?: boolean;
    multiline?: boolean;
    hint?: string;
    lines?: Partial<Record<SecretMode, string>>;
    value: SecretDraft;
    onChange: (draft: SecretDraft) => void;
    error?: string;
}>) {
    const t = useMessages().secretField;
    const id = useId();
    const modes = secretModes(set, required);
    const word = (mode: SecretMode) => (mode === 'keep' && !set ? t.leaveUnset : t.modes[mode]);
    const line = lines?.[value.mode] ?? (value.mode === 'keep' && !set ? t.lines.unset : t.lines[value.mode]);
    const entry = value.mode === 'value' || value.mode === 'file';
    const errorId = error ? `${id}-error` : false;
    const choose = (next: unknown) => {
        if (typeof next !== 'string' || !modes.includes(next as SecretMode)) return;
        const mode = next as SecretMode;
        onChange({ ...value, mode, value: mode === 'value' ? value.value : '' });
    };
    return (
        <Field data-slot="secret-field">
            <div className="flex flex-wrap items-center gap-2">
                <span id={`${id}-label`} className="text-sm leading-snug font-medium">
                    {label}
                </span>
                <StatusBadge tone={set ? 'ok' : 'neutral'}>{set ? t.set : t.notSet}</StatusBadge>
            </div>
            <div className="@container/secret">
                <RadioGroup
                    aria-labelledby={`${id}-label`}
                    aria-describedby={described(`${id}-line`, !entry && errorId)}
                    name={`${name}-mode`}
                    value={value.mode}
                    onValueChange={choose}
                    className="grid gap-2 @xs/secret:grid-cols-2"
                >
                    {modes.map((mode) => (
                        <FieldLabel
                            key={mode}
                            htmlFor={`${id}-mode-${mode}`}
                            className="*:data-[slot=field]:px-3 *:data-[slot=field]:py-2"
                        >
                            <Field orientation="horizontal" className="items-center">
                                <RadioGroupItem value={mode} id={`${id}-mode-${mode}`} />
                                <FieldTitle>{word(mode)}</FieldTitle>
                            </Field>
                        </FieldLabel>
                    ))}
                </RadioGroup>
            </div>
            <FieldDescription id={`${id}-line`}>{line}</FieldDescription>
            {value.mode === 'value' ? (
                <>
                    <FieldLabel htmlFor={`${id}-value`} id={`${id}-value-label`}>
                        {t.value}
                    </FieldLabel>
                    {multiline ? (
                        <Textarea
                            id={`${id}-value`}
                            name={name}
                            aria-labelledby={`${id}-label ${id}-value-label`}
                            aria-describedby={described(hint ? `${id}-hint` : false, errorId)}
                            aria-invalid={error ? true : undefined}
                            className="font-mono text-xs"
                            value={value.value}
                            onChange={(event) => onChange({ ...value, value: event.target.value })}
                            autoComplete="off"
                            spellCheck={false}
                        />
                    ) : (
                        <Input
                            id={`${id}-value`}
                            name={name}
                            type="password"
                            aria-labelledby={`${id}-label ${id}-value-label`}
                            aria-describedby={described(hint ? `${id}-hint` : false, errorId)}
                            aria-invalid={error ? true : undefined}
                            value={value.value}
                            onChange={(event) => onChange({ ...value, value: event.target.value })}
                            autoComplete="new-password"
                        />
                    )}
                    {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
                </>
            ) : null}
            {value.mode === 'file' ? (
                <>
                    <FieldLabel htmlFor={`${id}-file`} id={`${id}-file-label`}>
                        {t.file}
                    </FieldLabel>
                    <Input
                        id={`${id}-file`}
                        name={`${name}-file`}
                        aria-labelledby={`${id}-label ${id}-file-label`}
                        aria-describedby={described(`${id}-file-hint`, errorId)}
                        aria-invalid={error ? true : undefined}
                        className="font-mono"
                        value={value.file}
                        onChange={(event) => onChange({ ...value, file: event.target.value })}
                        autoComplete="off"
                        spellCheck={false}
                    />
                    <FieldDescription id={`${id}-file-hint`}>{t.fileHint}</FieldDescription>
                </>
            ) : null}
            {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
        </Field>
    );
}
