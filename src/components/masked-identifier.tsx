// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { cn } from 'cn';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMessages } from '@/i18n';

/** The dots that stand for the hidden characters of a masked identifier. */
const dots = '••••';

/**
 * A national or other sensitive identifier, masked until the reader asks, drawn as four dots and
 * `last`, the last characters the server sends (`•••• 4821`), and read as "ending in 4821".
 * `reveal` asks the server, which logs the reveal and returns the value, or null when it refuses
 * and the console says why.
 * An icon button named by `label` reveals and hides it, on one line with the masked value.
 * The value lives only in this component's state and is masked again after `seconds`.
 */
export function MaskedIdentifier({
    last,
    label,
    reveal,
    seconds = 15,
}: Readonly<{ last: string; label: string; reveal: () => Promise<string | null>; seconds?: number }>) {
    const t = useMessages();
    const [revealed, setRevealed] = useState<{ value: string; left: number } | null>(null);

    useEffect(() => {
        if (revealed === null) return;
        const timer = setTimeout(
            () => setRevealed(revealed.left > 1 ? { value: revealed.value, left: revealed.left - 1 } : null),
            1000,
        );
        return () => clearTimeout(timer);
    }, [revealed]);

    const show = async () => {
        const value = await reveal();
        setRevealed(value === null ? null : { value, left: seconds });
    };

    // One button for both states, so the focus stays on it when the value shows.
    const [name, Icon, press] = revealed
        ? ([t.identifier.hideLabel(label), EyeOffIcon, () => setRevealed(null)] as const)
        : ([t.identifier.revealLabel(label), EyeIcon, show] as const);

    return (
        <span className={cn('inline-flex max-w-full items-center gap-x-1', revealed && 'flex-wrap')}>
            <code className={cn('font-mono text-sm', revealed ? 'min-w-0 wrap-anywhere' : 'whitespace-nowrap')}>
                {revealed ? (
                    revealed.value
                ) : (
                    <>
                        <span aria-hidden="true">{`${dots} ${last}`}</span>
                        <span className="sr-only">{t.identifier.endingIn(last)}</span>
                    </>
                )}
            </code>
            <Tooltip>
                <TooltipTrigger
                    render={<Button type="button" variant="ghost" size="icon-xs" aria-label={name} onClick={press} />}
                >
                    <Icon aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent>{name}</TooltipContent>
            </Tooltip>
            {revealed ? (
                <span className="text-xs whitespace-nowrap text-muted-foreground">
                    {t.identifier.hidesIn(revealed.left)}
                </span>
            ) : null}
        </span>
    );
}
