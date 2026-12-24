// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { expect, type Page, type TestInfo } from '@playwright/test';

// A page that is still settling after this many photographs is a fault of the page.
const MOST = 6;

/** The menus, lists, dialogs and tooltips the page shows, by their role and name. */
async function overlays(page: Page): Promise<string[]> {
    return page.evaluate(() =>
        [...document.querySelectorAll('[role=menu], [role=listbox], [role=dialog], [role=alertdialog], [role=tooltip]')]
            .filter((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            .map((one) => `${one.getAttribute('role')} ${one.id}`),
    );
}

/**
 * Photographs the page as a reader sees it: until two photographs in a row are the same, since a
 * single one can miss a menu that is open or a text that is drawn (FerroUI #1079). It says which
 * screens needed more than two, and refuses a page whose menu or dialog the photographs closed.
 */
export async function photograph(page: Page, info: TestInfo, name: string, fullPage = false) {
    const open = await overlays(page);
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
