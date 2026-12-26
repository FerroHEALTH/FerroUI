// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Browser, type Locator, type Page, type TestInfo } from '@playwright/test';

import { brands, defaultBrand } from '../../gallery/brands';
import { slugs } from '../../gallery/pages/slugs';
import { photograph } from './photograph';

// WCAG 2.2 Level A and AA, as axe tags them.
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const themes = ['light', 'dark'] as const;

// Photographs the page as it stands and holds it to axe.
async function check(page: Page, info: TestInfo, name: string, whole = true) {
    // The photograph waits for the fonts and shows every transition at its end, as a reader sees it.
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
    await photograph(page, info, name, whole);
    const screen = page.viewportSize();
    // No page scrolls sideways (WCAG 2.2 SC 1.4.10).
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, 'the page is as wide as the screen').toBeLessThanOrEqual(screen?.width ?? 0);
    // One first level heading at most, and no level is skipped on the way down, in the page or in
    // the dialog over it (WCAG 2.2 SC 1.3.1; axe holds this as a best practice only).
    const levels = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
            .filter((heading) => heading.checkVisibility() && !heading.closest('[aria-hidden="true"], [inert]'))
            .map((heading) => ({ level: Number(heading.tagName.slice(1)), text: heading.textContent })),
    );
    expect(levels.filter(({ level }) => level === 1).length, 'one title').toBeLessThanOrEqual(1);
    const jumps = levels.filter(({ level }, at) => level > (levels[at - 1]?.level ?? 1) + 1);
    expect(jumps, 'headings that skip a level').toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(wcag).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

async function open(
    page: Page,
    slug: string,
    theme: string,
    brand: string = defaultBrand,
    lang = 'en',
    density = 'comfortable',
) {
    await page.goto(`/?page=${slug}&brand=${brand}&theme=${theme}&lang=${lang}&density=${density}`);
    await expect(page.locator('#root')).not.toBeEmpty();
}

// Opens a flow page once its canvas shows the opening view. Until then a measured box is off: the
// transform is a transition, which starts from the unset view on the next frame.
async function openCanvas(page: Page, slug: string) {
    await open(page, slug, 'light');
    await expect(page.locator('.react-flow__node').first()).toBeVisible();
    await expect(page.locator('.react-flow__viewport')).not.toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
}

