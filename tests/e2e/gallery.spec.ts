// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';

import { brands, defaultBrand } from '../../gallery/brands';
import { slugs } from '../../gallery/pages/slugs';

// WCAG 2.2 Level A and AA, as axe tags them.
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const themes = ['light', 'dark'] as const;

// Photographs the page as it stands and holds it to axe.
async function check(page: Page, info: TestInfo, name: string) {
    await page.screenshot({ path: `screenshots/${info.project.name}/${name}.png`, fullPage: true });
    const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

async function open(page: Page, slug: string, theme: string, brand: string = defaultBrand, lang = 'en') {
    await page.goto(`/?page=${slug}&brand=${brand}&theme=${theme}&lang=${lang}`);
    await expect(page.locator('#root')).not.toBeEmpty();
}

// Every page once, in the gallery's brand, light and dark.
for (const slug of slugs) {
    for (const theme of themes) {
        test(`${slug} ${theme} passes axe`, async ({ page }, info) => {
            await open(page, slug, theme);
            await check(page, info, `${theme}/${slug}`);
        });
    }
}

// The brand's accent reaches the sidebar, the buttons, the badges and the chart, so every brand
// is held to contrast on the overview and on the sign-in page.
for (const brand of brands) {
    for (const theme of themes) {
        for (const slug of ['overview', 'sign-in']) {
            test(`${slug} in ${brand} ${theme} passes axe`, async ({ page }, info) => {
                await open(page, slug, theme, brand);
                await check(page, info, `brands/${brand}-${theme}-${slug}`);
            });
        }
    }
}

for (const theme of themes) {
    test(`the user menu ${theme} passes axe`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'a phone lays the account out in the menu sheet');
        await open(page, 'overview', theme);
        await page.getByRole('button', { name: /Sam Example/ }).click();
        await expect(page.getByRole('menuitem', { name: 'Log out' })).toBeVisible();
        await check(page, info, `${theme}/open-user-menu`);
    });

    test(`the product switcher ${theme} passes axe`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'a phone opens the switcher from the menu sheet');
        await open(page, 'overview', theme);
        await page
            .getByRole('button', { name: /FerroPIX/ })
            .first()
            .click();
        await expect(page.getByRole('menuitem', { name: /FerroTASK/ })).toBeVisible();
        await check(page, info, `${theme}/open-product-switcher`);
    });

    test(`the command menu ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'overview', theme);
        await page.getByRole('button', { name: /Search/ }).click();
        await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
        await check(page, info, `${theme}/open-command-menu`);
    });

    test(`the shortcuts dialog ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'overview', theme);
        await page.locator('#main').focus();
        await page.keyboard.press('Shift+Slash');
        await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
        await check(page, info, `${theme}/open-shortcuts`);
    });

    test(`the type-to-confirm dialog ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'detail', theme);
        await page.getByRole('button', { name: 'More actions' }).click();
        await page.getByRole('menuitem', { name: 'Undo latest merge…' }).click();
        const dialog = page.getByRole('alertdialog');
        await expect(dialog.getByRole('button', { name: 'Undo merge' })).toBeDisabled();
        await check(page, info, `${theme}/open-confirm`);
        await dialog.getByLabel('Type M-2207 to confirm').fill('M-2207');
        await expect(dialog.getByRole('button', { name: 'Undo merge' })).toBeEnabled();
    });

    test(`the side sheet ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'detail', theme);
        await page.getByRole('button', { name: 'Merge into…' }).click();
        await expect(page.getByRole('dialog', { name: 'Merge Jordan Sample' })).toBeVisible();
        await check(page, info, `${theme}/open-sheet`);
    });

    test(`the phone menu ${theme} passes axe`, async ({ page, isMobile }, info) => {
        test.skip(!isMobile, 'the menu sheet is the phone layout');
        await open(page, 'overview', theme);
        await page.getByRole('button', { name: 'Open the menu' }).click();
        await expect(page.getByRole('dialog').getByRole('button', { name: 'Log out' })).toBeVisible();
        await check(page, info, `${theme}/open-phone-menu`);
    });
}

test('a page draws its Dutch words', async ({ page }) => {
    await open(page, 'list', 'light', defaultBrand, 'nl');
    await expect(page.getByText('1 tot 25 van 312')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
});

test('the first Tab on the shell reaches the skip link, which moves focus to the page', async ({ page }) => {
    await open(page, 'overview', 'light');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
});

test('the data table asks for the next window', async ({ page }) => {
    await open(page, 'list', 'dark');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText('26 to 50 of 312')).toBeVisible();
});
