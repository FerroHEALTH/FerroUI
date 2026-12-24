// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { expect, type Page, type TestInfo } from '@playwright/test';

// A page that is still changing after this many photographs is a fault of the page.
const MOST = 6;

/** Waits until no overlay is opening or closing and nothing that ends is still moving. */
export async function settled(page: Page) {
    await page.waitForFunction(
        () =>
            document.querySelector('[data-starting-style], [data-ending-style]') === null &&
            document
                .getAnimations()
                .every((one) => one.playState !== 'running' || one.effect?.getComputedTiming().endTime === Infinity),
    );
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
 * Photographs the page as a reader sees it, until two photographs in a row are the same.
 *
 * Under an open menu or dialog it takes the screen alone. For a picture of the full page Chromium
 * lays the page out in a sliver for a moment, the sidebar takes that for a phone, and the menu of the
 * desktop goes (FerroUI #1079).
 */
export async function photograph(page: Page, info: TestInfo, name: string, whole = false) {
    await settled(page);
    const open = await overlays(page);
    const fullPage = whole && open.length === 0;
    const shoot = () => page.screenshot({ fullPage, animations: 'disabled' });
    let last = await shoot();
    let taken = 1;
    for (let same = false; !same; taken += 1) {
        expect(taken, `${name} still changes after ${MOST} photographs`).toBeLessThan(MOST);
        const next = await shoot();
        same = next.equals(last);
        last = next;
    }
    if (taken > 2) process.stdout.write(`photographs of ${info.project.name}/${name}: ${taken}\n`);
    expect(await overlays(page), 'what was open before the photograph is open after it').toEqual(open);
    const file = `screenshots/${info.project.name}/${name}.png`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, last);
}
