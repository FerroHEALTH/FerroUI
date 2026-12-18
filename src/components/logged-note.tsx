// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { EyeIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from 'cn';

import { useMessages } from '@/i18n';

/** The one muted line that tells a reader this view or this refusal is recorded in the audit trail. */
export function LoggedNote({ children, className }: Readonly<{ children?: ReactNode; className?: string }>) {
    const t = useMessages();
    return (
        <p role="note" className={cn('flex items-center gap-1.5 text-sm text-muted-foreground', className)}>
            <EyeIcon aria-hidden="true" className="size-4 shrink-0" />
            {children ?? t.common.logged}
        </p>
    );
}
