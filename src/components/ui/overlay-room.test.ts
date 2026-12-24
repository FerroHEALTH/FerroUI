// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { afterEach, describe, expect, it, vi } from 'vitest';

import { overlayFocus, overlayRoom } from './overlay-room';

// jsdom lays nothing out, so each part states its height, and the visual viewport is one that shrinks
// under an on-screen keyboard.
function popup({ room, content, header, footer }: Record<'room' | 'content' | 'header' | 'footer', number>) {
    const element = document.createElement('div');
    element.style.padding = '24px';
    element.innerHTML = '<div data-slot="alert-dialog-header"></div><div data-slot="alert-dialog-footer"></div>';
    const [first, second] = element.children;
    Object.defineProperties(element, { clientHeight: { value: room } });
    if (first) Object.defineProperty(first, 'offsetHeight', { value: header });
    if (second) {
        const offsetTop = content - footer - 24;
        Object.defineProperties(second, { offsetHeight: { value: footer }, offsetTop: { value: offsetTop } });
    }
    document.body.append(element);
    return element;
}

function viewport(height: number, offsetTop = 0, scale = 1) {
    const view = Object.assign(new EventTarget(), { height, offsetTop, scale });
    vi.stubGlobal('visualViewport', view);
    return view;
}

const pinned = (element: HTMLElement) => ['pinHeader', 'pinFooter'].filter((pin) => pin in element.dataset);

afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
});

describe('overlayRoom', () => {
    it('leaves a dialog that fits as it is', () => {
        const element = popup({ room: 400, content: 400, header: 28, footer: 36 });
        overlayRoom(element);
        expect(pinned(element)).toEqual([]);
        expect(element.style.scrollPaddingBlock).toBe('');
        expect(overlayFocus(element)).toBe(true);
    });

    it('pins the title and the buttons of a longer one, and scrolls the focus between them', () => {
        const element = popup({ room: 448, content: 700, header: 28, footer: 80 });
        overlayRoom(element);
        expect(pinned(element)).toEqual(['pinHeader', 'pinFooter']);
        expect(element.style.scrollPaddingBlock).toBe('58px 116px');
        expect(element.style.getPropertyValue('--content-height')).toBe('700px');
        expect(overlayFocus(element)).toBe(element);
    });

    it('leaves a popup alone whose page scrolls a region of its own', () => {
        const element = popup({ room: 600, content: 600, header: 28, footer: 36 });
        // The hidden input of a radio in that region, placed against the popup and far below it.
        const input = document.createElement('input');
        input.style.position = 'absolute';
        Object.defineProperties(input, { offsetHeight: { value: 1 }, offsetTop: { value: 1_400 } });
        Object.defineProperty(element, 'scrollHeight', { value: 1_401 });
        const region = document.createElement('div');
        region.style.overflowY = 'auto';
        Object.defineProperties(region, {
            offsetHeight: { value: 400 },
            offsetTop: { value: 60 },
            scrollHeight: { value: 1_340 },
        });
        element.append(input, region);
        overlayRoom(element);
        expect('long' in element.dataset).toBe(false);
        expect(overlayFocus(element)).toBe(true);
    });

    it('counts what spills out of a child that does not scroll', () => {
        const element = popup({ room: 600, content: 600, header: 28, footer: 36 });
        const form = document.createElement('form');
        Object.defineProperties(form, {
            offsetHeight: { value: 600 },
            offsetTop: { value: 0 },
            scrollHeight: { value: 900 },
        });
        element.append(form);
        overlayRoom(element);
        expect('long' in element.dataset).toBe(true);
    });

    it('pins only what leaves enough to read', () => {
        const zoomed = popup({ room: 224, content: 700, header: 28, footer: 80 });
        overlayRoom(zoomed);
        expect(pinned(zoomed)).toEqual(['pinHeader']);
        const wordy = popup({ room: 448, content: 900, header: 200, footer: 80 });
        overlayRoom(wordy);
        expect(pinned(wordy)).toEqual(['pinFooter']);
    });

    it('follows the visual viewport when the keyboard opens, and not a zoom by hand', () => {
        const view = viewport(800);
        const element = popup({ room: 400, content: 400, header: 28, footer: 36 });
        const leave = overlayRoom(element);
        expect(element.style.getPropertyValue('--visible-height')).toBe('800px');
        Object.assign(view, { height: 420, offsetTop: 60 });
        view.dispatchEvent(new Event('resize'));
        expect(element.style.getPropertyValue('--visible-height')).toBe('420px');
        expect(element.style.getPropertyValue('--visible-top')).toBe('60px');
        Object.assign(view, { height: 400, offsetTop: 90, scale: 2 });
        view.dispatchEvent(new Event('resize'));
        expect(element.style.getPropertyValue('--visible-height')).toBe('800px');
        expect(element.style.getPropertyValue('--visible-top')).toBe('0px');
        leave?.();
        Object.assign(view, { height: 300, scale: 1 });
        view.dispatchEvent(new Event('resize'));
        expect(element.style.getPropertyValue('--visible-height')).toBe('800px');
    });
});
