// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { type Brand, type Theme, themes } from './tokens.ts';

const here = dirname(fileURLToPath(import.meta.url));

/** mdBook's own custom properties (its `variables.css`), in the colours of a site. */
const variables = (t: Theme) => `
  --bg: ${t.paper}; --fg: ${t.ink}; --sidebar-bg: ${t.ground}; --sidebar-fg: ${t.ink};
  --sidebar-non-existant: ${t.soft}; --sidebar-active: ${t.link}; --sidebar-spacer: ${t.line};
  --sidebar-header-border-color: ${t.link}; --scrollbar: ${t.soft}; --icons: ${t.soft}; --icons-hover: ${t.ink};
  --links: ${t.link}; --inline-code-color: ${t.ink}; --theme-popup-bg: ${t.paper}; --theme-popup-border: ${t.line};
  --theme-hover: ${t.rule}; --quote-bg: ${t.rule}; --quote-border: ${t.line}; --table-border-color: ${t.rule};
  --table-header-bg: ${t.rule}; --table-alternate-bg: ${t.paper}; --searchbar-border-color: ${t.line};
  --searchbar-bg: ${t.paper}; --searchbar-fg: ${t.ink}; --searchresults-header-fg: ${t.soft};
  --searchresults-li-bg: ${t.rule}; --search-mark-bg: ${t.quiet}; --footnote-highlight: ${t.link};
`;

/**
 * The theme of a site's mdBook, for its "light" and "navy", the two the book opens in; mdBook
 * switches by class. `mark` is the address of the site's mark from the style sheet.
 */
export function bookCss(brand: Brand, mark: string): string {
    const { light, dark } = themes(brand);
    return `/* Written by \`ferrohealth-site book\` (@ferrohealth/site). */
:root { --mono-font: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
html { font-family: "Bricolage Grotesque", system-ui, sans-serif; font-optical-sizing: auto; }
.light {${variables(light)}}
.navy {${variables(dark)}}
.menu-title { font-weight: 650; }
.menu-title::before {
  content: ""; display: inline-block; width: 1.5em; height: 1.5em; margin-right: 0.45em; vertical-align: -0.35em;
  background: url("${mark}") center / contain no-repeat;
}
.content h1, .content h2, .content h3 { font-weight: 650; line-height: 1.2; text-wrap: balance; }
.content h1, .content h2 { border-bottom: 1px solid var(--sidebar-spacer); padding-bottom: 0.2em; }
.content a, .content a:visited { color: var(--links); text-decoration: underline; text-underline-offset: 3px; }
.content a:hover { color: var(--fg); }
.content a.header { color: inherit; text-decoration: none; }
`;
}

// mdBook writes a checksum into each file's name and puts that name where `resource` asks for it.
const fontCss = `/* Written by \`ferrohealth-site book\`. It stands in for mdBook's bundled Open Sans. */
@font-face {
  font-family: "Bricolage Grotesque";
  src: url("{{ resource "fonts/bricolage-grotesque.woff2" }}") format("woff2");
  font-weight: 200 800;
  font-display: swap;
}
`;

/** Writes the theme into the book's staged `theme` directory: `site.css` and `fonts/`. */
export async function writeBookTheme(brand: Brand, mark: string, theme: string): Promise<void> {
    await mkdir(join(theme, 'fonts'), { recursive: true });
    await writeFile(join(theme, 'site.css'), bookCss(brand, mark));
    await writeFile(join(theme, 'fonts', 'fonts.css'), fontCss);
    await cp(join(here, 'bricolage-grotesque.woff2'), join(theme, 'fonts', 'bricolage-grotesque.woff2'));
    await cp(join(here, 'OFL.txt'), join(theme, 'fonts', 'OFL.txt'));
}