/** Where `target` stands on the page. */
async function placeOf(target: Locator) {
    const found = await target.boundingBox();
    if (!found) throw new Error('the element is not drawn');
    return found;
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
    // On a desktop the account is the user menu; on a phone it is laid out in the menu sheet.
    test(`the account ${theme} passes axe`, async ({ page, isMobile }, info) => {
        await open(page, 'overview', theme);
        if (isMobile) {
            await page.getByRole('button', { name: 'Open the menu' }).click();
            await expect(page.getByRole('dialog').getByRole('button', { name: 'Log out' })).toBeVisible();
        } else {
            await page.getByRole('button', { name: /Sam Example/ }).click();
            await expect(page.getByRole('menuitem', { name: 'Log out' })).toBeVisible();
        }
        await check(page, info, `${theme}/open-account`);
    });

    // A console that reads without a session draws the shell for a visitor, whose menu ends in Sign in.
    test(`the visitor's account ${theme} passes axe`, async ({ page, isMobile }, info) => {
        await page.goto(`/?page=overview&brand=${defaultBrand}&theme=${theme}&lang=en&viewer=visitor`);
        if (isMobile) {
            await page.getByRole('button', { name: 'Open the menu' }).click();
            await expect(page.getByRole('dialog').getByRole('link', { name: 'Sign in' })).toBeVisible();
        } else {
            await page.getByRole('button', { name: /Not signed in/ }).click();
            await expect(page.getByRole('menuitem', { name: 'Sign in' })).toBeVisible();
        }
        await check(page, info, `${theme}/open-visitor-account`);
    });

    // On a phone the switcher sits in the sidebar header of the menu sheet.
    test(`the product switcher ${theme} passes axe`, async ({ page, isMobile }, info) => {
        await open(page, 'overview', theme);
        if (isMobile) await page.getByRole('button', { name: 'Open the menu' }).click();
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
        await dialog.getByLabel('Type the number of the merge: M-2207').fill('M-2207');
        await expect(dialog.getByRole('button', { name: 'Undo merge' })).toBeEnabled();
    });

    // A form control in a confirm dialog reads in the foreground colour, hovered and focused.
    test(`the confirm dialog with form controls ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'detail', theme);
        await page.getByRole('button', { name: 'More actions' }).click();
        await page.getByRole('menuitem', { name: 'Restrict access…' }).click();
        const dialog = page.getByRole('alertdialog', { name: 'Restrict access to Jordan Sample?' });
        await expect(dialog.getByRole('combobox', { name: 'Reason' })).toBeVisible();
        await dialog.getByRole('combobox', { name: 'Reason' }).hover();
        await check(page, info, `${theme}/open-confirm-form-hovered`);
        await dialog.getByLabel('Note').focus();
        await check(page, info, `${theme}/open-confirm-form-focused`);
        await dialog.getByRole('checkbox', { name: "Tell the person's care team" }).focus();
        await check(page, info, `${theme}/open-confirm-form-checkbox`);
    });

    // The pointer changes the select's background in the dark theme, under its placeholder.
    test(`an empty select under the pointer ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'form', theme);
        const team = page.getByRole('combobox', { name: 'Steward team' });
        await expect(team).toContainText('Choose a team');
        await team.hover();
        await check(page, info, `${theme}/form-select-hovered`);
    });

    test(`the side sheet ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'detail', theme);
        await page.getByRole('button', { name: 'Merge into…' }).click();
        await expect(page.getByRole('dialog', { name: 'Merge Jordan Sample' })).toBeVisible();
        await check(page, info, `${theme}/open-sheet`);
    });

    // A sheet of size md whose choice cards stack, as its width is under the cards' container query.
    test(`the import sheet ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'import', theme);
        await page.getByRole('button', { name: 'Import a release' }).click();
        const sheet = page.getByRole('dialog', { name: 'Import a release' });
        await expect(sheet).toBeVisible();
        const cards = sheet.getByRole('radiogroup', { name: 'Kind of file' }).locator('label');
        const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()];
        expect(second?.y).toBeGreaterThan((first?.y ?? 0) + (first?.height ?? 0) - 1);
        await check(page, info, `${theme}/open-import-sheet`);
    });

    // The file field refuses an empty submit, then takes a file through its native input and shows it.
    test(`the import sheet's file field ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'import', theme);
        await page.getByRole('button', { name: 'Import a release' }).click();
        const sheet = page.getByRole('dialog', { name: 'Import a release' });
        await sheet.getByRole('button', { name: 'Start build' }).click();
        const field = sheet.getByLabel('Release file');
        await expect(field).toHaveAttribute('aria-invalid', 'true');
        await check(page, info, `${theme}/open-import-sheet-refused`);
        await field.setInputFiles({
            name: 'Invented_2.82.zip',
            mimeType: 'application/zip',
            buffer: Buffer.alloc(4_096),
        });
        await expect(sheet.getByRole('button', { name: 'Remove Invented_2.82.zip' })).toBeVisible();
        await check(page, info, `${theme}/open-import-sheet-file`);
        await sheet.getByRole('button', { name: 'Remove Invented_2.82.zip' }).click();
        await expect(field).toBeFocused();
    });

    // A started import shows its upload as a progressbar named by the file it sends.
    test(`the import sheet's upload ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'import', theme);
        await page.getByRole('button', { name: 'Import a release' }).click();
        const sheet = page.getByRole('dialog', { name: 'Import a release' });
        await sheet.getByLabel('Release file').setInputFiles({
            name: 'Invented_2.82.zip',
            mimeType: 'application/zip',
            buffer: Buffer.alloc(4_096),
        });
        await sheet.getByRole('button', { name: 'Start build' }).click();
        const bar = sheet.getByRole('progressbar', { name: 'Uploading Invented_2.82.zip' });
        await expect(bar).toHaveAttribute('aria-valuenow', '42');
        await expect(sheet.getByRole('button', { name: 'Start build' })).toBeDisabled();
        await check(page, info, `${theme}/open-import-sheet-uploading`);
    });

    // The page's checkbox is mixed while some rows are picked, picks the rest with Space, and the bar counts them.
    test(`the failures' selection ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'failures', theme);
        const all = page.getByRole('checkbox', { name: 'Select every row on this page' });
        await expect(all).toHaveAttribute('aria-checked', 'mixed');
        await all.focus();
        await page.keyboard.press('Space');
        await expect(all).toBeChecked();
        await expect(page.getByText('7 selected')).toBeVisible();
        await check(page, info, `${theme}/open-failures-all-selected`);
        await all.click();
        await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(0);
    });

    // Retry draws BRIDGE-Toast: the title, a muted second line and Undo, which picks the rows again.
    test(`the failures' retry notice ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'failures', theme);
        await page.getByRole('button', { name: 'Retry' }).click();
        await expect(page.getByText('Retry queued for 2 failures')).toBeVisible();
        await expect(page.getByText('The lanes try them again within a minute.')).toBeVisible();
        await check(page, info, `${theme}/open-failures-retry-toast`);
        await page.getByRole('button', { name: 'Undo' }).click();
        await expect(page.getByText('2 selected')).toBeVisible();
    });

    // A write-only secret shows whether it is set, never its value, and takes a new one in a password input.
    test(`the credentials sheet's secret field ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'credentials', theme);
        await page.getByRole('button', { name: 'OAuth 2.0, credentials of north-gp-2-q' }).click();
        const sheet = page.getByRole('dialog', { name: 'Credentials of north-gp-2-q' });
        const modes = sheet.getByRole('radiogroup', { name: 'Client secret' });
        await expect(modes.getByRole('radio', { name: 'Keep' })).toBeChecked();
        await check(page, info, `${theme}/open-credentials-sheet`);
        await modes.getByRole('radio', { name: 'Set a value' }).click();
        await sheet.getByRole('button', { name: 'Save as revision' }).click();
        const value = sheet.getByLabel('New value');
        await expect(value).toHaveAttribute('type', 'password');
        await expect(value).toHaveAttribute('aria-invalid', 'true');
        await check(page, info, `${theme}/open-credentials-sheet-refused`);
        await modes.getByRole('radio', { name: 'Read from a file' }).click();
        await expect(sheet.getByLabel('File path')).toBeVisible();
    });

    // A logged search is a search landmark that runs on Enter or its button, never while typing.
    test(`the list's submit search ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'list', theme);
        const placeholder = 'Name and birth date, as written on the card';
        const search = page.getByRole('search', { name: placeholder });
        await search.getByRole('searchbox', { name: placeholder }).fill('Invented');
        await expect(search.getByRole('button', { name: 'Search' })).toBeVisible();
        await page.keyboard.press('Enter');
        await check(page, info, `${theme}/open-list-search`);
    });

    // An open facet with a value picked shows its clear action, and its listbox owns options and groups only.
    test(`the open facet ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'list', theme);
        await page.getByRole('button', { name: 'State' }).click();
        const values = page.getByRole('listbox');
        await values.getByRole('option').first().click();
        await expect(values.getByRole('option', { name: 'Clear filter' })).toBeVisible();
        await check(page, info, `${theme}/open-facet`);
    });

    // The day-range filter opens its calendar, moves by day with the arrows and picks with Enter.
    test(`the day-range filter ${theme} passes axe`, async ({ page }, info) => {
        await open(page, 'audit-trail', theme);
        await page.getByRole('button', { name: /^Date/ }).click();
        const picker = page.getByRole('dialog', { name: 'Date' });
        await expect(picker).toBeVisible();
        await check(page, info, `${theme}/open-date-range`);
        const first = picker.getByRole('button', { name: /Tuesday, 1 December 2026/ });
        await first.focus();
        await expect(first).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(picker.getByRole('button', { name: /Wednesday, 2 December 2026/ })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('button', { name: /^Date/ })).toContainText(/1\s–\s2 Dec 2026/);
    });
}

// Compact density on the pages with tables and items, light and dark.
for (const slug of ['list', 'help']) {
    for (const theme of themes) {
        test(`${slug} compact ${theme} passes axe`, async ({ page }, info) => {
            await open(page, slug, theme, defaultBrand, 'en', 'compact');
            await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
            await check(page, info, `${theme}/${slug}-compact`);
        });
    }
}

// The diagnostic wraps its request ids, so no part of it hides behind a scroll a keyboard cannot reach.
test('the diagnostic on the Help page never scrolls sideways', async ({ page }) => {
    await open(page, 'help', 'light');
    const diagnostic = page.locator('pre');
    await expect(diagnostic).toContainText('Last requests');
    const overflow = await diagnostic.evaluate((block) => block.scrollWidth - block.clientWidth);
    expect(overflow).toBe(0);
});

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

// The flow layer: each preset in edit mode as well, every node reachable by Tab and named, and
// the outline listing the same nodes as the graph.
for (const slug of ['flow-plan', 'flow-execution', 'flow-pipeline', 'flow-hub', 'flow-mapping', 'flow-columns']) {
    for (const theme of themes) {
        test(`${slug} in edit mode ${theme} passes axe`, async ({ page, isMobile }, info) => {
            await open(page, slug, theme);
            await page
                .getByRole('radio', { name: 'Edit' })
                .or(page.getByRole('button', { name: 'Edit' }))
                .click();
            if (!isMobile) await expect(page.locator('.react-flow__node').first()).toBeVisible();
            await check(page, info, `${theme}/${slug}-edit`);
        });
    }

    test(`${slug}: the outline names every node of the graph`, async ({ page, isMobile }) => {
        await open(page, slug, 'light');
        if (isMobile) {
            await expect(page.getByRole('tree')).toBeVisible();
            return;
        }
        // A lane's band and a column's heading are scenery, and no node of the flow.
        const graph = page.locator('.react-flow__node:not(.react-flow__node-lane):not(.react-flow__node-heading)');
        await expect(graph.first()).toBeVisible();
        const names = await graph.evaluateAll((nodes) =>
            nodes.map((node) => node.getAttribute('aria-label')).toSorted(),
        );
        expect(names.every((name) => name !== null && name !== '')).toBe(true);
        await graph.first().focus();
        await expect(graph.first()).toBeFocused();
        await page.getByRole('button', { name: 'List' }).click();
        const items = await page
            .getByRole('treeitem')
            .evaluateAll((rows) => rows.map((row) => row.textContent).toSorted());
        expect(items).toEqual(names);
    });
}

// The minimap is an overlay: at first paint no node lies under it, at either desktop width.
for (const width of [1440, 1280]) {
    for (const slug of ['flow-plan', 'flow-execution', 'flow-pipeline', 'flow-hub', 'flow-mapping', 'flow-columns']) {
        test(`${slug}: no node lies under the minimap at first paint at ${width} px`, async ({ page, isMobile }) => {
            test.skip(isMobile, 'a phone draws the outline, not the graph');
            await page.setViewportSize({ width, height: 900 });
            await openCanvas(page, slug);
            await expect(page.locator('.react-flow__minimap')).toBeVisible();
            const under = await page.locator('.react-flow').evaluate((canvas) => {
                const map = canvas.querySelector('.react-flow__minimap')?.getBoundingClientRect();
                if (!map) return ['no minimap'];
                return [...canvas.querySelectorAll<HTMLElement>('.react-flow__node')]
                    .filter((node) => {
                        const box = node.getBoundingClientRect();
                        return (
                            box.right > map.left && box.left < map.right && box.bottom > map.top && box.top < map.bottom
                        );
                    })
                    .map((node) => node.dataset.id ?? '');
            });
            expect(under).toEqual([]);
        });
    }
}

// The canvas starts at a zoom where card text reads, and Fit view keeps a margin, so every node
// and every connection point lies inside the canvas.
for (const slug of ['flow-plan', 'flow-execution', 'flow-pipeline', 'flow-hub', 'flow-mapping', 'flow-columns']) {
    test(`${slug}: every node and connection point lies inside the canvas`, async ({ page, isMobile }) => {
        test.skip(isMobile, 'a phone draws the outline, not the graph');
        await openCanvas(page, slug);
        const zoom = await page
            .locator('.react-flow__viewport')
            .evaluate((viewport) => new DOMMatrix(getComputedStyle(viewport).transform).a);
        expect(zoom).toBeGreaterThanOrEqual(0.849);
        // The reader starts where the flow starts: the top row lies inside the canvas at first paint,
        // within the 24 px margin when the graph opens at the readable zoom.
        const { gap, height } = await page.locator('.react-flow').evaluate((canvas) => {
            const tops = [...canvas.querySelectorAll('.react-flow__node')].map(
                (node) => node.getBoundingClientRect().top,
            );
            const box = canvas.getBoundingClientRect();
            return { gap: Math.min(...tops) - box.top, height: box.height };
        });
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThanOrEqual(zoom < 0.851 ? 48 : height);
        await page.getByRole('button', { name: 'Fit view' }).click();
        // The fit lands once the nodes are measured, so the check waits for it.
        await expect
            .poll(async () => {
                const pane = await page
                    .locator('.react-flow')
                    .evaluate((flow) => flow.getBoundingClientRect().toJSON() as DOMRect);
                const parts = await page
                    .locator('.react-flow__node:not(.react-flow__node-lane), .react-flow__handle')
                    .evaluateAll((all) => all.map((part) => part.getBoundingClientRect().toJSON() as DOMRect));
                return parts.filter(
                    (box) =>
                        box.left < pane.left ||
                        box.right > pane.right ||
                        box.top < pane.top ||
                        box.bottom > pane.bottom,
                ).length;
            })
            .toBe(0);
    });
}

// The box is as high as the graph needs at the readable zoom, so a federation opens whole from its
// callers to the last node, and the window still holds the whole box under a console's top bar.
for (const width of [1440, 1280]) {
    test(`flow-columns: the whole height of the graph is in view when it opens at ${width} px`, async ({
        page,
        isMobile,
    }) => {
        test.skip(isMobile, 'a phone draws the outline, not the graph');
        await page.setViewportSize({ width, height: 900 });
        await openCanvas(page, 'flow-columns');
        const { cut, height, zoom } = await page.locator('.react-flow').evaluate((canvas) => {
            const box = canvas.getBoundingClientRect();
            const viewport = canvas.querySelector('.react-flow__viewport');
            return {
                cut: [...canvas.querySelectorAll<HTMLElement>('.react-flow__node')]
                    .filter((node) => {
                        const card = node.getBoundingClientRect();
                        return card.top < box.top || card.bottom > box.bottom;
                    })
                    .map((node) => node.dataset.id ?? ''),
                height: box.height,
                zoom: viewport ? new DOMMatrix(getComputedStyle(viewport).transform).a : 0,
            };
        });
        expect(cut).toEqual([]);
        expect(zoom).toBeGreaterThanOrEqual(0.849);
        expect(height).toBeGreaterThan(512);
        expect(height).toBeLessThanOrEqual(900 - 80);
    });
}

// The outline keeps the page's order (callers, gateway, services, organisations), never the places.
for (const theme of themes) {
    test(`flow-columns: the outline in the page's order ${theme} passes axe`, async ({ page, isMobile }, info) => {
        await open(page, 'flow-columns', theme);
        if (!isMobile) await page.getByRole('button', { name: 'List' }).click();
        const items = page.getByRole('tree').getByRole('treeitem');
        await expect(items.first()).toHaveText('Caller: Invented EPD');
        await expect(items.nth(3)).toHaveText('Gateway: Invented gateway');
        await expect(items.nth(4)).toHaveText('Service: Record locator');
        await expect(items.nth(8)).toHaveText('Organisation: Hospital A');
        await expect(items.nth(9)).toHaveText('Node: hospital-a-1, 120 ms');
        await expect(items.last()).toHaveText('Node: pharmacy-1, 150 ms');
        await check(page, info, `${theme}/flow-columns-outline`);
    });
}

