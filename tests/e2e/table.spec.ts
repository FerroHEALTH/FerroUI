// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { expect, test, type Locator, type Page } from '@playwright/test';

// The table of the `patients` page holds content of real size: names of 71 and 200 characters, an
// unbroken identifier of 60, empty cells, buttons, nine columns and fifty rows.
const desktops = [1024, 1280, 1440, 1508, 1920];

async function openTable(page: Page, theme: string) {
    await page.goto(`/?page=patients&brand=ferropix&theme=${theme}&lang=en&density=comfortable`);
    await expect(page.getByRole('table')).toBeVisible();
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
}

/** Scrolls every container of the table, then the page, to the far corner. */
async function toFarCorner(page: Page) {
    await page.evaluate(async () => {
        const table = document.querySelector('table');
        for (let node = table?.parentElement; node; node = node.parentElement)
            node.scrollTo({ left: node.scrollWidth, top: node.scrollHeight, behavior: 'instant' });
        window.scrollTo({ left: 1e6, top: 1e6, behavior: 'instant' });
        await new Promise((done) => {
            requestAnimationFrame(() => requestAnimationFrame(done));
        });
    });
}

/** Whether nothing covers the middle of what `target` shows on the screen. */
function uncovered(target: Locator): Promise<boolean> {
    return target.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const x = (Math.max(0, box.left) + Math.min(innerWidth, box.right)) / 2;
        const y = (Math.max(0, box.top) + Math.min(innerHeight, box.bottom)) / 2;
        const hit = document.elementFromPoint(x, y);
        return hit !== null && node.contains(hit);
    });
}

/** Holds the far corner to what a reader needs there: whose row it is, and which column. */
async function readable(page: Page, isMobile: boolean) {
    const screen = page.viewportSize() ?? { width: 0, height: 0 };
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect.soft(wide, 'the page is as wide as the screen').toBeLessThanOrEqual(screen.width);

    const bar = page.locator('main header').first();
    const foot = await bar.evaluate((node) => node.getBoundingClientRect().bottom);
    const heads = page.getByRole('columnheader');
    for (const head of [heads.first(), heads.nth(7)]) {
        await expect.soft(head, 'the header row is in view').toBeInViewport({ ratio: 0.9 });
        const top = await head.evaluate((node) => node.getBoundingClientRect().top);
        expect.soft(top, 'the header row stands under the top bar').toBeGreaterThanOrEqual(foot - 1);
        expect.soft(await uncovered(head), 'nothing covers the header row').toBe(true);
    }

    const last = page.getByRole('row').last();
    const name = last.getByRole('cell').first();
    await expect.soft(name, 'the first column is in view').toBeInViewport({ ratio: 0.9 });
    expect.soft(await uncovered(name), 'nothing covers the first column').toBe(true);
    const menu = last.getByRole('button', { name: 'Row actions' });
    await expect.soft(menu, 'the row menu is in view').toBeInViewport({ ratio: 1 });
    expect.soft(await uncovered(menu), 'nothing covers the row menu').toBe(true);

    if (isMobile) return;
    const [side, left] = await Promise.all([
        page.locator('[data-slot="sidebar-container"]').evaluate((node) => node.getBoundingClientRect().right),
        bar.evaluate((node) => node.getBoundingClientRect().left),
    ]);
    expect.soft(left, 'the top bar never lies over the sidebar').toBeGreaterThanOrEqual(side - 1);
}

for (const theme of ['light', 'dark']) {
    test(`a real-size table stays readable at its far corner, ${theme}`, async ({ page, isMobile }, info) => {
        test.setTimeout(90_000);
        for (const width of isMobile ? [390] : desktops) {
            await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
            await openTable(page, theme);
            await page.screenshot({ path: `screenshots/${info.project.name}/${theme}/patients-${width}-top.png` });
            await toFarCorner(page);
            await page.screenshot({ path: `screenshots/${info.project.name}/${theme}/patients-${width}-corner.png` });
            await test.step(`${width} px`, () => readable(page, isMobile));
        }
    });
}

