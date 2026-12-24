// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// Builds the package of the public sites into site/dist: the compiled modules, the style sheet,
// and the typeface with its licence from the pinned @fontsource-variable/bricolage-grotesque.
import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, rmSync } from 'node:fs';

const font = 'node_modules/@fontsource-variable/bricolage-grotesque';

rmSync('site/dist', { recursive: true, force: true });
execFileSync('node', ['node_modules/typescript/bin/tsc', '-p', 'site/tsconfig.json'], { stdio: 'inherit' });
chmodSync('site/dist/cli.js', 0o755);
cpSync('site/src/site.css', 'site/dist/site.css');
cpSync(`${font}/files/bricolage-grotesque-latin-opsz-normal.woff2`, 'site/dist/bricolage-grotesque.woff2');
cpSync(`${font}/LICENSE`, 'site/dist/OFL.txt');
cpSync('LICENSE', 'site/LICENSE');
