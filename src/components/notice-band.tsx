// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Alert } from '@/components/ui/alert';

/**
 * A warning band above every page, such as the one a console raises while its server runs as a
 * sandbox: shadcn's `Alert` in the warn tone of the status badges, with a triangle, a bold `lead`,
 * one line and an `action` at the right that wraps under the line on a phone. `AppShell` takes it
 * as its `notice`.
 */
export function NoticeBand({
    lead,
    children,
    action,
}: Readonly<{ lead: string; children: ReactNode; action?: ReactNode }>) {
    return (
        <Alert className="border-warn/40 bg-warn-ground text-warn">
            <div data-slot="notice-band" className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
                <p className="min-w-0 flex-1 basis-48">
                    <strong className="font-semibold">{lead}</strong> {children}
                </p>
                {action ? <div className="shrink-0 max-sm:basis-full max-sm:pl-7">{action}</div> : null}
            </div>
        </Alert>
    );
}
