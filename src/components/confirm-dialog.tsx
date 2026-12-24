// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { useId, useState, type ReactNode } from 'react';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/i18n';

/**
 * The confirmation before an action that changes or removes something: what happens, what stays,
 * and, for what cannot be undone, the word the reader types before the button acts.
 * `typeToConfirmLabel` says what that word is ("Type the first 8 characters of the EHR id:"), and
 * the expected text follows it in monospace.
 */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    onConfirm,
    destructive,
    typeToConfirm,
    typeToConfirmLabel,
    processing,
    children,
}: Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
    destructive?: boolean;
    typeToConfirm?: string;
    typeToConfirmLabel?: string;
    processing?: boolean;
    children?: ReactNode;
}>) {
    const t = useMessages();
    const id = useId();
    const [typed, setTyped] = useState('');
    const ready = typeToConfirm === undefined || typed === typeToConfirm;
    const change = (next: boolean) => {
        if (!next) setTyped('');
        onOpenChange(next);
    };
    return (
        <AlertDialog open={open} onOpenChange={change}>
            <AlertDialogContent>
                <AlertDialogHeader className="gap-0">
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                </AlertDialogHeader>
                {/* Beside the header, 6 px under the title: a long description scrolls and the title stays. */}
                <AlertDialogDescription className="-mt-4.5 text-center sm:text-left">
                    {description}
                </AlertDialogDescription>
                {typeToConfirm === undefined ? null : (
                    <Field>
                        <FieldLabel htmlFor={id}>
                            {typeToConfirmLabel === undefined ? (
                                t.confirm.typeToConfirm(typeToConfirm)
                            ) : (
                                <span>
                                    {typeToConfirmLabel} <span className="font-mono">{typeToConfirm}</span>
                                </span>
                            )}
                        </FieldLabel>
                        <Input
                            id={id}
                            value={typed}
                            onChange={(event) => setTyped(event.target.value)}
                            autoComplete="off"
                            spellCheck={false}
                            className="font-mono"
                        />
                    </Field>
                )}
                {children ? <div className="text-sm text-foreground">{children}</div> : null}
                <AlertDialogFooter>
                    <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
                    <AlertDialogAction
                        variant={destructive ? 'destructive' : 'default'}
                        disabled={!ready || processing}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
