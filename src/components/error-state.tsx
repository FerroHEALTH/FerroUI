// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { OctagonXIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { useMessages } from '@/i18n';

/**
 * A refusal drawn in full: its status, a title that says what went wrong and one line that says
 * what to do. An error never renders as nothing.
 */
export function ErrorState({
    status,
    title,
    description,
    onRetry,
}: Readonly<{
    status?: number;
    title: string;
    description?: string;
    onRetry?: () => void;
}>) {
    const t = useMessages();
    return (
        <Empty role="alert">
            <EmptyHeader>
                <EmptyMedia variant="icon" className="text-bad">
                    <OctagonXIcon aria-hidden="true" />
                </EmptyMedia>
                {status === undefined ? null : (
                    <p className="text-sm font-medium text-muted-foreground">{t.errorState.status(status)}</p>
                )}
                <EmptyTitle>{title}</EmptyTitle>
                {description ? <EmptyDescription>{description}</EmptyDescription> : null}
            </EmptyHeader>
            {onRetry ? (
                <EmptyContent>
                    <Button variant="outline" onClick={onRetry}>
                        {t.errorState.retry}
                    </Button>
                </EmptyContent>
            ) : null}
        </Empty>
    );
}
