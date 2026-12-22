// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { cn } from 'cn';

import type { Tone } from '@/components/status-badge';

const dot: Record<Tone, string> = {
    ok: 'bg-ok',
    warn: 'bg-warn',
    bad: 'bg-bad',
    info: 'bg-info',
    neutral: 'bg-neutral',
};

// A late or failed state colours its word too; every other word stays muted.
const word: Partial<Record<Tone, string>> = { warn: 'text-warn', bad: 'text-bad' };

/**
 * A state as a flow draws it: a dot in the state's tone and the word beside it, so the state
 * never rests on colour alone (WCAG 2.2 SC 1.4.1). With no tone the mark is a small dashed box, as a
 * step that is planned or not reached is drawn.
 */
export function StateLine({
    tone,
    children,
    className,
}: Readonly<{ tone?: Tone; children: string; className?: string }>) {
    return (
        <span
            className={cn(
                'flex min-w-0 items-center gap-1.5 text-xs leading-4',
                (tone && word[tone]) ?? 'text-muted-foreground',
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'h-2 flex-none',
                    tone
                        ? cn('w-2 rounded-full', dot[tone])
                        : 'w-3 rounded-[2px] border border-dashed border-muted-foreground',
                )}
            />
            <span title={children} className="min-w-0 truncate">
                {children}
            </span>
        </span>
    );
}
