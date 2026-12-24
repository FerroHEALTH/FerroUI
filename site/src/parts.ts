// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Brand } from './tokens.ts';

/** A link: its text and its address. */
export type Link = readonly [text: string, href: string];

const esc = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
export { esc as attribute };

export const link = ([text, href]: Link) => `<a href="${esc(href)}">${text}</a>`;
const id = (value?: string) => (value ? ` id="${value}"` : '');

// Words. Every text is HTML a page's author wrote; none of it comes from outside the repository.

export const text = (html: string) => `<p class="text">${html}</p>`;
export const say = (html: string) => `<p class="say">${html}</p>`;
export const note = (html: string) => `<p class="note">${html}</p>`;
export const heading = (html: string, anchor?: string) => `<h3${id(anchor)}>${html}</h3>`;

/** The deep band at the top of a page. The first of `actions` is the button. */
export function opening(o: { title: string; lead: string; actions?: Link[]; picture?: string }): string {
    const actions = o.actions?.length ? `\n<div class="actions">${o.actions.map(link).join('\n')}</div>` : '';
    const picture = o.picture ? `\n<div class="wrap picture">${o.picture}</div>` : '';
    return `<div class="deep"><div class="wrap opening">
<h1>${o.title}</h1>
<p class="lead">${o.lead}</p>${actions}
</div>${picture}</div>`;
}

/** A section with its heading beside its content, on the deep band when `deep` is set. */
export function section(o: { title: string; id?: string; deep?: boolean; body: string }): string {
    const inner = `<section${id(o.id)} class="wrap"><div class="section">
<h2>${o.title}</h2>
<div class="body">${o.body}</div>
</div></section>`;
    return o.deep ? `<div class="deep">${inner}</div>` : inner;
}

// Lists and tables.

/** A subject, what holds for it, and where it is documented. */
export type Row = readonly [subject: string, what: string, links?: readonly Link[]];

const rows = (kind: string, list: readonly Row[]) =>
    `<dl class="rows${kind}">${list
        .map(([subject, what, links = []]) => {
            const where = links.length ? ` ${links.map(link).join(' · ')}` : '';
            return `<div><dt>${subject}</dt><dd>${what}${where}</dd></div>`;
        })
        .join('\n')}</dl>`;

/** The few things a product does, in large type. */
export const does = (list: readonly Row[]) => rows('', list);
/** A compact table on white, which becomes a list on a phone. */
export const facts = (list: readonly Row[]) => rows(' sheet', list);
/** The same without the white, for beside a drawing. */
export const lines = (list: readonly Row[]) => rows(' lines', list);

/** What was measured, its result, and its record. */
export type Figure = readonly [label: string, value: string, record?: string];

export const figures = (list: readonly Figure[]) =>
    `<ul class="figures sheet">${list
        .map(([label, value, record]) => {
            const name = record ? link([label, record]) : label;
            return `<li><span>${name}</span><b>${value}</b></li>`;
        })
        .join('\n')}</ul>`;

/** A table that scrolls sideways where it does not fit. The first cell of a row is its heading. */
export function table(o: { label: string; head: string[]; rows: string[][]; wide?: boolean }): string {
    const head = o.head.map((cell) => (cell ? `<th scope="col">${cell}</th>` : '<td></td>')).join('');
    const body = o.rows.map(([first = '', ...rest]) => {
        const cells = rest.map((cell) => `<td>${cell}</td>`).join('');
        return `<tr><th scope="row">${first}</th>${cells}</tr>`;
    });
    return `<div class="scroll sheet" role="region" aria-label="${esc(o.label)}" tabindex="0">
<table${o.wide ? ' class="wide"' : ''}><thead><tr>${head}</tr></thead>
<tbody>${body.join('\n')}</tbody></table></div>`;
}

/** Two lists side by side, such as what is built and what is missing. */
export const pair = (lists: readonly { title: string; items: string[] }[]) =>
    `<div class="pair">${lists
        .map(
            (l) =>
                `<div class="sheet"><h3>${l.title}</h3><ul>${l.items.map((i) => `<li>${i}</li>`).join('')}</ul></div>`,
        )
        .join('\n')}</div>`;

/** Lines under a statement, a rule above each, such as what holds beside a release. */
export const stands = (items: readonly string[]) =>
    `<ul class="stands">${items.map((item) => `<li>${item}</li>`).join('\n')}</ul>`;

/** The ways into the documentation, a column each. */
export const doors = (columns: readonly { title: string; about?: string; links: Link[] }[]) =>
    `<div class="doors">${columns
        .map(
            (c) =>
                `<div><h3>${c.title}</h3>${c.about ? `<p>${c.about}</p>` : ''}<ul>${c.links
                    .map((l) => `<li>${link(l)}</li>`)
                    .join('')}</ul></div>`,
        )
        .join('\n')}</div>`;

/** A command to copy. Its text is escaped. */
export const code = (command: string) =>
    `<pre class="code sheet" role="region" aria-label="Command" tabindex="0">${esc(command)}</pre>`;

// Drawings. The figure is one image to a screen reader, so `says` tells all that it shows.

type Product = Exclude<Brand, 'ferrohealth'>;
/** How much of its row a part of a drawing takes, beside parts of 1. */
type Share = 1 | 2 | 3 | 4;
const share = (n: Share = 1) => (n === 1 ? '' : ` w${n}`);

export const label = (t: string) => `<p class="label">${t}</p>`;
export const main = (t: string, size: '' | 'small' | 'huge' = '') => `<p class="main${size && ` ${size}`}">${t}</p>`;
export const faint = (t: string) => `<p class="faint">${t}</p>`;
export const rule = '<hr>';
export const box = (inner: string, o: { own?: boolean; share?: Share } = {}) =>
    `<div class="box sheet${o.own ? ' own' : ''}${share(o.share)}">${inner}</div>`;
export const stack = (boxes: string[], o: { share?: Share } = {}) =>
    `<div class="stack${share(o.share)}">${boxes.join('\n')}</div>`;
/** A line with a value at its end. */
export const answer = (left: string, right: string) => `<div class="answer"><span>${left}</span>${right}</div>`;
/** Allowed or refused, said in a word beside its mark. */
export const verdict = (yes: boolean) =>
    `<span><svg class="tick${yes ? ' yes' : ''}" viewBox="0 0 20 20" aria-hidden="true"><path d="${
        yes ? 'M4 10.5 8.5 15 16 5.5' : 'M5.5 5.5l9 9m0-9-9 9'
    }"/></svg>${yes ? 'yes' : 'no'}</span>`;
export const arrow =
    '<svg class="to" width="40" height="18" viewBox="0 0 40 18" aria-hidden="true"><path d="M2 9h35M29 2l8 7-8 7"/></svg>';

/** A drawing in the colour of `product`: rows of boxes with arrows between them. */
export const drawing = (product: Product, says: string, ...lanes: string[][]) =>
    `<figure class="drawing is-${product}" role="img" aria-label="${esc(says)}">${lanes
        .map((lane) => `<div>${lane.join('\n')}</div>`)
        .join('\n')}</figure>`;
