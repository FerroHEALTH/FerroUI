// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { brands } from '../../site/src/tokens';
import { photograph } from './photograph';

// The public sites' package, in a browser: the example site of site/example/, which
// scripts/build/site-example.mjs builds in each brand's colours into the gallery.
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const schemes = ['light', 'dark'] as const;

async function open(page: Page, brand: string, path = '') {
    await page.goto(`/site/${brand}/${path}`);
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
}

for (const brand of brands) {
    for (const scheme of schemes) {
        test(`the example site of ${brand} holds to axe in ${scheme}`, async ({ page }, info) => {
            await page.emulateMedia({ colorScheme: scheme });
            const refused: string[] = [];
            page.on('console', (message) => {
                if (message.type() === 'error') refused.push(message.text());
            });
            const elsewhere: string[] = [];
            page.on('request', (request) => {
                if (new URL(request.url()).host !== '127.0.0.1:4173') elsewhere.push(request.url());
            });
            await open(page, brand);
            expect(
                await page.evaluate(() => document.fonts.check('700 40px "Bricolage Grotesque"')),
                'the typeface loads',
            ).toBe(true);
            await expect(page.locator('.name img'), 'a product mark stands on white').toHaveCSS(
                'background-color',
                brand === 'ferrohealth' ? 'rgba(0, 0, 0, 0)' : 'rgb(255, 255, 255)',
            );
            const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
            expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
            expect(refused, 'the browser refuses nothing under the policy').toEqual([]);
            expect(elsewhere, 'nothing comes from another host').toEqual([]);
            await photograph(page, info, `site-${brand}-${scheme}`, true, false);
        });
    }
}

// The switch from links to button follows the width the links need (barWidth in site/src/page.ts).
test('at every width the bar holds its links on one line or puts them behind the button', async ({ page }) => {
    for (const brand of ['ferrohealth', 'ferrobridge', 'ferroehr']) {
        await open(page, brand);
        for (let width = 320; width <= 1440; width += 16) {
            await page.setViewportSize({ width, height: 800 });
            const seen = await page.evaluate(() => {
                const [button, nav, name] = ['.menu', '.nav', '.name'].map((one) =>
                    document.querySelector(one)?.getBoundingClientRect(),
                );
                const links = [...document.querySelectorAll('.nav a')].map((a) => a.getBoundingClientRect().top);
                return {
                    sideways: document.documentElement.scrollWidth > window.innerWidth,
                    button: (button?.width ?? 0) > 0,
                    links: (nav?.width ?? 0) > 0,
                    rows: new Set(links).size,
                    room: (nav?.left ?? 0) - (name?.right ?? 0),
                };
            });
            expect(seen.sideways, `${brand} at ${width}: nothing goes off the side`).toBe(false);
            expect(seen.button, `${brand} at ${width}: the links or the button`).toBe(!seen.links);
            if (seen.links) {
                expect(seen.rows, `${brand} at ${width}: one line`).toBe(1);
                expect(seen.room, `${brand} at ${width}: clear of the name`).toBeGreaterThanOrEqual(16);
            }
        }
    }
});

test.describe('the menu of a narrow bar', () => {
    test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await open(page, 'ferrohealth', 'products/');
    });

    test('opens on the button, one link to a row, and marks the page in view', async ({ page }, info) => {
        const button = page.getByRole('button', { name: 'Menu' });
        const target = await button.boundingBox();
        expect(Math.min(target?.width ?? 0, target?.height ?? 0)).toBeGreaterThanOrEqual(44);
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
        await expect(button.locator('.lines')).toBeVisible();
        await expect(button.locator('.cross')).toBeHidden();
        await button.click();
        await expect(button.locator('.lines'), 'the button shows how to close the menu').toBeHidden();
        await expect(button.locator('.cross')).toBeVisible();
        await expect(button).toHaveAccessibleName('Menu');
        const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
        await expect(links).toHaveCount(7);
        const tops = await links.evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
        expect(new Set(tops).size, 'a row each').toBe(7);
        await expect(page.getByRole('link', { name: 'Products' })).toHaveAttribute('aria-current', 'page');
        const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
        expect(violations.map((v) => v.id)).toEqual([]);
        await photograph(page, info, 'site-menu', false, false);
    });

    test('is worked with the keyboard, and Escape gives the focus back', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Menu' });
        await button.focus();
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: 'Products' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
        await expect(button).toBeFocused();
    });

    test('closes on a tap outside, and on the button', async ({ page }) => {
        const button = page.getByRole('button', { name: 'Menu' });
        const menu = page.getByRole('navigation', { name: 'Main' });
        await button.click();
        await expect(menu).toBeVisible();
        await page.mouse.click(200, 780);
        await expect(menu).toBeHidden();
        await button.click();
        await expect(menu).toBeVisible();
        await button.click();
        await expect(menu).toBeHidden();
    });
});

// A shade says that a table goes on. With the table itself out of sight, its place is one colour but for the shade.
test('a table shades the edge past which more columns lie, and none when it fits', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, 'ferroterm');
    const place = page.locator('.scroll').first();
    const goesOn = () => place.evaluate((one) => one.scrollWidth > one.clientWidth);
    // A band across the middle, clear of the round corners.
    const picture = async () => {
        await place.scrollIntoViewIfNeeded();
        const box = await place.boundingBox();
        if (!box) throw new Error('the table has no place');
        return page.screenshot({ clip: { x: box.x, y: box.y + box.height / 2 - 10, width: box.width, height: 20 } });
    };
    await place.locator('table').evaluate((table) => {
        table.style.visibility = 'hidden';
    });
    expect(await goesOn()).toBe(true);
    const start = await picture();
    await place.evaluate((one) => one.scrollTo(one.scrollWidth, 0));
    expect((await picture()).equals(start), 'the shade is at the other edge').toBe(false);
    await place.evaluate((one) => one.scrollTo(0, 0));
    expect((await picture()).equals(start), 'the shade is back').toBe(true);
    await page.setViewportSize({ width: 1440, height: 844 });
    expect(await goesOn()).toBe(false);
    const fits = await picture();
    await place.evaluate((one) => {
        one.style.background = 'var(--paper)';
    });
    expect((await picture()).equals(fits), 'plain paper').toBe(true);
});

// At twice the size of text the page still fits its width (WCAG 2.2 SC 1.4.4 and 1.4.10).
test('a page zoomed to 200 % holds', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await open(page, 'ferrohealth');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(640);
});