// The columns preset reads top to bottom: the callers above the gateway, the columns beside it on
// one line, and each organisation's nodes beside it.
test('flow-columns: the callers stand above the gateway and the columns on either side', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone draws the outline, not the graph');
    await openCanvas(page, 'flow-columns');
    const box = async (name: string) => {
        const found = await page.locator(`.react-flow__node[aria-label="${name}"]`).boundingBox();
        expect(found, name).not.toBeNull();
        return found ?? { x: 0, y: 0, width: 0, height: 0 };
    };
    const gateway = await box('Gateway: Invented gateway');
    const caller = await box('Caller: Contact point');
    const service = await box('Service: Record locator');
    const organisation = await box('Organisation: Hospital A');
    expect(caller.y + caller.height).toBeLessThan(gateway.y);
    expect(service.x + service.width).toBeLessThan(gateway.x);
    expect(organisation.x).toBeGreaterThan(gateway.x + gateway.width);
    const member = await box('Node: hospital-a-1, 120 ms');
    expect(member.x).toBeGreaterThan(organisation.x + organisation.width);
    const lastService = await box('Service: Audit');
    const lastOrganisation = await box('Organisation: Pharmacy');
    const middle = gateway.y + gateway.height / 2;
    expect(Math.abs((service.y + lastService.y + lastService.height) / 2 - middle)).toBeLessThan(1);
    // The right block is the organisations with their groups of nodes, centred on the gateway as one.
    const lastMember = await box('Node: pharmacy-1, 150 ms');
    const top = Math.min(organisation.y, member.y);
    const bottom = Math.max(lastOrganisation.y + lastOrganisation.height, lastMember.y + lastMember.height);
    expect(Math.abs((top + bottom) / 2 - middle)).toBeLessThan(1);
    await expect(page.locator('.react-flow__node-heading')).toHaveText([
        'Used by the gateway',
        'Organisations asked',
        'Their nodes',
    ]);
});

// Nothing is picked at first. Picking a node opens its details over the graph and moves focus to
// them; Close, Escape or the pane closes them and gives focus back to the node.
for (const theme of themes) {
    test(`flow-columns: the details of a picked node ${theme} pass axe`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'a phone draws the outline, not the graph');
        await open(page, 'flow-columns', theme);
        await expect(page.locator('.react-flow__node').first()).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        const node = page.locator('.react-flow__node[aria-label="Node: laboratory-1, no answer"]');
        await node.click();
        const details = page.getByRole('figure').getByRole('dialog', { name: 'Node: laboratory-1, no answer' });
        await expect(details).toBeFocused();
        await check(page, info, `${theme}/flow-columns-details`);
        await details.getByRole('button', { name: 'Close' }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(node).toBeFocused();
    });
}