test('a real-size table fits a desktop from 1280 px', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone scrolls the table');
    for (const width of desktops.filter((each) => each >= 1280)) {
        await page.setViewportSize({ width, height: 900 });
        await openTable(page, 'light');
        const over = await page.evaluate(() => {
            const table = document.querySelector('table');
            const place = table?.parentElement?.parentElement;
            return table && place ? table.getBoundingClientRect().width - place.clientWidth : null;
        });
        expect.soft(over, `the table's overflow at ${width} px`).toBeLessThanOrEqual(0.5);
    }
});

// Only a word too long for any column, as an id or a URN, breaks inside: a name never does.
for (const slug of ['audit-trail', 'failures', 'overview', 'patients', 'list', 'revisions']) {
    test(`no ordinary word breaks inside a cell of ${slug}`, async ({ page }) => {
        await page.goto(`/?page=${slug}&brand=ferropix&theme=light&lang=en&density=comfortable`);
        await expect(page.getByRole('table').first()).toBeVisible();
        const broken = await page.locator('[data-slot=table] :is(th, td)').evaluateAll((cells) =>
            cells.flatMap((cell) => {
                const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
                const found: string[] = [];
                while (texts.nextNode()) {
                    for (const word of (texts.currentNode.nodeValue ?? '').matchAll(/(?<!\S)\p{L}{2,12}(?!\S)/gu)) {
                        const range = document.createRange();
                        range.setStart(texts.currentNode, word.index);
                        range.setEnd(texts.currentNode, word.index + word[0].length);
                        const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
                        if (lines.size > 1) found.push(word[0]);
                    }
                }
                return found;
            }),
        );
        expect(broken).toEqual([]);
    });
}

// The masked value and its button stay on one line in a narrow cell, and a revealed value wraps.
for (const theme of ['light', 'dark']) {
    test(`a masked identifier keeps to one line in a cell, ${theme}`, async ({ page, isMobile }, info) => {
        if (!isMobile) await page.setViewportSize({ width: 1280, height: 900 });
        await openTable(page, theme);
        const row = page.getByRole('row').nth(1);
        const show = row.getByRole('button', { name: 'Reveal subject' });
        await show.scrollIntoViewIfNeeded();
        const [value, button] = await Promise.all([row.getByText('•••• 1000').boundingBox(), show.boundingBox()]);
        if (!value || !button) throw new Error('the masked value and its button should show');
        expect(button.width).toBeGreaterThanOrEqual(24);
        expect(button.height).toBeGreaterThanOrEqual(24);
        const apart = Math.abs(value.y + value.height / 2 - button.y - button.height / 2);
        expect(apart, 'the value and the button share a line').toBeLessThan(4);
        await show.click();
        await expect(row.getByRole('button', { name: 'Hide subject' })).toBeVisible();
        await page.mouse.move(0, 0);
        await page.screenshot({ path: `screenshots/${info.project.name}/${theme}/patients-revealed.png` });
    });
}

// WCAG 2.2 SC 2.4.11 (Focus Not Obscured): walking back up the table with the keyboard, no control
// takes the focus under the header row or a pinned column.
test('a focused control is never under the header row or a pinned column', async ({ page, isMobile }) => {
    test.setTimeout(90_000);
    for (const width of isMobile ? [390] : [1024, 1440]) {
        await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
        await openTable(page, 'light');
        await toFarCorner(page);
        await page.getByRole('row').last().getByRole('button', { name: 'Row actions' }).focus();
        for (let step = 0; step < 45; step += 1) {
            await page.keyboard.press('Shift+Tab');
            const covered = await page.evaluate(() => {
                const node = document.activeElement;
                if (!node) return 'nothing has the focus';
                const box = node.getClientRects()[0] ?? node.getBoundingClientRect();
                const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
                return hit && node.contains(hit) ? null : `${node.textContent} is covered`;
            });
            expect.soft(covered, `step ${step} at ${width} px`).toBeNull();
        }
    }
});

test('a list with a narrow first column and a row menu fits its place', async ({ page }) => {
    await page.goto('/?page=revisions&brand=ferropix&theme=light&lang=en&density=comfortable');
    const table = page.getByRole('table');
    await expect(table).toBeVisible();
    const spill = await table.evaluate((node) => node.scrollWidth - (node.parentElement?.clientWidth ?? 0));
    expect(spill, "the table's overflow").toBeLessThanOrEqual(0);
});
