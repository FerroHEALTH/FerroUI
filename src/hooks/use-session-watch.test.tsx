// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSessionWatch, type SessionReport } from './use-session-watch';

// The clock is Vitest's fake one, moved by the test; nothing waits on wall time.
beforeEach(() => {
    vi.useFakeTimers();
});
afterEach(() => {
    vi.useRealTimers();
});

function watch(session: SessionReport | null, alive: boolean) {
    const isSignedIn = vi.fn<() => Promise<boolean>>(() => Promise.resolve(alive));
    const onEnded = vi.fn<() => void>();
    const hook = renderHook(
        (props: { session: SessionReport | null }) => useSessionWatch({ ...props, isSignedIn, onEnded }),
        {
            initialProps: { session },
        },
    );
    return { isSignedIn, onEnded, hook };
}

describe('useSessionWatch', () => {
    it('asks the server once the reported seconds run out and leaves when the session ended', async () => {
        const { isSignedIn, onEnded } = watch({ secondsLeft: 60 }, false);
        await act(() => vi.advanceTimersByTimeAsync(60_000));
        expect(isSignedIn).not.toHaveBeenCalled();
        await act(() => vi.advanceTimersByTimeAsync(1_000));
        expect(isSignedIn).toHaveBeenCalledOnce();
        expect(onEnded).toHaveBeenCalledOnce();
    });

    it('stays when the server says the session is still alive', async () => {
        const { onEnded } = watch({ secondsLeft: 5 }, true);
        await act(() => vi.advanceTimersByTimeAsync(6_000));
        expect(onEnded).not.toHaveBeenCalled();
    });

    it('starts the count again with every response', async () => {
        const { isSignedIn, hook } = watch({ secondsLeft: 10 }, true);
        await act(() => vi.advanceTimersByTimeAsync(9_000));
        hook.rerender({ session: { secondsLeft: 10 } });
        await act(() => vi.advanceTimersByTimeAsync(9_000));
        expect(isSignedIn).not.toHaveBeenCalled();
    });

    it('asks nothing on a page with no session', async () => {
        const { isSignedIn } = watch(null, false);
        await act(() => vi.advanceTimersByTimeAsync(3_600_000));
        expect(isSignedIn).not.toHaveBeenCalled();
    });

    it('treats a failed check as an ended session', async () => {
        const isSignedIn = vi.fn<() => Promise<boolean>>(() => Promise.reject(new Error('invented outage')));
        const onEnded = vi.fn<() => void>();
        renderHook(() => useSessionWatch({ session: { secondsLeft: 1 }, isSignedIn, onEnded }));
        await act(() => vi.advanceTimersByTimeAsync(2_000));
        expect(onEnded).toHaveBeenCalledOnce();
    });
});

describe('useSessionWatch across tabs', () => {
    it('leaves when another tab says the session ended', async () => {
        vi.useRealTimers();
        const left = Promise.withResolvers<void>();
        const onEnded = vi.fn<() => void>(() => left.resolve());
        renderHook(() =>
            useSessionWatch({ session: { secondsLeft: 600 }, isSignedIn: () => Promise.resolve(true), onEnded }),
        );
        const otherTab = new BroadcastChannel('ferrohealth-session');
        otherTab.postMessage({ kind: 'ended' });
        await left.promise;
        otherTab.close();
        expect(onEnded).toHaveBeenCalledOnce();
    });
});