test('flow-columns: Escape and the pane close the details', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone draws the outline, not the graph');
    await open(page, 'flow-columns', 'light');
    const node = page.locator('.react-flow__node[aria-label="Gateway: Invented gateway"]');
    await node.click();
    await expect(page.getByRole('dialog', { name: 'Gateway: Invented gateway' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(node).toBeFocused();
    await node.click();
    await expect(page.getByRole('dialog', { name: 'Gateway: Invented gateway' })).toBeVisible();
    await page.locator('.react-flow__pane').click({ position: { x: 8, y: 8 } });
    await expect(page.getByRole('dialog')).toHaveCount(0);
});

// A step card's rows fit its box in either theme, so no title, kind or line runs out of it.
for (const slug of ['flow-plan', 'flow-execution', 'flow-pipeline', 'flow-hub', 'flow-mapping', 'flow-columns']) {
    for (const theme of themes) {
        test(`${slug}: every step card holds its text ${theme}`, async ({ page, isMobile }) => {
            test.skip(isMobile, 'a phone draws the outline, not the graph');
            await open(page, slug, theme);
            const cards = page.locator('.react-flow__node-status div.overflow-hidden');
            await expect(cards.first()).toBeVisible();
            const over = await cards.evaluateAll((all) =>
                all
                    .filter((card) => card.scrollHeight > card.clientHeight || card.scrollWidth > card.clientWidth)
                    .map((card) => card.closest('.react-flow__node')?.getAttribute('aria-label')),
            );
            expect(over).toEqual([]);
        });
    }
}

// A read-only canvas whose console takes no node changes still reports the node picked on it.
test('flow-hub: picking a node in read mode shows its details', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone draws the outline, not the graph');
    await open(page, 'flow-hub', 'light');
    await page.locator('.react-flow__node[aria-label="Federation: Acme broker"]').click();
    await expect(page.getByRole('dialog', { name: 'Federation: Acme broker' })).toBeVisible();
});

// The layout keeps room for the word on every edge, so no word lies under a node it joins.
for (const [slug, words] of [
    ['flow-mapping', 5],
    ['flow-pipeline', 1],
] as const) {
    test(`${slug}: every edge's word lies clear of the nodes`, async ({ page, isMobile }) => {
        test.skip(isMobile, 'a phone draws the outline, not the graph');
        await openCanvas(page, slug);
        const labels = page.locator('.react-flow__edgelabel-renderer span');
        await expect(labels).toHaveCount(words);
        const nodes = await page
            .locator('.react-flow__node:not(.react-flow__node-lane)')
            .evaluateAll((all) => all.map((node) => node.getBoundingClientRect().toJSON() as DOMRect));
        const boxes = await labels.evaluateAll((all) =>
            all.map((label) => ({ text: label.textContent, box: label.getBoundingClientRect().toJSON() as DOMRect })),
        );
        const under = boxes.filter(({ box }) =>
            nodes.some(
                (node) =>
                    box.left < node.right && box.right > node.left && box.top < node.bottom && box.bottom > node.top,
            ),
        );
        expect(under.map(({ text }) => text)).toEqual([]);
    });
}

// The stacked chart draws a segment per channel in every hour and names the channels in a legend.
test('the stacked bar chart draws every segment and its legend', async ({ page }) => {
    await open(page, 'overview', 'light');
    const chart = page.locator('[data-slot="card"]', { hasText: 'Records fed per hour, by channel' });
    await expect(chart.locator('.recharts-bar-rectangle')).toHaveCount(72);
    for (const channel of ['FHIR', 'HL7 v2', 'PMIR']) {
        await expect(chart.locator('.recharts-legend-wrapper').getByText(channel, { exact: true })).toBeVisible();
    }
});

// Names that start alike read apart only when each shows every word, so a long one wraps in its row,
// its toggle beside the first line, and a short one keeps the row's height.
test('a long name in the tree wraps, and every word shows', async ({ page }) => {
    await open(page, 'tree', 'light');
    const tree = page.getByRole('tree', { name: 'Hierarchy' });
    // The row by its id, because its name changes below.
    const id = await tree.getByRole('treeitem', { name: 'Diabetes mellitus 5', exact: true }).getAttribute('id');
    const item = tree.locator(`[id="${id}"]`);
    const [toggle, name] = [item.locator('> span').nth(0), item.locator('> span').nth(1)];
    const before = await placeOf(item);
    expect(before.height).toBeCloseTo(30, 0);
    const beside = (await placeOf(toggle)).y - before.y;
    await name.evaluate((node) => {
        node.textContent = 'Type 2 diabetes mellitus with other specified complications, an invented long name '.repeat(
            4,
        );
    });
    const after = await placeOf(item);
    expect(after.height).toBeGreaterThan(before.height + 15);
    expect((await placeOf(toggle)).y - after.y).toBeCloseTo(beside, 0);
    expect(await name.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    expect(await item.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
});

// The tree takes one tab stop on the current page, then moves and opens with the arrow keys.
test('the tree moves, opens and closes with the keyboard', async ({ page }) => {
    await open(page, 'tree', 'light');
    const tree = page.getByRole('tree', { name: 'Hierarchy' });
    const current = tree.getByRole('treeitem', { name: 'Diabetes mellitus 5', exact: true });
    await current.focus();
    await page.keyboard.press('ArrowDown');
    await expect(tree.getByRole('treeitem', { name: /^Type 1 diabetes/ })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(current).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(current).toHaveAttribute('aria-expanded', 'false');
    await expect(tree.getByRole('treeitem', { name: /^Type 1 diabetes/ })).toHaveCount(0);
    await page.keyboard.press('ArrowRight');
    await expect(current).toHaveAttribute('aria-expanded', 'true');
});

// A run's result opens its JSON, which scrolls inside a named region on a phone.
for (const theme of themes) {
    test(`a run's JSON opens and passes axe ${theme}`, async ({ page }, info) => {
        await open(page, 'operation', theme);
        const toggle = page.getByRole('button', { name: 'Parameters JSON', exact: true });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.getByRole('button', { name: 'Copy Parameters JSON' })).toBeVisible();
        await check(page, info, `${theme}/operation-json`);
    });
}

// A list that fits on the first page at the smallest size draws no pager.
for (const theme of themes) {
    test(`a short list draws no pager ${theme}`, async ({ page }, info) => {
        await open(page, 'list', theme);
        await expect(page.getByText('Rows per page')).toBeVisible();
        await page.getByRole('button', { name: 'State' }).click();
        await page.getByRole('option', { name: /^Merged/ }).click();
        await page.keyboard.press('Escape');
        await expect(page.getByText('Rows per page')).toHaveCount(0);
        await expect(page.getByRole('row')).toHaveCount(3);
        await check(page, info, `${theme}/list-short`);
    });
}

// A long key wraps inside its column and never reaches its value, on a desktop and a phone.
for (const theme of themes) {
    test(`a settings key stays in its column ${theme}`, async ({ page }, info) => {
        await open(page, 'settings', theme);
        const term = page.locator('dt', { hasText: 'cdr.endpoint.credentials.oauth.client_id' });
        await expect(term).toBeVisible();
        for (const row of await page.locator('dl > div').all()) {
            const [dt, dd] = await Promise.all([
                row.locator('dt').boundingBox(),
                row.locator('dd').first().boundingBox(),
            ]);
            expect(dt).not.toBeNull();
            expect(dd).not.toBeNull();
            if (dt && dd) expect(dt.x + dt.width).toBeLessThanOrEqual(dd.x);
            expect(await row.locator('dt').evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
            // In a card narrower than 28 rem the source sits under the value, so the value keeps its column.
            const aside = (await row.locator('dd').count()) > 1 ? await row.locator('dd').nth(1).boundingBox() : null;
            if (info.project.name === 'phone' && dd && aside) {
                expect(aside.y).toBeGreaterThanOrEqual(dd.y + dd.height - 1);
                expect(aside.y).toBeLessThanOrEqual(dd.y + dd.height + 8);
                expect(aside.x).toBe(dd.x);
            }
        }
        await check(page, info, `${theme}/settings-long-keys`);
    });
}

// A long placeholder reads whole on a desktop; on a phone the field fills its row.
test('a search field fits its placeholder on a desktop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'on a phone the field fills the row');
    await open(page, 'list', 'light');
    const field = page.getByRole('searchbox', { name: 'Name and birth date, as written on the card' });
    const room = await field.evaluate((input: HTMLInputElement) => {
        const style = getComputedStyle(input);
        const context = document.createElement('canvas').getContext('2d');
        if (!context) return -1;
        context.font = style.font;
        const text = context.measureText(input.placeholder).width;
        return input.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight) - text;
    });
    expect(room).toBeGreaterThanOrEqual(0);
});

// A record's tabs scroll in one row inside their nav on a phone and wrap on a desktop; the page
// never scrolls sideways (WCAG 2.2 SC 1.4.10).
for (const theme of themes) {
    test(`a record's tabs stay inside the page ${theme}`, async ({ page, isMobile }, info) => {
        await open(page, 'detail', theme);
        const nav = page.getByRole('navigation', { name: 'Person' });
        const links = nav.getByRole('link');
        await expect(links).toHaveCount(14);
        const tops = await links.evaluateAll((all) => all.map((link) => link.getBoundingClientRect().top));
        const overflow = await nav.evaluate((node) => node.scrollWidth - node.clientWidth);
        if (isMobile) {
            expect(new Set(tops).size).toBe(1);
            expect(overflow).toBeGreaterThan(0);
        } else {
            expect(new Set(tops).size).toBeGreaterThan(1);
            expect(overflow).toBe(0);
        }
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
        ).toBe(0);
        await check(page, info, `${theme}/detail-tabs`);
    });
}

// The eye of a note that wraps on a phone stands before its first word, never at the edge of the page.
test('the audit note of a forbidden page keeps its icon beside its text', async ({ page }) => {
    await open(page, 'forbidden', 'light');
    const note = page.getByRole('note');
    await expect(note).toBeVisible();
    const gap = await note.evaluate((node) => {
        const words = document.createRange();
        words.selectNodeContents(node.lastChild ?? node);
        const first = words.getClientRects()[0];
        const icon = node.querySelector('svg')?.getBoundingClientRect();
        return first && icon ? { apart: first.left - icon.right, level: Math.abs(first.top - icon.top) } : null;
    });
    expect(gap).not.toBeNull();
    expect(gap?.apart).toBeGreaterThanOrEqual(0);
    expect(gap?.apart).toBeLessThanOrEqual(8);
    expect(gap?.level).toBeLessThanOrEqual(4);
});

// A record of thirteen views, as many as the largest record of a console has.
test("a record's thirteen tabs take one row of a desktop", async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone keeps every row of tabs to one line that scrolls');
    await open(page, 'record', 'light');
    expect(page.viewportSize()?.width).toBe(1440);
    const links = page.getByRole('navigation', { name: 'Record' }).getByRole('link');
    await expect(links).toHaveCount(13);
    const tops = await links.evaluateAll((all) => all.map((link) => link.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
});

// A line wider than the screen scrolls inside its block, and the page stays as wide as the screen
// (WCAG 2.2 SC 1.4.10).
test('a long line scrolls inside its block, never the page', async ({ page }) => {
    await open(page, 'json', 'light');
    const block = page.getByRole('region', { name: 'Concept map JSON' });
    await expect(block).toBeVisible();
    const screen = page.viewportSize();
    expect(screen).not.toBeNull();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(screen?.width ?? 0);
    expect(await block.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
});

// Tabs inside a page scroll in their own row on a phone, and the tab picked last comes into view.
test('tabs wider than a phone scroll inside their row', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a desktop shows every tab');
    await open(page, 'operation', 'light');
    const row = page.getByRole('tablist');
    expect(await row.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
    const last = page.getByRole('tab', { name: '$expand' });
    await last.click();
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect(last).toBeInViewport({ ratio: 1 });
    expect(await row.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
});

// A sandbox's sign-in page shows its demo account above the form, and each value copies.
test('the demo account copies and says so on the sign-in page', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, 'sign-in-demo', 'light');
    const block = page.getByRole('region', { name: 'Demo account' });
    const [above, form] = await Promise.all([block.boundingBox(), page.locator('form').boundingBox()]);
    expect(above && form).toBeTruthy();
    if (!above || !form) return;
    expect(above.y + above.height).toBeLessThanOrEqual(form.y);
    for (const [name, value] of [
        ['Copy username', 'demo.nurse'],
        ['Copy password', 'invented-words-only'],
    ] as const) {
        await block.getByRole('button', { name }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(value);
    }
    await expect(page.locator('[aria-live="polite"]').getByText('Copied').first()).toBeVisible();
});

// On a phone the current tab is scrolled into view, and an edge where more tabs lie fades, so a cut
// tab reads as one more to scroll to.
for (const theme of themes) {
    test(`a record's current tab past the edge scrolls into view ${theme}`, async ({ page, isMobile }, info) => {
        test.skip(!isMobile, 'a desktop wraps the tabs, so none lies past the edge');
        await page.goto(
            `/?page=detail&view=documents&brand=${defaultBrand}&theme=${theme}&lang=en&density=comfortable`,
        );
        const nav = page.getByRole('navigation', { name: 'Person' });
        const current = nav.getByRole('link', { name: /Documents/ });
        await expect(current).toHaveAttribute('aria-current', 'page');
        const row = await nav.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect);
        const tab = await current.evaluate((node) => node.getBoundingClientRect().toJSON() as DOMRect);
        expect(tab.left).toBeGreaterThanOrEqual(row.left);
        expect(tab.right).toBeLessThanOrEqual(row.right);
        const fade = () => nav.evaluate((node) => node.style.maskImage);
        await expect.poll(fade).toMatch(/^linear-gradient\(to right, transparent,/);
        await check(page, info, `${theme}/detail-tabs-scrolled`);
        await nav.evaluate((node) => node.scrollTo({ left: 0 }));
        await expect.poll(fade).toMatch(/^linear-gradient\(to right, black,.*, transparent\)$/);
    });
}

// A step's word keeps its own column and its detail wraps under its title, inside the step.
for (const theme of themes) {
    test(`a step's word and detail stay clear of its title ${theme}`, async ({ page }) => {
        await open(page, 'run', theme);
        const steps = page.getByRole('list', { name: 'Steps of the run' }).getByRole('listitem');
        await expect(steps).toHaveCount(5);
        for (const step of await steps.all()) {
            const box = await step.boundingBox();
            const title = await step.locator('[data-slot="item-title"]').boundingBox();
            const word = await step.locator(':scope > span').last().boundingBox();
            expect(box && title && word).toBeTruthy();
            if (!box || !title || !word) continue;
            if (word.width > 1) expect(title.x + title.width).toBeLessThanOrEqual(word.x);
            const detail = step.locator('[data-slot="item-description"]');
            if ((await detail.count()) === 1) {
                const under = await detail.boundingBox();
                expect(under).not.toBeNull();
                if (!under) continue;
                expect(under.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
                expect(under.x + under.width).toBeLessThanOrEqual(box.x + box.width);
            }
        }
    });
}

// A record's avatar sits beside the name: level with its first line on a phone, centred on a desktop.
test("a record header's avatar sits beside the name", async ({ page, isMobile }) => {
    await open(page, 'detail', 'light');
    const heading = page.getByRole('heading', { level: 1, name: 'Jordan Sample' });
    const avatar = page.locator('header [data-slot="avatar"]');
    const line = page.locator('[data-slot="page-header"] p');
    const [name, mark, under] = await Promise.all([placeOf(heading), placeOf(avatar), placeOf(line)]);
    expect(mark.x + mark.width).toBeLessThanOrEqual(name.x);
    if (isMobile) {
        expect(Math.abs(mark.y - name.y)).toBeLessThanOrEqual(4);
    } else {
        expect(name.x, 'the name and its line start together').toBeCloseTo(under.x, 0);
        const middle = (name.y + under.y + under.height) / 2;
        expect(Math.abs(mark.y + mark.height / 2 - middle)).toBeLessThanOrEqual(2);
    }
});

// The background a control draws, read in a page that runs script.
async function background(control: Locator): Promise<string> {
    return control.evaluate((node) => getComputedStyle(node).backgroundColor);
}

// Serves `html` to `page`, which runs no script, as a server-rendered console reaches a browser
// with scripts off, and photographs it once `act` has used it.
async function still(page: Page, info: TestInfo, html: string, name: string, act: () => Promise<void>) {
    await page.route('**/still.html', (route) => route.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('/still.html');
    await act();
    await photograph(page, info, name, true, false);
}

// The scripted gallery's markup of a page, with each native input's state written as its
// `checked` attribute, as a server renders it.
async function markup(
    browser: Browser,
    info: TestInfo,
    slug: string,
    theme: string,
    before?: (lit: Page) => Promise<void>,
) {
    // A context Playwright Test opens takes the test's options, so script is turned back on.
    const context = await browser.newContext({
        baseURL: info.project.use.baseURL,
        viewport: info.project.use.viewport,
        javaScriptEnabled: true,
    });
    const lit = await context.newPage();
    await open(lit, slug, theme);
    await before?.(lit);
    await lit.evaluate(() => {
        for (const input of document.querySelectorAll('input')) input.toggleAttribute('checked', input.checked);
    });
    const html = await lit.content();
    await context.close();
    return html;
}

// With scripts off a choice control draws the state its native input holds (Media Queries
// Level 5, `scripting`), so a label click on a server-rendered page shows what was chosen.
test.describe('with scripts off', () => {
    test.use({ javaScriptEnabled: false });

    for (const theme of themes) {
        test(`a switch and a choice redraw on a label click ${theme}`, async ({ page, browser }, info) => {
            let on = '';
            let off = '';
            let chosen = '';
            let idle = '';
            const html = await markup(browser, info, 'form', theme, async (lit) => {
                const switches = lit.locator('[data-slot=switch]');
                const radios = lit.locator('[data-slot=radio-group-item]');
                [off, on, chosen, idle] = await Promise.all([
                    background(switches.nth(0)),
                    background(switches.nth(1)),
                    background(radios.nth(0)),
                    background(radios.nth(1)),
                ]);
            });
            expect(on).not.toBe(off);
            expect(chosen).not.toBe(idle);
            await still(page, info, html, `${theme}/form-noscript`, async () => {
                await page.locator('label', { hasText: /^Sensitive$/ }).click();
                await page.locator('label', { hasText: /^Match exactly$/ }).click();
                await page.locator('label', { hasText: 'National identifier' }).click();
                await expect(page.locator('input[name=sensitive]')).toBeChecked();
                await expect(page.locator('input[name=exact]')).not.toBeChecked();
                await expect(page.locator('input[name=kind][value=national]')).toBeChecked();
                const switches = page.locator('[data-slot=switch]');
                await expect(switches.nth(0)).toHaveCSS('background-color', on);
                await expect(switches.nth(1)).toHaveCSS('background-color', off);
                const radios = page.locator('[data-slot=radio-group-item]');
                await expect(radios.nth(0)).toHaveCSS('background-color', idle);
                await expect(radios.nth(1)).toHaveCSS('background-color', chosen);
                await expect(radios.nth(1).locator('[data-slot=radio-group-indicator]')).toBeVisible();
                await expect(radios.nth(0).locator('[data-slot=radio-group-indicator]')).toBeHidden();
            });
        });

        test(`a checkbox redraws on a label click ${theme}`, async ({ page, browser }, info) => {
            let ticked = '';
            let unticked = '';
            const html = await markup(browser, info, 'consent', theme, async (lit) => {
                const first = lit.locator('label[for^=consent-]').first();
                await first.click();
                const boxes = lit.locator('[data-slot=checkbox]');
                [unticked, ticked] = await Promise.all([background(boxes.nth(0)), background(boxes.nth(1))]);
                await first.click();
            });
            expect(ticked).not.toBe(unticked);
            await still(page, info, html, `${theme}/consent-noscript`, async () => {
                await page.locator('label[for^=consent-]').first().click();
                const box = page.locator('[data-slot=checkbox]').first();
                await expect(box).toHaveCSS('background-color', unticked);
                await expect(box.locator('[data-slot=checkbox-indicator]')).toBeHidden();
                await expect(page.locator('[data-slot=checkbox]').nth(1)).toHaveCSS('background-color', ticked);
            });
        });
    }
});

// A chart's periods sit beside its title on a desktop and under its description on a phone.
test("a chart's periods leave its title the width it needs", async ({ page }, info) => {
    await open(page, 'overview', 'light');
    const card = page.locator('[data-slot="card"]', { has: page.getByRole('heading', { name: 'Queue depth' }) });
    const [heading, description, periods] = await Promise.all([
        card.getByRole('heading', { name: 'Queue depth' }).boundingBox(),
        card.locator('[data-slot="card-description"]').boundingBox(),
        card.locator('[data-slot="chart-periods"]').boundingBox(),
    ]);
    expect(heading).not.toBeNull();
    expect(description).not.toBeNull();
    expect(periods).not.toBeNull();
    if (!heading || !description || !periods) return;
    if (info.project.name === 'phone') {
        expect(periods.y).toBeGreaterThanOrEqual(description.y + description.height);
        expect(periods.x).toBeCloseTo(heading.x, 0);
    } else {
        expect(periods.y).toBeLessThan(description.y + description.height);
        expect(periods.x).toBeGreaterThanOrEqual(description.x + description.width);
    }
});

// On a phone the primary action sits in a bar at the foot of the screen while the page scrolls,
// and after the last card when the page ends, so no content lies under it, a full-page capture too.
test('the phone action bar lies after the last card', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a desktop draws the primary action in the header');
    await open(page, 'list', 'light');
    const bar = page.locator('#main > [data-slot="page-actions"]');
    const last = page.locator('#main > :not([data-slot="page-actions"])').last();
    await expect(bar).toBeVisible();
    const screen = page.viewportSize();
    const pinned = await bar.boundingBox();
    expect(screen && pinned).toBeTruthy();
    if (!screen || !pinned) return;
    expect(Math.abs(pinned.y + pinned.height - screen.height)).toBeLessThanOrEqual(1);

    const end = async () => {
        const [card, foot] = await Promise.all([last.boundingBox(), bar.boundingBox()]);
        expect(card && foot).toBeTruthy();
        if (!card || !foot) return;
        expect(card.y + card.height).toBeLessThanOrEqual(foot.y);
    };
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await end();
    // A full-page capture draws the page in one screen as tall as the page.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: screen.width, height });
    await end();
});

// A title that is one long word, such as a canonical URL, wraps inside the screen on a phone.
test('a long word in the title wraps inside the screen', async ({ page }) => {
    await open(page, 'release', 'light');
    const heading = page.getByRole('heading', { level: 1 });
    const screen = page.viewportSize();
    const [box, wide] = await Promise.all([
        heading.boundingBox(),
        page.evaluate(() => document.documentElement.scrollWidth),
    ]);
    expect(screen && box).toBeTruthy();
    if (!screen || !box) return;
    expect(box.x + box.width).toBeLessThanOrEqual(screen.width);
    expect(wide).toBeLessThanOrEqual(screen.width);
});

// On a phone the line under a person's name shows a dot only between two values it shows, so a person
// with no source reads its state alone.
test('the line under the first cell opens and ends on a value', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a desktop shows each value in its column');
    await open(page, 'list', 'light');
    const lines = page.locator('[data-slot="table-under"]');
    await expect(lines.first()).toBeVisible();
    const shown = await lines.evaluateAll((all) =>
        all.map((line) =>
            [...line.querySelectorAll('[data-slot="table-under-entry"]')]
                .filter((entry) => getComputedStyle(entry).display !== 'none')
                .map((entry) => {
                    const dot = entry.querySelector('[data-slot="table-under-dot"]');
                    return dot !== null && getComputedStyle(dot).display !== 'none';
                }),
        ),
    );
    expect(shown.some((dots) => dots.length === 1)).toBe(true);
    for (const dots of shown) expect(dots).toEqual(dots.map((_, index) => index > 0));
});

// The phone's menu is a sheet with the product switcher in the corner of a sheet's close button, so it
// has none: nothing lies over the switcher, and the menu closes on Escape.
test('nothing lies over the product switcher in the menu of a phone', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a desktop shows the sidebar beside the page');
    await open(page, 'overview', 'light');
    await page.getByRole('button', { name: 'Open the menu' }).click();
    const menu = page.getByRole('dialog');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Close' })).toHaveCount(0);
    const covered = await menu.getByRole('button', { name: /FerroPIX/ }).evaluate((switcher) => {
        const { left, right, top, height } = switcher.getBoundingClientRect();
        return [0.05, 0.5, 0.95].filter((share) => {
            const hit = document.elementFromPoint(left + (right - left) * share, top + height / 2);
            return !switcher.contains(hit);
        });
    });
    expect(covered, 'the switcher can be tapped along its whole width').toEqual([]);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
});

// A page that scrolls a region of its own inside a sheet keeps the sheet as it is: the sheet does not
// scroll, pins nothing, and the first control has the focus. The hidden inputs of the radios and the
// switches in the region are placed against the sheet and lie far below it.
for (const theme of themes) {
    test(`a region that scrolls inside a sheet stays the one that scrolls ${theme}`, async ({ page }, info) => {
        if (info.project.name === 'desktop') await page.setViewportSize({ width: 1280, height: 600 });
        await page.goto(`/?page=detail&dialog=region&theme=${theme}`);
        const sheet = page.getByRole('dialog', { name: 'Credentials of laboratory-1' });
        await expect(sheet.getByRole('radio', { name: /OAuth 2\.0/ })).toBeFocused();
        const region = sheet.getByTestId('region');
        expect(
            await region.evaluate((one) => one.scrollHeight - one.clientHeight),
            'the region scrolls',
        ).toBeGreaterThan(50);
        const state = await sheet.evaluate((popup) => {
            popup.scrollTo(0, popup.scrollHeight);
            return { ...popup.dataset, scrolled: popup.scrollTop };
        });
        expect(state).not.toHaveProperty('long');
        expect(state.scrolled, 'the sheet does not scroll').toBe(0);
        const heading = sheet.getByRole('heading', { name: 'Credentials of laboratory-1' });
        const save = sheet.getByRole('button', { name: 'Save as revision' });
        await region.evaluate((one) => one.scrollTo(0, one.scrollHeight));
        await expect(sheet.getByText('Check the rotation')).toBeInViewport({ ratio: 1 });
        await expect(heading).toBeInViewport({ ratio: 1 });
        await expect(save).toBeInViewport({ ratio: 1 });
        await region.evaluate((one) => one.scrollTo(0, 0));
        await check(page, info, `${theme}/open-sheet-region`);
    });
}

// A content that exceeds the screen by less than the dialog's padding, which pinning the title and the
// buttons takes away, is long and stays so: nothing in the dialog moves.
for (const [name, role, title] of [
    ['erase', 'alertdialog', 'Erase this entry of the access log?'],
    ['save', 'dialog', 'Save this query'],
] as const) {
    test(`the ${name} dialog a little taller than the screen stands still`, async ({ page }, info) => {
        test.skip(info.project.name === 'phone', 'the sizes are set here, once');
        await page.setViewportSize({ width: 412, height: 1400 });
        await page.goto(`/?page=detail&dialog=${name}`);
        const dialog = page.getByRole(role, { name: title });
        await expect(dialog.getByLabel('Reference')).toBeVisible();
        await page.evaluate(async () => {
            await document.fonts.ready;
        });
        await expect(dialog).not.toHaveAttribute('data-long');
        const whole = await dialog.evaluate(async (popup) => {
            // The opening scales the dialog, which moves its parts.
            await Promise.all(popup.getAnimations().map((opening) => opening.finished));
            return popup.clientHeight;
        });
        // The dialog keeps 16 px free above and below it, so 24 px of its content have no room.
        await page.setViewportSize({ width: 412, height: whole + 32 - 24 });
        await expect(dialog).toHaveAttribute('data-long');
        const places = await dialog.evaluate(async (popup) => {
            const seen = new Set<string>();
            for (let frame = 0; frame < 30; frame += 1) {
                await new Promise(requestAnimationFrame);
                const parts = popup.querySelectorAll('[data-slot$="dialog-header"], [data-slot$="dialog-footer"]');
                const tops = [popup, ...parts].map((part) => part.getBoundingClientRect().top);
                seen.add([...tops, 'long' in popup.dataset].join(' '));
            }
            return [...seen];
        });
        expect(places, 'one place for each part in every frame').toHaveLength(1);
    });
}

// The close button stands 16 px from the corner, in a dialog that fits as in one that scrolls.
for (const height of [900, 320]) {
    test(`the close button stands in its corner at ${height} px`, async ({ page }, info) => {
        test.skip(info.project.name === 'phone', 'the sizes are set here, once');
        await page.setViewportSize({ width: 1280, height });
        await page.goto('/?page=detail&dialog=save');
        const dialog = page.getByRole('dialog', { name: 'Save this query' });
        const corner = async () => {
            const box = await placeOf(dialog);
            const close = await placeOf(dialog.getByRole('button', { name: 'Close' }));
            return [Math.round(close.y - box.y), Math.round(box.x + box.width - close.x - close.width)];
        };
        await expect.poll(corner).toEqual([16, 16]);
        await dialog.evaluate((popup) => popup.scrollTo(0, popup.scrollHeight));
        await expect.poll(corner).toEqual([16, 16]);
    });
}

// A dialog that is longer than the screen scrolls inside it, and by keyboard alone every field and
// button comes into view and lies under nothing (WCAG 2.2 SC 1.4.10 and 2.4.11): on a small phone,
// on its side, at 200% zoom of 1440 by 900 and at 400% zoom of 1280 by 1024.
for (const [size, width, height] of [
    ['small-phone', 320, 480],
    ['landscape', 667, 320],
    ['zoom-200', 720, 450],
    ['zoom-400', 320, 256],
] as const) {
    for (const [name, role, title, last] of [
        ['erase', 'alertdialog', 'Erase this entry of the access log?', 'Erase the entry'],
        ['save', 'dialog', 'Save this query', 'Save the query'],
    ] as const) {
        test(`the long ${name} dialog on ${size} can be read and reached`, async ({ page }, info) => {
            test.skip(info.project.name === 'phone', 'the sizes are set here, once');
            await page.setViewportSize({ width, height });
            await page.goto(`/?page=detail&dialog=${name}`);
            const dialog = page.getByRole(role, { name: title });
            await expect(dialog).toBeVisible();
            await expect(dialog.getByLabel('Reference')).toBeAttached();
            const box = await placeOf(dialog);
            expect(box.y, 'the top edge is on the screen').toBeGreaterThanOrEqual(0);
            expect(box.x, 'the left edge is on the screen').toBeGreaterThanOrEqual(0);
            expect(box.y + box.height, 'the bottom edge is on the screen').toBeLessThanOrEqual(height);
            expect(box.x + box.width, 'the right edge is on the screen').toBeLessThanOrEqual(width);
            const button = dialog.getByRole('button', { name: last });
            const heading = dialog.getByRole('heading', { name: title });
            if (height >= 450) {
                await expect(heading).toBeInViewport({ ratio: 1 });
                await expect(button).toBeInViewport({ ratio: 1 });
            }
            await photograph(page, info, `long-${name}-${size}`);
            // It opens at its start: the reader sees what is asked before the first field.
            expect(await dialog.evaluate((popup) => popup.scrollTop)).toBe(0);
            // Nothing shows past a pinned part: the corner points of the popup belong to it.
            const edges = await dialog.evaluate((popup) => {
                const { left, top, bottom, width: wide } = popup.getBoundingClientRect();
                const at = (y: number, slot: string) =>
                    document.elementFromPoint(left + wide / 2, y)?.closest(`[data-slot$="${slot}"]`) !== null;
                return {
                    header: !('pinHeader' in popup.dataset) || at(top + 4, 'dialog-header'),
                    footer: !('pinFooter' in popup.dataset) || at(bottom - 0.25, 'dialog-footer'),
                };
            });
            expect(edges).toEqual({ header: true, footer: true });
            const reached = new Set<string>();
            for (let step = 0; step < 8; step += 1) {
                await page.keyboard.press('Tab');
                const focus = await page.evaluate(() => {
                    const at = document.activeElement;
                    // Beside the popup stand the guards that keep the focus in it.
                    const popup = at?.closest('[role=dialog], [role=alertdialog]');
                    if (!at || !popup || at === popup) return null;
                    const { left, top, width: wide, height: tall } = at.getBoundingClientRect();
                    const seen = [0.1, 0.5, 0.9].map((share) =>
                        document.elementFromPoint(left + wide / 2, top + tall * share),
                    );
                    return {
                        name: at.id || (at.textContent ?? ''),
                        clear: seen.every((hit) => hit !== null && at.contains(hit)),
                    };
                });
                if (focus === null) continue;
                expect(focus.clear, `${focus.name} lies clear when it has the focus`).toBe(true);
                reached.add(focus.name);
            }
            for (const field of ['name', 'ground', 'reference']) expect([...reached]).toContain(`${name}-${field}`);
            expect([...reached]).toContain(last);
            await button.focus();
            await expect(button).toBeInViewport({ ratio: 1 });
            await dialog.evaluate((popup) => popup.scrollTo(0, 0));
            await expect(heading).toBeInViewport({ ratio: 1 });
        });
    }
}

// Six results of one day after three empty weeks: the distances are the time between them, a crowded
// mark names the ones it covers, and the period of seven days opens them up. A phone or a print reads
// the limits of the range without a pointer.
for (const theme of themes) {
    test(`results of one day open up ${theme}`, async ({ page }, info) => {
        const sizes = info.project.name === 'desktop' ? [{ width: 1280, height: 900 }] : [];
        await open(page, 'results', theme);
        for (const size of sizes) await page.setViewportSize(size);
        const card = page
            .locator('[data-slot="card"]')
            .filter({ has: page.getByRole('heading', { name: 'Six results in one day' }) });
        const marks = card.locator('.recharts-line-dot');
        const places = () => marks.evaluateAll((all) => all.map((mark) => Number(mark.getAttribute('cx'))));
        await expect(marks).toHaveCount(7);
        const [first = 0, second = 0, ...rest] = await places();
        const last = rest.at(-1) ?? 0;
        expect((second - first) / (last - first), '502 of the 518 hours').toBeCloseTo(502 / 518, 2);
        // The axis writes both limits of this range, so no second number stands beside the plot.
        await expect(card.locator('[data-slot="range-limit"]')).toHaveCount(0);
        await check(page, info, `${theme}/results-crowded-all`);
        await marks.nth(3).hover({ force: true });
        await expect(card.locator('[data-slot="chart-point"]').filter({ hasText: '129' })).toBeVisible();
        expect(await card.locator('[data-slot="chart-point"]').count()).toBeGreaterThan(1);
        // The legend stands under the tooltip, which takes no pointer of its own.
        const covered = await card.locator('.recharts-tooltip-wrapper').evaluate((tooltip) => {
            tooltip.style.pointerEvents = 'auto';
            const rows = [...tooltip.querySelectorAll('[data-slot="chart-point"]')];
            const hidden = rows.filter((row) => {
                const { left, right, bottom } = row.getBoundingClientRect();
                return [0.1, 0.5, 0.9].some((share) => {
                    const hit = document.elementFromPoint(left + (right - left) * share, bottom - 4);
                    return !tooltip.contains(hit);
                });
            });
            tooltip.style.pointerEvents = '';
            return hidden.map((row) => row.textContent);
        });
        expect(covered, 'nothing lies over a result of the tooltip').toEqual([]);
        // The pointer stands at a place of the screen, so the screen is what it shows.
        await check(page, info, `${theme}/results-crowded-pointed`, false);
        await card.getByRole('button', { name: '7 days' }).click();
        await expect(marks).toHaveCount(6);
        await expect(card).toContainText('1 older result is not shown.');
        const opened = await places();
        for (const [index, x] of opened.slice(1).entries()) {
            expect(x - (opened[index] ?? 0), 'two marks of 6 px stand apart').toBeGreaterThan(6);
        }
        await check(page, info, `${theme}/results-crowded-7-days`);
    });
}

// A number of the value axis with its first digit cut off is another number, and a mark at the edge
// of the plot is a result as any other.
test('every number and every mark of a line chart is drawn whole', async ({ page }) => {
    await open(page, 'results', 'light');
    const plots = page.locator('svg.recharts-surface', { has: page.locator('.recharts-line') });
    await expect(plots).toHaveCount(6);
    for (const plot of await plots.all()) {
        const frame = await placeOf(plot);
        const numbers = plot.locator('.recharts-yAxis-tick-labels text, [data-slot="range-limit"]');
        expect(await numbers.count()).toBeGreaterThan(1);
        for (const number of await numbers.all()) {
            const text = await placeOf(number);
            const name = await number.textContent();
            expect(text.x, `${name} starts inside the chart`).toBeGreaterThanOrEqual(frame.x);
            expect(text.x + text.width, `${name} ends inside the chart`).toBeLessThanOrEqual(frame.x + frame.width);
        }
        await expect(plot.locator('.recharts-line [clip-path], .recharts-line-dots[clip-path]')).toHaveCount(0);
    }
});

// "< 5.0" is no measured 5.0: its mark is open, with a stroke down, and the legend says what it means.
for (const theme of themes) {
    test(`a result with a bound has a mark of its own ${theme}`, async ({ page }, info) => {
        await open(page, 'results', theme);
        const card = (title: string) =>
            page.locator('[data-slot="card"]').filter({ has: page.getByRole('heading', { name: title }) });
        const stated = card('Results as the laboratory stated them');
        const bounds = stated.locator('.recharts-surface [data-slot="chart-bound"]');
        await expect(bounds).toHaveCount(3);
        await expect(bounds.first()).toHaveAttribute('data-bound', 'under');
        for (const meaning of ['At most', 'At least', 'About']) {
            await expect(stated).toContainText(`${meaning} the value shown`);
        }
        await expect(card('Results over time').locator('[data-slot="range-limit"]')).toHaveText(['5.1', '3.6']);
        await check(page, info, `${theme}/results-bounds`);
    });
}

// A value the chart is pointed at reads as it was stated, or with every digit it has.
for (const theme of themes) {
    test(`the values of a chart are written in full ${theme}`, async ({ page }, info) => {
        await open(page, 'results', theme);
        for (const [title, text, name] of [
            ['Results as the laboratory stated them', '< 5.0 mg/L', 'stated'],
            ['Very small results', '0.0004', 'small'],
        ] as const) {
            const card = page.locator('[data-slot="card"]').filter({ has: page.getByRole('heading', { name: title }) });
            await card.locator('.recharts-line-dot').first().hover();
            const tooltip = card.locator('.recharts-tooltip-wrapper');
            await expect(tooltip).toContainText(text);
            // Both in one frame, since the tooltip glides to the point.
            const gap = await tooltip.evaluate((shown) => {
                const label = shown.querySelector('span.text-muted-foreground');
                const value = shown.querySelector('span.font-mono');
                if (!label || !value) return Number.NaN;
                return value.getBoundingClientRect().left - label.getBoundingClientRect().right;
            });
            expect(gap, 'the label and its value stand apart').toBeGreaterThanOrEqual(8);
            await check(page, info, `${theme}/results-pointed-${name}`, false);
        }
    });
}

// An entry that does not fit starts a line of its own, and its dot is clipped away with it.
test('no line under the first cell opens or ends on a dot when it wraps', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a desktop shows each value in its column');
    await open(page, 'list', 'light');
    const lines = page.locator('[data-slot="table-under"]');
    await expect(lines.first()).toBeVisible();
    const entries = await lines.evaluateAll((all) =>
        all.flatMap((line) => {
            // The clip leaves 4 px around the line for a focus ring.
            const start = line.getBoundingClientRect().left - 4;
            const shown = [...line.querySelectorAll('[data-slot="table-under-entry"]')].filter(
                (entry) => entry.getBoundingClientRect().width > 0,
            );
            return shown.slice(1).map((entry, index) => {
                const before = shown[index]?.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(entry.querySelector('[data-slot="table-under-dot"]') ?? entry);
                const wraps = before !== undefined && entry.getBoundingClientRect().top >= before.bottom - 1;
                return { wraps, clipped: range.getBoundingClientRect().right <= start };
            });
        }),
    );
    expect(entries.some((entry) => entry.wraps)).toBe(true);
    expect(entries.some((entry) => !entry.wraps)).toBe(true);
    for (const entry of entries) expect(entry.clipped).toBe(entry.wraps);
});

// The buttons of the longest page header stand as one group: beside the title, or together under it.
for (const width of [1024, 1280, 1440, 1508]) {
    test(`the header's buttons stay together at ${width} px`, async ({ page, isMobile }, info) => {
        test.skip(isMobile, 'a phone has its own test');
        await page.setViewportSize({ width, height: 900 });
        await open(page, 'header', 'light');
        const header = page.locator('[data-slot="page-header"]');
        const title = await placeOf(header.getByRole('heading'));
        const buttons = await Promise.all((await header.getByRole('button').all()).map((button) => placeOf(button)));
        expect(buttons).toHaveLength(5);
        const beside = buttons.every((button) => button.x >= title.x + title.width);
        const under = buttons.every((button) => button.y >= title.y + title.height);
        expect(beside || under, 'one group, beside the title or under it').toBe(true);
        await photograph(page, info, `widths/header-${width}`);
    });
}

test('on a phone the header gives its line the width of the page', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the wide screens have their own test');
    await open(page, 'header', 'light');
    const header = page.locator('[data-slot="page-header"]');
    const whole = await placeOf(header);
    const line = await placeOf(header.locator('p'));
    expect(line.width).toBeGreaterThan(whole.width - 2);
    const more = await placeOf(header.getByRole('button', { name: 'More' }));
    const title = await placeOf(header.getByRole('heading'));
    expect(more.y).toBeLessThan(title.y + title.height);
});

