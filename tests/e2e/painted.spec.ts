// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { expect, test, type Locator, type Page } from '@playwright/test';

import { settled } from './photograph';

// A menu stays open once it opened, and a text is drawn as soon as the page says it is there. Asked in
// rounds of the first picture, not of a later one: some pictures had lacked either (FerroUI #1079).
const ROUNDS = 10;

/** How many colours the picture of `target` has: one when nothing is drawn on its background. */
async function colours(page: Page, target: Locator): Promise<number> {
    const box = await target.boundingBox();
    if (!box) return 0;
    const picture = (await page.screenshot({ clip: box })).toString('base64');
    return page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('no canvas');
        context.drawImage(image, 0, 0);
        const { data: pixels } = context.getImageData(0, 0, image.width, image.height);
        const seen = new Set<string>();
        for (let at = 0; at < pixels.length; at += 4) seen.add(pixels.slice(at, at + 3).join());
        return seen.size;
    }, picture);
}

// A person who asks for less motion turns the theme over, and every text has its new colour at once.
test('without motion a text takes the colour of a new theme at once', async ({ page }) => {
    await page.goto('/?page=patients&theme=light');
    await expect(page.getByRole('row').nth(1)).toBeVisible();
    await settled(page);
    const ink = await page.evaluate(() => {
        const cell = document.querySelector('tbody td span, tbody td') ?? document.body;
        const now = () => [document.body, cell].map((one) => getComputedStyle(one).color);
        const light = now();
        document.documentElement.classList.add('dark');
        return { light, dark: now() };
    });
    expect(ink.dark[0], 'the page has another ink').not.toBe(ink.light[0]);
    expect(ink.dark[1], 'the text of a cell has it too').toBe(ink.dark[0]);
});

for (const theme of ['light', 'dark']) {
    for (const [name, trigger, item] of [
        ['account', /Sam Example/, 'Log out'],
        ['product switcher', /FerroPIX/, /FerroTASK/],
    ] as const) {
        test(`the ${name} menu stays open and is drawn ${theme}`, async ({ page, isMobile }) => {
            test.skip(isMobile, 'a phone lays the account out in the menu sheet');
            const rounds: string[] = [];
            for (let round = 0; round < ROUNDS; round += 1) {
                await page.goto(`/?page=overview&theme=${theme}`);
                const button = page.getByRole('button', { name: trigger }).first();
                await button.click();
                const menu = page.getByRole('menu');
                await expect(menu.getByRole('menuitem', { name: item })).toBeVisible();
                // From here on, a menu that goes leaves a trace, however short it was away.
                await menu.evaluate((popup) => {
                    new MutationObserver(() => {
                        if (!popup.isConnected) document.documentElement.dataset.menuWent = 'yes';
                    }).observe(document.body, { childList: true, subtree: true });
                });
                await settled(page);
                const drawn = await colours(page, menu.getByRole('menuitem', { name: item }));
                const went = (await page.locator('html').getAttribute('data-menu-went')) ?? 'no';
                const expanded = await button.getAttribute('aria-expanded');
                rounds.push(`went ${went}, expanded ${expanded}, ${drawn > 2 ? 'drawn' : `${drawn} colours`}`);
            }
            expect(rounds).toEqual(Array.from({ length: ROUNDS }, () => 'went no, expanded true, drawn'));
        });
    }

    test(`a page's title is drawn as soon as it is there ${theme}`, async ({ page }) => {
        const rounds: string[] = [];
        for (let round = 0; round < ROUNDS; round += 1) {
            await page.goto(`/?page=patients&theme=${theme}`);
            const title = page.getByRole('heading', { level: 1 });
            await expect(title).toBeVisible();
            await settled(page);
            const drawn = await colours(page, title);
            const colour = await title.evaluate((heading) => getComputedStyle(heading).color);
            rounds.push(drawn > 2 ? 'drawn' : `${drawn} colours, the text is ${colour}`);
        }
        expect(rounds).toEqual(Array.from({ length: ROUNDS }, () => 'drawn'));
    });
}
