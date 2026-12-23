// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** The address of every gallery page, in alphabetical order, one per line; Playwright reads it too. */
export const slugs = [
    'audit-trail',
    'connected-apps',
    'consent',
    'credentials',
    'detail',
    'empty',
    'executions',
    'failures',
    'flow-columns',
    'flow-execution',
    'flow-hub',
    'flow-mapping',
    'flow-pipeline',
    'flow-plan',
    'forbidden',
    'forbidden-facts',
    'form',
    'header',
    'help',
    'import',
    'json',
    'list',
    'loading',
    'node',
    'not-found',
    'operation',
    'overview',
    'patients',
    'preferences',
    'record',
    'release',
    'results',
    'revisions',
    'run',
    'session-expired',
    'settings',
    'sign-in',
    'sign-in-basic',
    'sign-in-demo',
    'sign-in-stopped',
    'signed-out',
    'states',
    'tree',
    'unavailable',
] as const;

/** A gallery page's address. */
export type Slug = (typeof slugs)[number];

/** The pages drawn without a signed-in user, outside the console frame. */
export const authSlugs: readonly Slug[] = [
    'consent',
    'session-expired',
    'sign-in',
    'sign-in-basic',
    'sign-in-demo',
    'sign-in-stopped',
    'signed-out',
];
