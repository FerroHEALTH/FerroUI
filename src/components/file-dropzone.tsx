// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { FileIcon, UploadIcon, XIcon } from 'lucide-react';
import { useId, useRef, useState, type DragEvent } from 'react';
import { cn } from 'cn';

import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { useFormat, useMessages } from '@/i18n';

/**
 * A file field that takes a dropped file or a chosen one. The native file input carries the label,
 * the description and the error, so the keyboard and a screen reader reach it as a file field; the
 * dashed area around it takes a drop. A chosen file shows its name and size with a Remove button,
 * which hands focus back to the input.
 */
export function FileDropzone({
    label,
    description,
    accept,
    name,
    file,
    onChange,
    error,
}: Readonly<{
    label: string;
    description?: string;
    accept?: string;
    name?: string;
    file: File | null;
    onChange: (file: File | null) => void;
    error?: string;
}>) {
    const t = useMessages().fileDropzone;
    const { bytes } = useFormat();
    const id = useId();
    const input = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    const described = [description ? `${id}-description` : null, error ? `${id}-error` : null].filter(Boolean);
    const drag = (event: DragEvent<HTMLDivElement>, entering: boolean) => {
        event.preventDefault();
        setOver(entering);
    };
    const drop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setOver(false);
        const dropped = event.dataTransfer.files[0];
        if (dropped) onChange(dropped);
    };
    const remove = () => {
        if (input.current) {
            input.current.value = '';
            input.current.focus();
        }
        onChange(null);
    };
    return (
        <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <div
                data-slot="file-dropzone"
                data-over={over || undefined}
                onDragEnter={(event) => drag(event, true)}
                onDragOver={(event) => drag(event, true)}
                onDragLeave={(event) => drag(event, false)}
                onDrop={drop}
                className={cn(
                    'flex flex-col items-center gap-2 rounded-lg border border-dashed border-input p-5 text-center text-foreground',
                    'has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50',
                    'data-over:border-ring data-over:bg-muted/50',
                    error && 'border-destructive',
                )}
            >
                <UploadIcon aria-hidden="true" className="size-5 text-muted-foreground" />
                <span className="font-medium">{t.drop}</span>
                {description ? (
                    <span id={`${id}-description`} className="text-sm text-muted-foreground">
                        {description}
                    </span>
                ) : null}
                <input
                    ref={input}
                    id={id}
                    type="file"
                    name={name}
                    accept={accept}
                    aria-describedby={described.length > 0 ? described.join(' ') : undefined}
                    aria-invalid={error ? true : undefined}
                    onChange={(event) => onChange(event.target.files?.[0] ?? null)}
                    className="sr-only"
                />
                <span
                    aria-hidden="true"
                    onClick={() => input.current?.click()}
                    className={cn(buttonVariants({ variant: 'outline' }), 'cursor-pointer')}
                >
                    {t.choose}
                </span>
            </div>
            {file ? (
                <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                    <FileIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{file.name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{bytes(file.size)}</span>
                    </span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="ml-auto"
                        aria-label={t.remove(file.name)}
                        onClick={remove}
                    >
                        <XIcon aria-hidden="true" />
                    </Button>
                </div>
            ) : null}
            {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
        </Field>
    );
}
