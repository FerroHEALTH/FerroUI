// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { attribute, link, type Link } from './parts.ts';
import { bringsGround, type Brand } from './tokens.ts';

/** What a repository says of its site in `site.config.js`. */
export interface Site {
    brand: Brand;
    /** The name as it is written, such as FerroEHR. */
    name: string;
    /** The site's own address, with no slash at its end. */
    url: string;
    /** The mark in the bar: an image the site serves. */
    mark: string;
    favicon: string;
    nav: Link[];
    /** The maker's links in the footer, and the small print under them. */
    footer: { links: Link[]; small: string };
    /** The image a shared link shows. */
    card?: string;
    /** Where the site stands on its host. */
    base?: string;
}

/** What a page module returns. */
export interface Page {
    title: string;
    description: string;
    main: string;
    /** Data for search engines (<https://schema.org>). */
    data?: unknown;
    /** A page that is not to be found, such as the 404. */
    hidden?: boolean;
}

/** The maker, whose name and postal address Regulation (EU) 2024/2847 Art 13(16) asks for. */
const maker = 'Cadasto B.V., Comeniusstraat 2d, 1817 MS Alkmaar, the Netherlands';

// NOTE: Content Security Policy Level 3 §3.3: a meta element cannot carry frame-ancestors, and GitHub Pages sets no
// header. Nothing on a page runs, and nothing comes from another host.
export const policy =
    "default-src 'none'; script-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; " +
    "object-src 'none'; base-uri 'none'; form-action 'none'";

/**
 * The width in rem the bar needs on one line, from its own words: under it the links go behind the
 * button. The factors are the mean widths of the typeface at the bar's two sizes, rounded up;
 * tests/e2e/site.spec.ts measures the bar at every width.
 */
export function barWidth(site: Pick<Site, 'name' | 'nav'>): number {
    const links = site.nav.reduce((width, [text]) => width + text.length * 9.1, (site.nav.length - 1) * 26);
    return Math.ceil((40 + 60 + site.name.length * 15.5 + 32 + links) / 16);
}

/**
 * The menu of a narrow bar: a popover, which Escape and a tap outside close without a script. Its
 * backdrop leaves the bar clear, where the button shows a cross while the menu is open.
 */
export const menuCss = (site: Pick<Site, 'name' | 'nav'>) => `@media (max-width:${barWidth(site)}rem){
.menu{display:inline-flex}
.nav{position:absolute;inset:80px 0 auto;flex-direction:column;gap:0;padding:4px 20px 22px;background:var(--block);color:#fff;box-shadow:0 18px 40px rgb(0 0 0/.35)}
.nav a{min-height:52px;border-top:1px solid var(--deep-line);font-size:19px}
.nav:not(:popover-open){display:none}
.nav::backdrop{inset:80px 0 0;background:rgb(0 0 0/.45)}
}
`;

function bar(site: Site, address: string): string {
    const items = site.nav.map(([text, href]) => {
        const here = href === address ? ' aria-current="page"' : '';
        return `<a href="${attribute(href)}"${here}>${text}</a>`;
    });
    return `<header class="deep"><div class="wrap bar">
<a class="name" href="/" aria-label="${site.name}, home"><img src="${site.mark}" alt="" width="38" height="38"${bringsGround(site.brand) ? '' : ' class="on-white"'}><span>Ferro<i>${site.name.slice(5)}</i></span></a>
<button type="button" class="menu" popovertarget="menu" aria-label="Menu"><svg width="26" height="20" viewBox="0 0 26 20" aria-hidden="true"><path class="lines" d="M2 2h22M2 10h22M2 18h22"/><path class="cross" d="M4 1l18 18M22 1 4 19"/></svg></button>
<nav id="menu" class="nav" popover aria-label="Main">${items.join('\n')}</nav>
</div></header>`;
}

/** The whole document of one page. */
export function document(site: Site, page: Page, address: string, styles: string): string {
    const card = site.card
        ? `\n<meta property="og:image" content="${site.url}${site.card}">\n<meta name="twitter:card" content="summary_large_image">`
        : '';
    const found = page.hidden
        ? '<meta name="robots" content="noindex">'
        : `<link rel="canonical" href="${site.url}${address}">
<meta property="og:type" content="website">
<meta property="og:url" content="${site.url}${address}">
<meta property="og:title" content="${attribute(page.title)}">
<meta property="og:description" content="${attribute(page.description)}">${card}`;
    const data = page.data
        ? `\n<script type="application/ld+json">${JSON.stringify(page.data).replaceAll('<', String.raw`\u003c`)}</script>`
        : '';
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${attribute(page.title)}</title>
<meta name="description" content="${attribute(page.description)}">
${found}
<link rel="icon" href="${site.favicon}">
<link rel="preload" href="/assets/site/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${styles}">${data}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${bar(site, address)}
<main id="main">
${page.main}
</main>
<footer class="deep"><div class="wrap foot">
<div><span>${maker}</span>${site.footer.links.map(link).join('\n')}</div>
<p>${site.footer.small}</p>
</div></footer>
</body>
</html>
`;
    const base = site.base ?? '/';
    return base === '/' ? html : html.replaceAll(/( (?:href|src)=")\/(?!\/)/g, `$1${base}`);
}
