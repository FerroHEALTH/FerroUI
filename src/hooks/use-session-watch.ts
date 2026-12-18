// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useEffect, useEffectEvent, useRef } from 'react';

/** The session as each response reports it: the seconds before it ends. A new object per response. */
export type SessionReport = { secondsLeft: number };

/** What one tab tells the others: the session ended, or a page renewed it. */
type SessionNews = { kind: 'ended' } | { kind: 'renewed'; secondsLeft: number };

const channelName = 'ferrohealth-session';

/**
 * Sends a signed-in page away once its session has ended: when another tab signs out, when the
 * page comes back into view, and when the seconds the server reported run out. The client keeps
 * no timeout of its own: every response brings `session`, and the tabs pass it on to each other.
 */
// NOTE: OWASP ASVS 5.0 V7.3: an ended session shows nothing more, so the page leaves.
export function useSessionWatch({
    session,
    isSignedIn,
    onEnded,
}: {
    session: SessionReport | null;
    isSignedIn: () => Promise<boolean>;
    onEnded: () => void;
}) {
    const arm = useRef<(seconds: number) => void>(() => undefined);
    // One channel per page both sends and listens, so a page never hears its own news.
    const channel = useRef<BroadcastChannel | undefined>(undefined);
    const ask = useEffectEvent(async () => {
        const alive = await isSignedIn().catch(() => false);
        if (!alive) {
            channel.current?.postMessage({ kind: 'ended' } satisfies SessionNews);
            onEnded();
        }
    });
    const end = useEffectEvent(() => onEnded());

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        arm.current = (seconds) => {
            clearTimeout(timer);
            timer = setTimeout(() => void ask(), (seconds + 1) * 1000);
        };
        const onVisible = () => {
            if (document.visibilityState === 'visible') void ask();
        };
        const own = typeof BroadcastChannel === 'function' ? new BroadcastChannel(channelName) : undefined;
        channel.current = own;
        const onNews = (event: MessageEvent<SessionNews>) => {
            if (event.data.kind === 'ended') end();
            else arm.current(event.data.secondsLeft);
        };
        own?.addEventListener('message', onNews);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearTimeout(timer);
            own?.removeEventListener('message', onNews);
            own?.close();
            channel.current = undefined;
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, []);

    useEffect(() => {
        if (session === null) return;
        arm.current(session.secondsLeft);
        channel.current?.postMessage({ kind: 'renewed', secondsLeft: session.secondsLeft } satisfies SessionNews);
    }, [session]);
}