// A reading with none before and none after it in its series is drawn as a mark, since an area needs two.
test('a reading that stands alone shows in a chart of two series', async ({ page }) => {
    await open(page, 'results', 'light');
    const heading = page.getByRole('heading', { name: 'Two series with readings apart' });
    const card = page.locator('[data-slot="card"]').filter({ has: heading });
    const marks = card.locator('circle.recharts-line-dot');
    // The heart rates of 8 and 12 December.
    await expect(marks).toHaveCount(2);
    const plot = await placeOf(card.locator('.recharts-surface').first());
    for (const mark of await marks.all()) {
        await mark.scrollIntoViewIfNeeded();
        const place = await placeOf(mark);
        expect(place.width).toBeGreaterThanOrEqual(6);
        expect(place.x + place.width).toBeLessThanOrEqual(plot.x + plot.width);
    }
});

test('the numbers of one axis and its limits have the same decimals', async ({ page }) => {
    await open(page, 'results', 'light');
    const heading = page.getByRole('heading', { name: 'Weight', exact: true });
    const card = page.locator('[data-slot="card"]').filter({ has: heading });
    const axis = card.locator('.recharts-yAxis-tick-labels text, [data-slot="range-limit"]');
    await expect(axis.first()).toBeVisible();
    const numbers = await axis.allTextContents();
    expect(numbers.length).toBeGreaterThan(3);
    expect(new Set(numbers.map((text) => text.split('.')[1]?.length))).toEqual(new Set([2]));
});

