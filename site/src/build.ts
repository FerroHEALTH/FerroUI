// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { Figures, type FiguresFile } from './figures.ts';
import { document, menuCss, type Page, type Site } from './page.ts';
import { tokensCss } from './tokens.ts';

/** What a page module is given: the figures, and the repository's own records. */
export interface Context {
    site: Site;
    figures: Figures;
    /** A JSON file of the repository, by its path from the site's directory. */
    record: <T>(path: string) => Promise<T>;
}
export type PageModule = { default: (context: Context) => Page | Promise<Page>; address?: string };

const here = dirname(fileURLToPath(import.meta.url));
const assets = 'assets/site';

export const readSite = async (dir: string): Promise<Site> =>
    ((await import(pathToFileURL(resolve(dir, 'site.config.js')).href)) as { default: Site }).default;

/** `index` stands at `/`, `404` at `/404.html`, and any other page at `/<name>/` unless it names its address. */
const addressOf = (name: string) => (name === 'index' ? '/' : name === '404' ? '/404.html' : `/${name}/`);
/** The page modules under `dir`, each with the address it stands at. */
export async function readPages(dir: string): Promise<{ address: string; page: PageModule }[]> {
    const files = (await readdir(join(dir, 'pages'))).filter((file) => file.endsWith('.js')).toSorted();
    const modules = files.map(async (file) => {
        const page = (await import(pathToFileURL(resolve(dir, 'pages', file)).href)) as PageModule;
        return { address: page.address ?? addressOf(file.slice(0, -3)), page };
    });
    return Promise.all(modules);
}

const fileOf = (address: string) => (address.endsWith('/') ? `${address}index.html` : address);

/**
 * Builds the site under `dir` into `out`: `public/` as it is, one page for each `pages/*.js`, and
 * the style sheet with the typeface. Returns the number of pages.
 */
export async function build(dir: string, out: string): Promise<number> {
    const site = await readSite(dir);
    const json = async <T>(path: string) => JSON.parse(await readFile(resolve(dir, path), 'utf8')) as T;
    const figures = new Figures(
        existsSync(join(dir, 'figures.json')) ? await json<FiguresFile>('figures.json') : { badges: {}, releases: {} },
    );

    await mkdir(join(out, assets), { recursive: true });
    if (existsSync(join(dir, 'public'))) await cp(join(dir, 'public'), out, { recursive: true });
    const own = existsSync(join(dir, 'site.css')) ? await readFile(join(dir, 'site.css'), 'utf8') : '';
    const css = tokensCss(site.brand) + (await readFile(join(here, 'site.css'), 'utf8')) + menuCss(site) + own;
    await writeFile(join(out, assets, 'site.css'), css);
    for (const file of ['bricolage-grotesque.woff2', 'OFL.txt']) await cp(join(here, file), join(out, assets, file));
    // The query changes with the style sheet, so a visitor's browser never pairs an old one with a new page.
    const styles = `/${assets}/site.css?v=${createHash('sha256').update(css).digest('hex').slice(0, 12)}`;

    const pages = await readPages(dir);
    for (const { address, page } of pages) {
        const target = join(out, fileOf(address));
        if (existsSync(target)) throw new Error(`${address} would overwrite ${fileOf(address)}`);
        await mkdir(dirname(target), { recursive: true });
        const content = await page.default({ site, figures, record: json });
        await writeFile(target, document(site, content, address, styles));
    }
    return pages.length;
}
