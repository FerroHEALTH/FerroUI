// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useMessages } from '@/i18n';

/** A button that copies a text the page already shows, and says so in a toast. */
export function CopyButton({ text, label }: Readonly<{ text: string; label: string }>) {
    const t = useMessages();
    const copy = async () => {
        await navigator.clipboard.writeText(text);
        toast.success(t.common.copied);
    };
    return (
        <Button type="button" variant="outline" size="sm" onClick={copy}>
            <CopyIcon aria-hidden="true" />
            {label}
        </Button>
    );
}
