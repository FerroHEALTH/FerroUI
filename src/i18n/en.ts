// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { grouped, plural } from './plural';

/** The English words of the package's own components: the reference catalog. */
export const en = {
    language: { name: 'English' },
    shell: {
        skip: 'Skip to content',
        toggleSidebar: 'Toggle sidebar',
        breadcrumb: 'Breadcrumb',
        search: 'Search',
        searchPlaceholder: 'Type to search',
        searchNothing: 'Nothing found',
    },
    userMenu: {
        open: 'Account menu',
        theme: 'Theme',
        system: 'System',
        light: 'Light',
        dark: 'Dark',
        preferences: 'Preferences',
        signOut: 'Sign out',
    },
    dataTable: {
        range: (from: number, to: number, total: number) =>
            `${grouped('en', from)} to ${grouped('en', to)} of ${grouped('en', total)}`,
        rowsPerPage: 'Rows per page',
        page: (page: number, pages: number) => `Page ${grouped('en', page)} of ${grouped('en', pages)}`,
        first: 'First page',
        previous: 'Previous page',
        next: 'Next page',
        last: 'Last page',
        sortBy: (column: string) => `Sort by ${column}`,
        rows: (n: number) => plural('en', n, { one: '1 row', other: `${grouped('en', n)} rows` }),
    },
    errorState: {
        status: (code: number) => `Error ${code}`,
        retry: 'Try again',
    },
    signIn: {
        title: 'Sign in',
        withProvider: (provider: string) => `Sign in with ${provider}`,
        or: 'or',
        username: 'Username',
        password: 'Password',
        submit: 'Sign in',
    },
    session: {
        ended: 'Your session has ended',
    },
};

/** The shape every catalog of the package has. */
export type Messages = typeof en;
