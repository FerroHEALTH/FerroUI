// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { InboxIcon, PlusIcon } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';

/** An empty list with its one action. */
export function EmptyStatePage() {
    return (
        <EmptyState
            icon={<InboxIcon aria-hidden="true" />}
            title="No work plans yet"
            description="A work plan appears here once it is deployed."
            action={
                <Button>
                    <PlusIcon aria-hidden="true" />
                    Deploy a work plan
                </Button>
            }
        />
    );
}