// A low screen, on which the last pages of the sidebar lie under the edge of the list.
test('the sidebar shows the item of the page in view, and moves neither page nor focus', async ({ page, isMobile }) => {
    await page.setViewportSize(isMobile ? { width: 390, height: 420 } : { width: 1280, height: 480 });
    await open(page, 'states', 'light');
    if (isMobile) await page.getByRole('button', { name: 'Open the menu' }).click();
    const list = page.locator('[data-slot="sidebar-content"]');
    const item = list.locator('[aria-current="page"]');
    await expect(item).toHaveText('Matching');
    await expect(item).toBeInViewport({ ratio: 1 });
    expect(await list.evaluate((one) => one.scrollTop), 'the list had to scroll').toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(item).not.toBeFocused();
    // It stays where the reader scrolls it.
    await list.evaluate((one) => one.scrollTo(0, 0));
    await expect(item).not.toBeInViewport({ ratio: 1 });
});

// With its entries out of sight, the list is one colour but for the shade that says it goes on.
test('the sidebar shades the edge past which it goes on, and none when all of it fits', async ({
    page,
    isMobile,
}, info) => {
    test.skip(isMobile, 'the same list, in the phone’s menu');
    const list = page.locator('[data-slot="sidebar-content"]');
    const edges = async () => {
        const place = await placeOf(list);
        const strip = (y: number) => page.screenshot({ clip: { x: place.x + 20, y, width: 160, height: 12 } });
        return [await strip(place.y), await strip(place.y + place.height - 12)] as const;
    };
    for (const scheme of ['light', 'dark'] as const) {
        await page.setViewportSize({ width: 1280, height: 480 });
        await open(page, 'states', scheme);
        await list.evaluate((one) => one.scrollTo(0, 0));
        await photograph(page, info, `sidebar-goes-on-${scheme}`, false, false);
        await list.evaluate((one) => {
            for (const entry of one.children) (entry as HTMLElement).style.visibility = 'hidden';
        });
        const [top, foot] = await edges();
        expect(foot.equals(top), 'a shade at the foot alone').toBe(false);
        await list.evaluate((one) => one.scrollTo(0, one.scrollHeight));
        const [above, below] = await edges();
        expect(below.equals(top), 'nothing follows').toBe(true);
        expect(above.equals(top), 'more lies above').toBe(false);
        await page.setViewportSize({ width: 1280, height: 2400 });
        const [first, last] = await edges();
        expect(first.equals(top) && last.equals(top), 'all of it fits').toBe(true);
    }
});

