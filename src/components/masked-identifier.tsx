// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useMessages } from '@/i18n';

/** The dots that stand for the hidden characters of a masked identifier. */
const dots = '••••';

/**
 * A national or other sensitive identifier, masked until the reader asks, drawn as four dots and
 * `last`, the last characters the server sends (`•••• 4821`), and read as "ending in 4821".
 * `reveal` asks the server, which logs the reveal and returns the value, or null when it refuses
 * and the console says why.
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

    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <code className="font-mono text-sm">
                {revealed === null ? (
                    <>
                        <span aria-hidden="true">{`${dots} ${last}`}</span>
                        <span className="sr-only">{t.identifier.endingIn(last)}</span>
                    </>
                ) : (
                    revealed.value
                )}
            </code>
            {revealed === null ? (
                <Button variant="outline" size="xs" onClick={show} aria-label={t.identifier.revealLabel(label)}>
                    <EyeIcon aria-hidden="true" />
                    {t.identifier.reveal}
                </Button>
            ) : (
                <>
                    <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setRevealed(null)}
                        aria-label={t.identifier.hideLabel(label)}
                    >
                        <EyeOffIcon aria-hidden="true" />
                        {t.identifier.hide}
                    </Button>
                    <span className="text-xs text-muted-foreground">{t.identifier.hidesIn(revealed.left)}</span>
                </>
            )}
        </span>
    );
}
