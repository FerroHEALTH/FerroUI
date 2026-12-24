// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import packageJson from './package.json' with { type: 'json' };

// The package's own dependencies stay imports, so a console holds one copy of each.
const external = [...Object.keys(packageJson.dependencies), ...Object.keys(packageJson.peerDependencies)];

export default defineConfig({
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    build: {
        lib: { entry: ['src/index.ts', 'src/flow/index.ts'], formats: ['es'] },
        sourcemap: true,
        rollupOptions: {
            external: (id) => external.some((name) => id === name || id.startsWith(`${name}/`)),
            // One file per source module, so a console's bundler gives a page only what it imports.
            output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
        },
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}', 'gallery/**/*.test.{ts,tsx}', 'site/src/**/*.test.ts'],
        setupFiles: ['src/test-setup.ts'],
    },
});
