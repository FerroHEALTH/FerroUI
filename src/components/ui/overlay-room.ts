// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

const slots = (part: string) =>
    ['dialog', 'alert-dialog', 'sheet'].map((overlay) => `[data-slot="${overlay}-${part}"]`).join();

// The room between a pinned part and what scrolls under it (ferrohealth.css).
const HEADER_GAP = 6;
const FOOTER_GAP = 12;
// The most of the overlay its pinned parts may take, so what scrolls keeps a readable height.
const FOOTER_SHARE = 0.4;
const PINNED_SHARE = 0.6;

/**
 * How tall the content of `popup` is, as its children stand in it. Its own `scrollHeight` would also
 * count what stands beside them: the hidden input behind a radio or a switch is placed against the
 * popup, and lies outside it when the page scrolls that part in a region of its own.
 */
function contentHeight(popup: HTMLElement): number {
    const ends = [...popup.children].map((child) => {
        if (!(child instanceof HTMLElement)) return 0;
        const { position, overflowY } = getComputedStyle(child);
        if (position === 'absolute' || position === 'fixed') return 0;
        // A child that scrolls holds its content itself.
        const height = overflowY === 'visible' ? Math.max(child.offsetHeight, child.scrollHeight) : child.offsetHeight;
        return child.offsetTop + height;
    });
    return Math.max(0, ...ends) + Number.parseFloat(getComputedStyle(popup).paddingBottom || '0');
}

/**
 * The element that has the focus when a dialog or a sheet opens: the popup itself when it is longer than
 * the screen, so it opens at its title and the reader starts there, and the default, the first field or
 * button, when all of it shows.
 */
export function overlayFocus(popup: HTMLElement | null): HTMLElement | true {
    return popup !== null && 'long' in popup.dataset ? popup : true;
}

/**
 * The ref of a dialog's or a sheet's popup, which keeps it inside what the reader sees and its title
 * and buttons in sight while the rest scrolls.
 *
 * It writes the visible height and where it starts as `--visible-height` and `--visible-top`, from the
 * visual viewport: an on-screen keyboard shrinks that alone, and `dvh` keeps its size (CSS Viewport 1,
 * "interactive-widget", whose default is `resizes-visual`). When the content is taller than the popup
 * it pins the header and the footer, each only while enough height is left to read what lies between:
 * at 400% zoom the whole popup scrolls instead.
 */
export function overlayRoom(popup: HTMLElement | null): (() => void) | undefined {
    if (!popup) return undefined;
    const view = window.visualViewport;
    const fit = () => {
        if (view) {
            // Zoomed in with two fingers the reader looks at a part of the page, which stays as it is.
            const height = Math.round(view.height * view.scale);
            popup.style.setProperty('--visible-height', `${height}px`);
            popup.style.setProperty('--visible-top', `${view.scale > 1 ? 0 : Math.round(view.offsetTop)}px`);
        }
        delete popup.dataset.long;
        delete popup.dataset.pinHeader;
        delete popup.dataset.pinFooter;
        popup.style.removeProperty('--content-height');
        popup.style.removeProperty('scroll-padding-block');
        const room = popup.clientHeight;
        const content = contentHeight(popup);
        // A box ends on a fraction of a pixel, and its two ends are rounded apart.
        if (content <= room + 1) return;
        popup.style.setProperty('--content-height', `${content}px`);
        const { paddingTop, paddingBottom, paddingLeft } = getComputedStyle(popup);
        popup.style.setProperty('--overlay-padding', paddingLeft);
        popup.dataset.long = '';
        const taken = (part: string, padding: string, gap: number) => {
            const height = popup.querySelector<HTMLElement>(slots(part))?.offsetHeight;
            return height === undefined ? undefined : height + Number.parseFloat(padding) + gap;
        };
        const header = taken('header', paddingTop, HEADER_GAP);
        const footer = taken('footer', paddingBottom, FOOTER_GAP);
        const under = footer !== undefined && footer <= room * FOOTER_SHARE ? footer : 0;
        const over = header !== undefined && header + under <= room * PINNED_SHARE ? header : 0;
        if (under > 0) popup.dataset.pinFooter = '';
        if (over > 0) popup.dataset.pinHeader = '';
        // A field or a button that takes the focus scrolls to a place between the two.
        popup.style.setProperty('scroll-padding-block', `${over}px ${under}px`);
    };
    const sizes = new ResizeObserver(fit);
    const observe = () => {
        sizes.disconnect();
        sizes.observe(popup);
        for (const child of popup.children) sizes.observe(child);
    };
    const parts = new MutationObserver(observe);
    parts.observe(popup, { childList: true });
    observe();
    fit();
    view?.addEventListener('resize', fit);
    view?.addEventListener('scroll', fit);
    return () => {
        sizes.disconnect();
        parts.disconnect();
        view?.removeEventListener('resize', fit);
        view?.removeEventListener('scroll', fit);
    };
}
