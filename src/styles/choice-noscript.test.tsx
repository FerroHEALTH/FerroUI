// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

import { ChoiceField, SwitchField } from '../components/form-fields';
import { Checkbox } from '../components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';

const require = createRequire(import.meta.url);
const scriptingNone = '@media (scripting: none)';

type Rule = { selector: string; declarations: string };

// Splits a run of CSS into its top-level blocks, each a prelude and the text between its braces.
function blocks(css: string): { prelude: string; body: string }[] {
    const found: { prelude: string; body: string }[] = [];
    let depth = 0;
    let start = 0;
    let open = 0;
    for (let i = 0; i < css.length; i++) {
        if (css[i] === '{') {
            if (depth === 0) open = i;
            depth++;
        } else if (css[i] === '}') {
            depth--;
            if (depth === 0) {
                found.push({ prelude: css.slice(start, open).trim(), body: css.slice(open + 1, i) });
                start = i + 1;
            }
        } else if (css[i] === ';' && depth === 0) {
            start = i + 1;
        }
    }
    return found;
}

// The style rules of a run of CSS, each with whether it sits under `@media (scripting: none)`.
function rules(css: string, noscript = false): (Rule & { noscript: boolean })[] {
    return blocks(css).flatMap(({ prelude, body }) => {
        if (!prelude.startsWith('@')) return [{ selector: prelude, declarations: body, noscript }];
        if (prelude.startsWith('@property') || prelude.startsWith('@keyframes')) return [];
        return rules(body, noscript || prelude === scriptingNone);
    });
}

// Builds what a console's Tailwind builds from this package's stylesheet, for the classes in `html`.
async function stylesheet(html: string): Promise<string> {
    const compiler = await compile('@import "tailwindcss";\n@import "./ferrohealth.css";', {
        base: __dirname,
        loadStylesheet: async (id, base) => {
            const path = id.startsWith('.')
                ? resolve(base, id)
                : require.resolve(id === 'tailwindcss' ? 'tailwindcss/index.css' : id);
            return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
        },
    });
    const classes = [...html.matchAll(/class="([^"]*)"/g)].flatMap((match) => (match[1] ?? '').split(/\s+/));
    return compiler.build(classes);
}

// Puts the server's markup in the document with no script attached, as a browser with scripts
// off holds it, and returns what draws an element under `@media (scripting: none)`.
async function serve(element: ReactElement) {
    const html = renderToString(element);
    const noscript = rules(await stylesheet(html)).filter((rule) => rule.noscript);
    document.body.innerHTML = html;
    return {
        drawn: (target: Element) =>
            noscript
                .filter((rule) => target.matches(rule.selector))
                .map((rule) => rule.declarations)
                .join(';'),
        one: (selector: string) => {
            const found = document.querySelector(selector);
            if (found === null) throw new Error(`no ${selector}`);
            return found;
        },
        label: (text: string) => {
            const found = [...document.querySelectorAll('label')].find((label) => label.textContent?.includes(text));
            if (found === undefined) throw new Error(`no label ${text}`);
            return found as HTMLLabelElement;
        },
    };
}

const filled = /background-color: var\(--primary\)/;
const empty = /background-color: transparent/;

