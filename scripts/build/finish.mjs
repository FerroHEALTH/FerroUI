// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// Completes `npm run build` after Vite and tsc: copies the stylesheets into dist/styles and
// rewrites the `@/` alias in the declaration files to relative paths, which a console resolves.
import { cpSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(new URL(import.meta.url).pathname), '..', '..');
const types = join(root, 'dist', 'types');

cpSync(join(root, 'src', 'styles'), join(root, 'dist', 'styles'), {
    recursive: true,
    filter: (path) => !path.endsWith('.test.ts'),
});

function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return walk(path);
        return path.endsWith('.d.ts') ? [path] : [];
    });
}

// A path relative to the declaration file, with the leading `./` a module specifier needs.
function specifier(path) {
    return path.startsWith('.') ? path : `./${path}`;
}

for (const file of walk(types)) {
    const text = readFileSync(file, 'utf8');
    const rewritten = text.replace(/(['"])@\/([^'"]+)\1/g, (_, quote, target) => {
        const path = relative(dirname(file), join(types, target));
        return quote + specifier(path) + quote;
    });
    if (rewritten !== text) writeFileSync(file, rewritten);
}
