// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { brands } from '../../gallery/brands';
import { slugs } from '../../gallery/pages/slugs';

// WCAG 2.2 Level A and AA, as axe tags them.
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const slug of slugs) {
    for (const brand of brands) {
        for (const theme of ['light', 'dark'] as const) {
            test(`${slug} in ${brand} ${theme} passes axe`, async ({ page }, info) => {
                await page.goto(`/?page=${slug}&brand=${brand}&theme=${theme}&lang=en`);
                await expect(page.locator('#root')).not.toBeEmpty();
                await page.screenshot({
                    path: `screenshots/${info.project.name}/${brand}/${theme}/${slug}.png`,
                    fullPage: true,
                });
                const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
                expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual(
                    [],
                );
            });
        }
    }
}

test('a page draws its Dutch words', async ({ page }) => {
    await page.goto('/?page=data-table&brand=ferrobridge&theme=light&lang=nl');
    await expect(page.getByText('1 tot 25 van 312')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
});

test('the first Tab on the shell reaches the skip link, which moves focus to the page', async ({ page }) => {
    await page.goto('/?page=app-shell&brand=ferrotask&theme=light&lang=en');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
});

test('the data table asks for the next window', async ({ page }) => {
    await page.goto('/?page=data-table&brand=ferropix&theme=dark&lang=en');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText('26 to 50 of 312')).toBeVisible();
    await expect(page.getByText('Sample work plan 26')).toBeVisible();
});