describe('a choice control with scripts off draws the state of its native input', () => {
    it('fills a checkbox and shows its check once its label ticks it', async () => {
        const page = await serve(
            <form>
                <Checkbox id="share" name="share" />
                <label htmlFor="share">Share the summary</label>
            </form>,
        );
        const box = page.one('[data-slot=checkbox]');
        const check = page.one('[data-slot=checkbox-indicator]');
        expect(page.drawn(box)).not.toMatch(filled);
        page.label('Share the summary').click();
        expect(page.one('input#share')).toBeChecked();
        expect(page.drawn(box)).toMatch(filled);
        expect(page.drawn(check)).toMatch(/display: grid/);
    });

    it('empties a ticked checkbox and hides its check once its label unticks it', async () => {
        const page = await serve(
            <form>
                <Checkbox id="share" name="share" defaultChecked />
                <label htmlFor="share">Share the summary</label>
            </form>,
        );
        page.label('Share the summary').click();
        expect(page.one('input#share')).not.toBeChecked();
        expect(page.drawn(page.one('[data-slot=checkbox]'))).toMatch(empty);
        expect(page.drawn(page.one('[data-slot=checkbox-indicator]'))).toMatch(/display: none/);
    });

    it('reads the native input past the hidden input that posts an unchecked value', async () => {
        const page = await serve(
            <form>
                <Checkbox id="share" name="share" uncheckedValue="no" />
                <label htmlFor="share">Share the summary</label>
            </form>,
        );
        expect(page.one('[data-slot=checkbox] + input[type=hidden] + input#share')).not.toBeNull();
        page.label('Share the summary').click();
        expect(page.drawn(page.one('[data-slot=checkbox]'))).toMatch(filled);
    });

    it('fills a switch and slides its thumb once its label turns it on', async () => {
        const page = await serve(
            <SwitchField label="Sensitive" name="sensitive" checked={false} onChange={() => undefined} />,
        );
        page.label('Sensitive').click();
        expect(page.one('input[name=sensitive]')).toBeChecked();
        expect(page.drawn(page.one('[data-slot=switch]'))).toMatch(filled);
        expect(page.drawn(page.one('[data-slot=switch-thumb]'))).toMatch(/--tw-translate-x: calc\(100% - 2px\)/);
    });

    it('empties a switch and slides its thumb back once its label turns it off', async () => {
        const page = await serve(<SwitchField label="Sensitive" name="sensitive" checked onChange={() => undefined} />);
        page.label('Sensitive').click();
        expect(page.one('input[name=sensitive]')).not.toBeChecked();
        expect(page.drawn(page.one('[data-slot=switch]'))).toMatch(/background-color: var\(--input\)/);
        expect(page.drawn(page.one('[data-slot=switch-thumb]'))).toMatch(/--tw-translate-x: 0px/);
    });

    it('moves the dot of a radio group to the item its label chooses', async () => {
        const page = await serve(
            <RadioGroup name="kind" defaultValue="local">
                <RadioGroupItem id="local" value="local" />
                <label htmlFor="local">Local</label>
                <RadioGroupItem id="national" value="national" />
                <label htmlFor="national">National</label>
            </RadioGroup>,
        );
        page.label('National').click();
        const [local, national] = [...document.querySelectorAll('[data-slot=radio-group-item]')];
        if (local === undefined || national === undefined) throw new Error('two radios');
        expect(page.drawn(national)).toMatch(filled);
        expect(page.drawn(local)).toMatch(empty);
        const dot = national.querySelector('[data-slot=radio-group-indicator]');
        if (dot === null) throw new Error('the dot stays in the markup');
        expect(page.drawn(dot)).toMatch(/display: flex/);
    });

    it('marks the card of the choice a ChoiceField label picks', async () => {
        const page = await serve(
            <ChoiceField
                legend="Kind"
                name="kind"
                value="local"
                onChange={() => undefined}
                choices={[
                    { value: 'local', title: 'Local record number' },
                    { value: 'national', title: 'National identifier' },
                ]}
            />,
        );
        page.label('National identifier').click();
        expect(page.one('input[value=national]')).toBeChecked();
        expect(page.drawn(page.label('National identifier'))).toMatch(/background-color: .*--primary/);
        expect(page.drawn(page.label('Local record number'))).toMatch(empty);
    });
});

describe('a choice control with scripts on', () => {
    it('keeps every rule that reads the native input under @media (scripting: none)', async () => {
        const html = renderToString(
            <form>
                <Checkbox id="share" name="share" />
                <SwitchField label="Sensitive" name="sensitive" checked onChange={() => undefined} />
            </form>,
        );
        const reading = rules(await stylesheet(html)).filter((rule) => rule.selector.includes('noscript\\:'));
        expect(reading.length).toBeGreaterThan(0);
        expect(reading.filter((rule) => !rule.noscript)).toEqual([]);
    });

    it('hides the check of an unchecked checkbox it keeps in the markup', () => {
        const { container } = render(<Checkbox aria-label="Share the summary" />);
        const check = container.querySelector('[data-slot=checkbox-indicator]');
        expect(check).toHaveAttribute('data-unchecked');
        expect(check).toHaveClass('data-unchecked:hidden');
    });
});
