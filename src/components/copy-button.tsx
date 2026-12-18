// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useMessages } from '@/i18n';

/**
 * A button that copies a text the page already shows, and says so in a toast. `iconOnly` draws the
 * icon alone, named by `label` and with `label` in a tooltip, for a place that already shows the value.
 */
export function CopyButton({
    text,
    label,
    iconOnly = false,
}: Readonly<{ text: string; label: string; iconOnly?: boolean }>) {
    const t = useMessages();
    const copy = async () => {
        await navigator.clipboard.writeText(text);
        toast.success(t.common.copied);
    };
    if (iconOnly) {
        return (
            <Tooltip>
                <TooltipTrigger
                    render={<Button type="button" variant="ghost" size="icon-sm" aria-label={label} onClick={copy} />}
                >
                    <CopyIcon aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
            </Tooltip>
        );
    }
    return (
        <Button type="button" variant="outline" size="sm" onClick={copy}>
            <CopyIcon aria-hidden="true" />
            {label}
        </Button>
    );
}
