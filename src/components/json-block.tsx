// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { CopyButton } from '@/components/copy-button';
import { useMessages } from '@/i18n';

// Whether the block scrolls either way, measured again whenever its size changes.
function useScrolls(ref: RefObject<HTMLPreElement | null>): boolean {
    const [scrolls, setScrolls] = useState(false);
    useLayoutEffect(() => {
        const block = ref.current;
        if (!block) return undefined;
        const measure = () =>
            setScrolls(block.scrollWidth > block.clientWidth || block.scrollHeight > block.clientHeight);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(block);
        return () => observer.disconnect();
    }, [ref]);
    return scrolls;
}

/**
 * A JSON document as text in a block that scrolls, with a Copy button named after `label`. A block
 * that scrolls is a focusable region named by `label`, so a keyboard reader can reach and scroll it
 * (WCAG 2.2 SC 2.1.1). `maxHeight` is a CSS length that caps the height, so a long document scrolls
 * inside the block.
 */
export function JsonBlock({ label, text, maxHeight }: Readonly<{ label: string; text: string; maxHeight?: string }>) {
    const t = useMessages();
    const ref = useRef<HTMLPreElement>(null);
    const scrolls = useScrolls(ref);
    return (
        <div className="relative rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10">
            <pre
                ref={ref}
                role={scrolls ? 'region' : undefined}
                aria-label={scrolls ? label : undefined}
                tabIndex={scrolls ? 0 : undefined}
                className="overflow-auto rounded-xl p-4 pr-12 font-mono text-xs leading-relaxed outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                style={maxHeight ? { maxHeight } : undefined}
            >
                {text}
            </pre>
            <div className="absolute top-2 right-2 rounded-md bg-card">
                <CopyButton text={text} label={t.common.copyNamed(label)} iconOnly />
            </div>
        </div>
    );
}
