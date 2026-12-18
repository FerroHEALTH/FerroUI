// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/** The address of every gallery page, in alphabetical order, one per line; Playwright reads it too. */
export const slugs = ['app-shell', 'data-table', 'empty-state', 'error-state', 'sign-in', 'status-badge'] as const;

/** A gallery page's address. */
export type Slug = (typeof slugs)[number];
