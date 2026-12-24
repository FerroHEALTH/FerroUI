// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { expect, test, type Locator, type Page } from '@playwright/test';

// Turning a tablet or a large phone takes the page across 768 px, where the sidebar becomes the phone's
// menu and back. What a person typed, the dialog they are in and their place in it stay.
const upright = { width: 744, height: 1133 };
const across = { width: 1133, height: 744 };

test.skip(({ isMobile }) => isMobile, 'the sizes are set here, once');

/** Turns the device, and waits until the shell has followed. */
async function turn(page: Page, to: typeof upright) {
    await page.setViewportSize(to);
    const menu = page.locator('header').getByRole('button', { name: 'Open the menu', includeHidden: true });
    await expect(menu).toHaveCount(to === upright ? 1 : 0);
}

/** Marks an element, so that one mounted again in its place is told from it. */
const mark = (target: Locator) => target.evaluate((element) => element.setAttribute('data-first', ''));

test('a form keeps its text and the focus when the device is turned', async ({ page }) => {
    await page.setViewportSize(across);
    await page.goto('/?page=form');
    const field = page.locator('#main').getByRole('textbox').first();
    await field.fill('Half a sentence');
    await mark(field);
    for (const to of [upright, across]) {
        await turn(page, to);
        await expect(field).toHaveValue('Half a sentence');
        await expect(field).toHaveAttribute('data-first', '');
        await expect(field).toBeFocused();
    }
});

for (const [name, role] of [
    ['erase', 'alertdialog'],
    ['save', 'dialog'],
] as const) {
    test(`the ${name} dialog stays open with its text and focus when the device is turned`, async ({ page }) => {
        await page.setViewportSize(across);
        await page.goto(`/?page=detail&dialog=${name}`);
        const dialog = page.getByRole(role);
        const field = dialog.getByLabel('Reference');
        await field.fill('Half a reason');
        await mark(dialog);
        await mark(field);
        for (const to of [upright, across]) {
            await turn(page, to);
            await expect(dialog).toBeVisible();
            await expect(dialog).toHaveAttribute('data-first', '');
            await expect(field).toHaveValue('Half a reason');
            await expect(field).toHaveAttribute('data-first', '');
            await expect(field).toBeFocused();
            await expect(field).toBeInViewport({ ratio: 1 });
        }
    });
}

test('the menu of a phone is closed after the device was turned and turned back', async ({ page }) => {
    await page.setViewportSize(upright);
    await page.goto('/?page=overview');
    await page.getByRole('button', { name: 'Open the menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await turn(page, across);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await turn(page, upright);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Open the menu' })).toBeEnabled();
});
