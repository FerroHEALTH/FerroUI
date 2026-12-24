// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { expect, type Page, type TestInfo } from '@playwright/test';

/**
 * Waits until no overlay is opening or closing and nothing that ends is still moving. The test asks, and
 * not the page, whose own timers stand still when it runs no script.
 */
export async function settled(page: Page) {
    await expect
        .poll(() =>
            page.evaluate(
                () =>
                    document.querySelector('[data-starting-style], [data-ending-style]') === null &&
                    document
                        .getAnimations()
                        .every(
                            (one) =>
                                one.playState !== 'running' || one.effect?.getComputedTiming().endTime === Infinity,
                        ),
            ),
        )
        .toBe(true);
}

/** The menus, lists and dialogs that are open, by their role and id. */
async function overlays(page: Page): Promise<string[]> {
    return page.evaluate(() =>
        [...document.querySelectorAll('[role=menu], [role=listbox], [role=dialog], [role=alertdialog]')]
            .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            .map((one) => `${one.getAttribute('role')} ${one.id}`),
    );
}

/**
 * Photographs the page as a reader sees it, once nothing on it moves.
 *
 * `whole` shows the page past the screen, in a window as tall as the page. Playwright's own picture of
 * the full page is not used: for it Chromium lays the page out in a sliver for a moment, the sidebar
 * takes that for a phone, and an open menu of the desktop goes (FerroUI #1079). Under an open menu or
 * dialog, which stands against the screen, it is the screen alone. A page whose table grows with the
 * window never fits one, so its picture is Playwright's.
 *
 * A page that runs no script never says that its animations ended, so `scripts` is false for it.
 */
export async function photograph(page: Page, info: TestInfo, name: string, whole = false, scripts = true) {
    if (scripts) await settled(page);
    const open = await overlays(page);
    const screen = page.viewportSize();
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const tall = await height();
    const stretch = whole && open.length === 0 && screen !== null && tall > screen.height;
    if (stretch) await page.setViewportSize({ width: screen.width, height: tall });
    const fullPage = stretch && (await height()) > tall;
    if (fullPage) await page.setViewportSize(screen);
    if (scripts) await settled(page);
    await page.screenshot({
        path: `screenshots/${info.project.name}/${name}.png`,
        fullPage,
        animations: 'disabled',
    });
    if (stretch) await page.setViewportSize(screen);
    expect(await overlays(page), 'what was open before the photograph is open after it').toEqual(open);
}
