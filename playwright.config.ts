// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { defineConfig, devices } from '@playwright/test';

// The gallery's browser checks. They run in CI only (the `gallery` job of ci.yml), over the
// gallery `npm run gallery:build` built, served by `vite preview`.
export default defineConfig({
    testDir: 'tests/e2e',
    forbidOnly: true,
    retries: 0,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: 'http://127.0.0.1:4173',
        trace: 'retain-on-failure',
        reducedMotion: 'reduce',
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
        { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    ],
    webServer: {
        command: 'npx --no-install vite preview --config gallery/vite.config.ts',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: false,
    },
});
