// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { existsSync, statSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { policy, type Site } from './page.ts';

const find = (html: string, form: RegExp) => [...html.matchAll(form)].map((m) => m[1] ?? '');

/** The file under `out` that answers `address`, as GitHub Pages looks for it. */
function answers(out: string, address: string): string | undefined {
    const path = join(out, decodeURIComponent(address));
    if (address.endsWith('/')) return existsSync(join(path, 'index.html')) ? join(path, 'index.html') : undefined;
    if (existsSync(path)) return statSync(path).isDirectory() ? answers(out, `${address}/`) : path;
    return existsSync(`${path}.html`) ? `${path}.html` : undefined;
}

/**
 * What is wrong with an assembled site: a page of the package that runs a script, carries an inline
 * style or loads from another host; a link inside the site that nothing answers; a file a style sheet
 * names that is not there, the book's among them; and an address of
 * `addresses` (one to a line, `#` starts a comment, an anchor may follow) that is gone.
 */
export async function check(site: Site, out: string, pages: string[], addresses = ''): Promise<string[]> {
    const wrong: string[] = [];
    const base = site.base ?? '/';
    const inSite = (href: string) => {
        if (href.startsWith(`${site.url}/`)) return href.slice(site.url.length);
        return href.startsWith('/') && !href.startsWith('//') ? `/${href.slice(base.length)}` : undefined;
    };
    const holds = async (from: string, address: string) => {
        const [path = '', anchor] = address.split('#');
        const file = answers(out, path.split('?')[0] ?? '');
        if (!file) wrong.push(`${from}: nothing answers ${address}`);
        else if (anchor && !(await readFile(file, 'utf8')).includes(` id="${anchor}"`))
            wrong.push(`${from}: ${path} has no #${anchor}`);
    };
    for (const page of pages) {
        const file = answers(out, page);
        if (!file) {
            wrong.push(`${page} was not built`);
            continue;
        }
        const html = await readFile(file, 'utf8');
        if (!html.includes(`content="${policy}"`)) wrong.push(`${page} does not carry the content security policy`);
        if (/<script(?! type="application\/ld\+json">)/i.test(html)) wrong.push(`${page} has a script`);
        if (/\son[a-z]+\s*=\s*"/i.test(html)) wrong.push(`${page} has an event handler`);
        if (/<style|\sstyle\s*=/i.test(html)) wrong.push(`${page} has an inline style`);
        const loaded = [
            ...find(html, /\ssrc="([^"]*)"/g),
            ...find(html, /<link rel="(?:icon|preload|stylesheet)" href="([^"]*)"/g),
        ];
        for (const from of loaded) if (!inSite(from)) wrong.push(`${page} loads ${from} from another host`);
        const ids = find(html, /\sid="([^"]*)"/g);
        for (const id of new Set(ids.filter((x, at) => ids.indexOf(x) !== at))) wrong.push(`${page} has #${id} twice`);
        for (const href of new Set([...loaded, ...find(html, /\shref="([^"]*)"/g)])) {
            const address = href.startsWith('#') ? `${page}${href}` : inSite(href);
            if (address) await holds(page, address);
        }
    }
    for (const sheet of (await readdir(out, { recursive: true })).filter((file) => file.endsWith('.css'))) {
        const css = await readFile(join(out, sheet), 'utf8');
        for (const file of new Set(find(css, /url\(\s*["']?([^"')]+)["']?\s*\)/g))) {
            if (/^(?:data:|#)/.test(file)) continue;
            if (/^(?:https?:)?\/\//.test(file)) wrong.push(`${sheet} loads ${file} from another host`);
            else if (
                !existsSync(join(file.startsWith('/') ? out : join(out, dirname(sheet)), file.replace(/[?#].*$/, '')))
            )
                wrong.push(`${sheet} names ${file}, which is not there`);
        }
    }
    for (const line of addresses.split('\n').map((l) => l.replace(/\s*(?:^|\s)#\s.*$/, '').trim()))
        if (line) await holds('addresses.txt', line);
    return wrong;
}
