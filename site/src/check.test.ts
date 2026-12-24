// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

import { check } from './check.ts';
import { document, type Site } from './page.ts';
import { code, figures, link, section } from './parts.ts';

const site: Site = {
    brand: 'ferroehr',
    name: 'FerroEHR',
    url: 'https://ferroehr.eu',
    mark: '/mark.svg',
    favicon: '/mark.svg',
    nav: [['Documentation', '/docs/']],
    footer: { links: [], small: '' },
};

/** A site of one page and one page of a book, whose first page holds `main`. */
function assembled(main: string, change = (html: string) => html): string {
    const out = mkdtempSync(join(tmpdir(), 'site-'));
    mkdirSync(join(out, 'docs'));
    mkdirSync(join(out, 'assets/site'), { recursive: true });
    for (const file of ['mark.svg', 'assets/site/site.css', 'assets/site/bricolage-grotesque.woff2'])
        writeFileSync(join(out, file), '');
    writeFileSync(join(out, 'docs/index.html'), '<h1 id="install">Install</h1>');
    const html = document(site, { title: 'One', description: 'One', main }, '/', '/assets/site/site.css?v=1');
    writeFileSync(join(out, 'index.html'), change(html));
    return out;
}
const wrong = (out: string, addresses = '') => check(site, out, ['/'], addresses);

it('a page of the parts holds', async () => {
    const body = figures([['Examples', '13 / 13', '/docs/#install']]) + code('a < b && c');
    const out = assembled(section({ title: 'Measured', id: 'measured', body }) + link(['Up', '#measured']));
    expect(await wrong(out, '/\n/docs/#install # the book\n/docs\n')).toEqual([]);
});

it('a link nothing answers is named, and an anchor that is gone', async () => {
    const out = assembled(link(['Gone', '/gone/']) + link(['Gone', 'https://ferroehr.eu/docs/#gone']));
    expect(await wrong(out)).toEqual(['/: nothing answers /gone/', '/: /docs/ has no #gone']);
});

it('an address of today that no longer answers is named', async () => {
    const out = assembled('');
    expect(await wrong(out, '# the old site\n/benchmarks.html\n/#status')).toEqual([
        'addresses.txt: nothing answers /benchmarks.html',
        'addresses.txt: / has no #status',
    ]);
});

it.each([
    ['a script', '<script src="/x.js"></script>', '/ has a script'],
    ['an event handler', '<a href="/" onclick="x()">x</a>', '/ has an event handler'],
    ['an inline style', '<p style="color:red">x</p>', '/ has an inline style'],
    ['an image of another host', '<img src="https://example.org/x.png" alt="">', '/ loads https://example.org/x.png'],
    ['one id twice', '<p id="a"></p><p id="a"></p>', '/ has #a twice'],
])('%s is refused', async (_, main, message) => {
    const found = await wrong(assembled(main));
    expect(found.some((line) => line.startsWith(message))).toBe(true);
});

it('a file a style sheet names has to be there', async () => {
    const out = assembled('');
    writeFileSync(join(out, 'docs/book.css'), '@font-face{src:url("font.woff2")}a{background:url(../mark.svg)}');
    expect(await wrong(out)).toEqual(['docs/book.css names font.woff2, which is not there']);
});

it('a page without the policy is refused', async () => {
    const out = assembled('', (html) => html.replace("script-src 'none'", "script-src 'self'"));
    expect(await wrong(out)).toEqual(['/ does not carry the content security policy']);
});
