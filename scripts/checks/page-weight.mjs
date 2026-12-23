// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// Page weight: what the first visit to a console's sign-in page loads of the built package
// (#1064). It bundles a console in small, the shell in the entry and three pages beside it, from
// dist/ as package.json exports it, and refuses a sign-in page that loads a library only another
// page draws with, or more script than the budget. Run it after `npm run build`.
//
//   node scripts/checks/page-weight.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const root = join(import.meta.dirname, '..', '..');
const { exports } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

// The gzip bytes of script a first visit to the sign-in page may load, React included: the
// 203,768 measured for 0.34.12 and a little room.
const BUDGET = 208_000;

// The libraries that draw charts, calendars, tables and graphs.
const ELSEWHERE = [
    'recharts',
    'react-day-picker',
    '@tanstack/react-table',
    '@tanstack/table-core',
    'elkjs',
    '@xyflow/react',
];

const MODULES = {
    'console:entry': `
        import { createRoot } from 'react-dom/client';
        import { AppShell, CommandMenu, I18nProvider, ThemeProvider } from '@ferrohealth/ui';
        const pages = {
            signIn: () => import('console:sign-in'),
            overview: () => import('console:overview'),
            list: () => import('console:list'),
            graph: () => import('console:graph'),
        };
        window.start = async (name) => {
            createRoot(document.body).render([AppShell, CommandMenu, I18nProvider, ThemeProvider, await pages[name]()]);
        };`,
    'console:sign-in': `export { SignInPage as default } from '@ferrohealth/ui';`,
    'console:overview': `export { ChartCard as default } from '@ferrohealth/ui';`,
    'console:list': `export { DataTable, DataTableDateRange } from '@ferrohealth/ui';`,
    'console:graph': `export { FlowView as default } from '@ferrohealth/ui/flow';`,
};

const smallConsole = {
    name: 'console',
    enforce: 'pre',
    resolveId(id) {
        if (id in MODULES) return `\0${id}`;
        if (id === '@ferrohealth/ui') return join(root, exports['.'].import);
        if (id === '@ferrohealth/ui/flow') return join(root, exports['./flow'].import);
        return null;
    },
    load: (id) => MODULES[id.slice(1)] ?? null,
};

const { output } = await build({
    root,
    configFile: false,
    logLevel: 'error',
    plugins: [smallConsole],
    build: { write: false, rollupOptions: { input: 'console:entry' } },
});
const chunks = new Map(output.filter((part) => part.type === 'chunk').map((chunk) => [chunk.fileName, chunk]));

/** Every script the browser has once the page stands: the entry, the page and their imports. */
function visit(page) {
    const files = new Set();
    const add = (file) => {
        if (files.has(file) || !chunks.has(file)) return;
        files.add(file);
        chunks.get(file).imports.forEach(add);
    };
    for (const chunk of chunks.values()) {
        if (chunk.isEntry || chunk.moduleIds.includes(`\0console:${page}`)) add(chunk.fileName);
    }
    return [...files].map((file) => chunks.get(file));
}

function weigh(page) {
    const loaded = visit(page);
    const modules = loaded.flatMap((chunk) => chunk.moduleIds);
    return {
        files: loaded.length,
        bytes: loaded.reduce((sum, chunk) => sum + gzipSync(chunk.code).length, 0),
        libraries: ELSEWHERE.filter((name) => modules.some((id) => id.includes(`/node_modules/${name}/`))),
    };
}

const failures = [];
for (const page of ['sign-in', 'overview', 'list', 'graph']) {
    const { files, bytes, libraries } = weigh(page);
    const drawn = libraries.length ? `, with ${libraries.join(', ')}` : '';
    process.stdout.write(`${page}: ${bytes} bytes gzip in ${files} files${drawn}\n`);
    if (page !== 'sign-in' && libraries.length === 0)
        failures.push(`the ${page} page holds no library, so the check sees nothing`);
    if (page !== 'sign-in') continue;
    if (libraries.length) failures.push(`the sign-in page loads ${libraries.join(', ')}, which it does not draw with`);
    if (bytes > BUDGET) {
        failures.push(
            `the sign-in page loads ${bytes} bytes, more than its ${BUDGET}. Find what came in: a dependency's ` +
                'new version, or an import the shell or the sign-in page did not have. Move that import to the ' +
                'page that draws with it. Raise the budget only for something the sign-in page itself needs, ' +
                'and name it and its bytes in the pull request.',
        );
    }
}
for (const failure of failures) process.stderr.write(`page-weight: ${failure}\n`);
process.exit(failures.length ? 1 : 0);
