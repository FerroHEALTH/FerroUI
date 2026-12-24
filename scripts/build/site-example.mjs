// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// Builds and checks the example site of the public sites' package in every brand's colours, into
// gallery/dist/site/<brand>/ or the directory the command names, where tests/e2e/site.spec.ts opens it.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import process from 'node:process';

import { brands } from '../../site/dist/tokens.js';

const out = process.argv[2] ?? 'gallery/dist/site';

for (const brand of brands) {
    const env = { ...process.env, FERRO_BRAND: brand, FERRO_BASE: `/site/${brand}/` };
    rmSync(`${out}/${brand}`, { recursive: true, force: true });
    for (const command of ['build', 'check'])
        execFileSync('node', ['site/dist/cli.js', command, 'site/example', `${out}/${brand}`], {
            env,
            stdio: 'inherit',
        });
}
