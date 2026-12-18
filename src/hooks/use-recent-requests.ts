// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useEffect, useMemo, useSyncExternalStore } from 'react';

/** The `sessionStorage` key that holds the last request ids, and nothing else. */
export const recentRequestsKey = 'ferrohealth-recent-requests';

/** How many request ids the diagnostic keeps. */
export const recentRequestsKept = 5;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

// A storage that refuses to be read reads as empty, so the page's own id still shows.
function snapshot(): string {
    try {
        return sessionStorage.getItem(recentRequestsKey) ?? '[]';
    } catch {
        return '[]';
    }
}

function parse(raw: string): string[] {
    try {
        const stored: unknown = JSON.parse(raw);
        return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
    } catch {
        return [];
    }
}

function withNewest(ids: readonly string[], requestId: string | null): string[] {
    const own = requestId ? [requestId] : [];
    return [...own, ...ids.filter((id) => id !== requestId)].slice(0, recentRequestsKept);
}

/**
 * Records the page's request id in this tab's `sessionStorage` and returns the last five, newest
 * first, for Report a problem. A request id is not clinical data. When the storage refuses (a
 * private window, a full quota), the hook returns this page's id alone.
 */
export function useRecentRequests(requestId: string | null): readonly string[] {
    const raw = useSyncExternalStore(subscribe, snapshot, () => '[]');
    useEffect(() => {
        if (!requestId) return;
        try {
            sessionStorage.setItem(recentRequestsKey, JSON.stringify(withNewest(parse(snapshot()), requestId)));
        } catch {
            return;
        }
        for (const listener of listeners) listener();
    }, [requestId]);
    return useMemo(() => withNewest(parse(raw), requestId), [raw, requestId]);
}
