// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

type More = { start: boolean; end: boolean };

// The width in pixels of the fade at an edge where more items lie; the current item scrolls clear of it.
const fade = 24;

/** The mask that fades the edges where more items lie, or none when every item shows. */
function edgeFade({ start, end }: More): CSSProperties | undefined {
    if (!start && !end) return undefined;
    const image = `linear-gradient(to right, ${start ? 'transparent' : 'black'}, black ${fade}px, black calc(100% - ${fade}px), ${end ? 'transparent' : 'black'})`;
    return { maskImage: image };
}

/** Scrolls `row` until its item that matches `current` lies clear of the fades. */
function showCurrent(row: HTMLElement, current: string) {
    const item = row.querySelector<HTMLElement>(current);
    if (!item) return;
    const box = item.getBoundingClientRect();
    const left = box.left - row.getBoundingClientRect().left + row.scrollLeft;
    const right = left + box.width;
    if (left < row.scrollLeft + fade) row.scrollLeft = Math.floor(left - fade);
    else if (right > row.scrollLeft + row.clientWidth - fade)
        row.scrollLeft = Math.ceil(right - row.clientWidth + fade);
}

/**
 * Keeps a row of tabs that scrolls inside its own width usable: the item that matches the selector
 * `current` is scrolled into view, at first and whenever another becomes current. Returns the style
 * that fades each edge where more items lie.
 */
export function useScrollRow(ref: RefObject<HTMLElement | null>, current: string): CSSProperties | undefined {
    const [more, setMore] = useState<More>({ start: false, end: false });
    useLayoutEffect(() => {
        const row = ref.current;
        if (!row) return;
        const measure = () => {
            const scrolled = row.scrollLeft;
            const start = scrolled > 0;
            const end = scrolled + row.clientWidth < row.scrollWidth - 1;
            setMore((was) => (was.start === start && was.end === end ? was : { start, end }));
        };
        measure();
        row.addEventListener('scroll', measure, { passive: true });
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        for (const item of row.children) observer.observe(item);
        return () => {
            row.removeEventListener('scroll', measure);
            observer.disconnect();
        };
    }, [ref]);
    useLayoutEffect(() => {
        const row = ref.current;
        if (!row) return;
        const show = () => showCurrent(row, current);
        show();
        const observer = new MutationObserver(show);
        observer.observe(row, {
            subtree: true,
            childList: true,
            attributes: true,
            attributeFilter: ['aria-current', 'aria-selected'],
        });
        return () => observer.disconnect();
    }, [ref, current]);
    return edgeFade(more);
}