test('on a phone the figures of an overview stand in line at the right', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'a wide screen shows a card for each');
    await open(page, 'overview', 'light');
    const values = page.locator('#main dl').first().locator('dd');
    const ends = await values.evaluateAll((all) =>
        all.map((one) => {
            const text = document.createRange();
            text.selectNodeContents(one);
            return Math.round(text.getBoundingClientRect().right);
        }),
    );
    expect(ends.length).toBeGreaterThan(1);
    expect(new Set(ends).size, 'one right edge').toBe(1);
});

// A button that is an icon alone stands beside the title, with More after it.
test('on a phone an icon stands beside the title, and a word below the line', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the wide screens have their own test');
    const header = page.locator('[data-slot="page-header"]');
    for (const slug of ['operation', 'release']) {
        await open(page, slug, 'light');
        const title = await placeOf(header.getByRole('heading'));
        const icon = await placeOf(header.getByRole('button', { name: /^Copy/ }));
        expect(icon.y, slug).toBeLessThan(title.y + title.height);
        expect(icon.x, slug).toBeGreaterThanOrEqual(title.x + title.width);
        if (slug === 'operation') continue;
        const more = await placeOf(header.getByRole('button', { name: 'More' }));
        expect(more.x).toBeGreaterThanOrEqual(icon.x + icon.width);
        expect(more.y).toBeLessThan(title.y + title.height);
    }
    await open(page, 'header', 'light');
    const line = await placeOf(header.locator('p'));
    const word = await placeOf(header.getByRole('button', { name: 'Download OPT' }));
    expect(word.y).toBeGreaterThanOrEqual(line.y + line.height);
});

