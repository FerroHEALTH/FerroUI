// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { StatusBadge } from '@/components/status-badge';

/** Every tone of the status badge. */
export function StatusBadgePage() {
    return (
        <div className="flex flex-wrap gap-3">
            <StatusBadge tone="ok">Active</StatusBadge>
            <StatusBadge tone="warn">Overdue</StatusBadge>
            <StatusBadge tone="bad">Failed</StatusBadge>
            <StatusBadge tone="info">Running</StatusBadge>
            <StatusBadge tone="neutral">Draft</StatusBadge>
        </div>
    );
}
