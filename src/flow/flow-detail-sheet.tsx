// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

/**
 * The full details of the picked node in a side sheet: its kind, its title, a line under it, and
 * whatever the console puts in the body. The graph stays as it was behind it.
 */
export function FlowDetailSheet({
    open,
    onOpenChange,
    kind,
    title,
    description,
    children,
}: Readonly<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    kind: string;
    title: string;
    description?: string;
    children: ReactNode;
}>) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="sm:max-w-md">
                <SheetHeader>
                    <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {kind}
                    </span>
                    <SheetTitle>{title}</SheetTitle>
                    {description ? <SheetDescription>{description}</SheetDescription> : null}
                </SheetHeader>
                <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4">{children}</div>
            </SheetContent>
        </Sheet>
    );
}