test('the title of a sheet wraps before the close button', async ({ page }) => {
    await open(page, 'detail', 'light');
    await page.getByRole('button', { name: 'Merge into…' }).click();
    const sheet = page.getByRole('dialog');
    await expect(sheet).toBeVisible();
    const close = await placeOf(sheet.getByRole('button', { name: 'Close' }));
    // The lines of the title's text, not its box, which may reach under the button with no text there.
    const rights = await sheet.getByRole('heading').evaluate((title) => {
        const range = document.createRange();
        range.selectNodeContents(title);
        return [...range.getClientRects()].map((line) => line.right);
    });
    expect(rights.length).toBeGreaterThan(1);
    for (const right of rights) expect(right).toBeLessThanOrEqual(close.x);
});

test('a badge that wraps keeps the size of its icon', async ({ page }) => {
    await open(page, 'header', 'light');
    const badge = page.locator('[data-slot="page-header"] [data-slot="badge"]').last();
    const usual = await placeOf(page.locator('[data-slot="page-header"] [data-slot="badge"]').first().locator('svg'));
    const wrapped = await placeOf(badge.locator('svg'));
    expect(wrapped.width).toBeCloseTo(usual.width, 0);
});

test('a long name in the outline of a flow wraps, and every word shows', async ({ page, isMobile }) => {
    await open(page, 'flow-columns', 'light');
    if (!isMobile) await page.getByRole('button', { name: 'List' }).click();
    const item = page.getByRole('treeitem').nth(1);
    const label = item.locator('span').last();
    const before = await placeOf(item);
    expect(before.height).toBeGreaterThanOrEqual(24);
    await label.evaluate((node) => {
        node.textContent = 'Caller: ' + 'A long name of the regional collaboration of invented hospitals '.repeat(5);
    });
    const after = await placeOf(item);
    expect(after.height).toBeGreaterThan(before.height);
    expect(await label.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    expect(await item.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
});
