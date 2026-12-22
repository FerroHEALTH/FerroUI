// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { XIcon } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useMessages } from '@/i18n';

/**
 * How a detail panel closes: `FlowView` provides it, clearing the pick, fitting the whole graph
 * and moving focus back to the node. With none the panel draws no Close button.
 */
export const FlowDetailClose = createContext<(() => void) | undefined>(undefined);

/**
 * The details of the picked node, over the graph's top right corner: its kind in small capitals,
 * its title, its id and whatever the console puts below (its facts, a note, a link to act on it).
 * It is a dialog that takes focus when it opens and closes by its Close button or Escape.
 */
export function FlowDetailPanel({
    kind,
    title,
    id,
    children,
}: Readonly<{ kind: string; title: string; id?: string; children?: ReactNode }>) {
    const t = useMessages();
    const close = useContext(FlowDetailClose);
    const panel = useRef<HTMLDialogElement>(null);
    const opened = useRef<string>(undefined);
    // Focus moves to the details each time they open on another node.
    useEffect(() => {
        const shown = `${title}\n${id ?? ''}`;
        if (opened.current === shown) return;
        opened.current = shown;
        panel.current?.focus({ preventScroll: true });
    });
    return (
        <dialog
            open
            ref={panel}
            aria-label={title}
            tabIndex={-1}
            onKeyDown={(event) => {
                if (event.key !== 'Escape' || !close) return;
                event.stopPropagation();
                close();
            }}
            className="static m-0 flex max-h-full w-full min-w-0 flex-col gap-4 overflow-y-auto rounded-xl border bg-card p-5 text-card-foreground shadow-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <div className="flex items-start gap-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {kind}
                    </span>
                    <h2 className="text-lg font-semibold break-words">{title}</h2>
                    {id ? <code className="text-xs break-all text-muted-foreground">{id}</code> : null}
                </div>
                {close ? (
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="-mt-1 -mr-2 ml-auto"
                        aria-label={t.flow.close}
                        onClick={close}
                    >
                        <XIcon aria-hidden="true" />
                    </Button>
                ) : null}
            </div>
            {children}
        </dialog>
    );
}
