// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { recentRequestsKey, useRecentRequests } from './use-recent-requests';

afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
});

describe('useRecentRequests', () => {
    it('keeps the last five ids, newest first', () => {
        const { result, rerender } = renderHook(({ id }) => useRecentRequests(id), { initialProps: { id: 'r1' } });
        for (const id of ['r2', 'r3', 'r4', 'r5', 'r6']) rerender({ id });
        expect(result.current).toEqual(['r6', 'r5', 'r4', 'r3', 'r2']);
    });

    it('records a repeated id once', () => {
        const { result, rerender } = renderHook(({ id }) => useRecentRequests(id), { initialProps: { id: 'r1' } });
        rerender({ id: 'r2' });
        rerender({ id: 'r1' });
        expect(result.current).toEqual(['r1', 'r2']);
    });

    it('reads the ids an earlier page of the tab kept', () => {
        sessionStorage.setItem(recentRequestsKey, JSON.stringify(['earlier']));
        const { result } = renderHook(() => useRecentRequests('now'));
        expect(result.current).toEqual(['now', 'earlier']);
    });

    it('returns the page id alone when the storage refuses', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('full', 'QuotaExceededError');
        });
        const { result } = renderHook(() => useRecentRequests('now'));
        expect(result.current).toEqual(['now']);
    });

    it('returns the page id alone when the stored value is not JSON', () => {
        sessionStorage.setItem(recentRequestsKey, '{');
        const { result } = renderHook(() => useRecentRequests('now'));
        expect(result.current).toEqual(['now']);
    });
});
