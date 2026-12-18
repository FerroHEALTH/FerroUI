// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { grouped, plural } from './plural';

/** The English words of the package's own components: the reference catalog. */
export const en = {
    language: { name: 'English' },
    common: {
        cancel: 'Cancel',
        close: 'Close',
        copy: 'Copy',
        copied: 'Copied',
        save: 'Save',
        more: 'More actions',
        rowActions: 'Row actions',
        loading: 'Loading',
        logged: 'This view is logged in the audit trail.',
        refusalLogged: 'This refusal is recorded in the audit trail.',
        read: 'Read',
        selected: ', selected',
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
        view: 'View',
        columns: 'Columns',
    },
    errorState: {
        status: (code: number) => `Error ${code}`,
        retry: 'Try again',
    },
    statusPage: {
        line: (code: number, requestId?: string, at?: string) =>
            [`Error ${code}`, requestId ? `request ${requestId}` : '', at ?? ''].filter(Boolean).join(' · '),
        forbidden: (needed: string, held?: string) =>
            held
                ? `This needs the ${needed} role. Your account has the ${held} role.`
                : `This needs the ${needed} role.`,
        retry: 'Try again',
        serviceStatus: 'Service status',
    },
    session: {
        ended: 'Your session has ended',
    },
    auth: {
        signInTitle: 'Sign in',
        accountLine: (organisation: string) => `Use your ${organisation} account.`,
        continueWith: (provider: string) => `Continue with ${provider}`,
        or: 'or',
        username: 'Username',
        secret: 'Password',
        submit: 'Sign in',
        signedOutTitle: 'You are signed out',
        sessionExpiredTitle: 'Your session expired',
        signInAgain: 'Sign in again',
        language: 'Language',
    },
    shell: {
        skip: 'Skip to content',
        toggleSidebar: 'Toggle sidebar',
        openMenu: 'Open the menu',
        breadcrumb: 'Breadcrumb',
        search: 'Search…',
        searchLabel: 'Search',
        settings: 'Settings',
        help: 'Help',
        products: 'Products',
        switchProduct: 'Switch product',
    },
    command: {
        title: 'Command menu',
        placeholder: 'Type a command or search',
        nothing: 'Nothing found',
    },
    userMenu: {
        open: 'Account menu',
        profile: 'Profile',
        preferences: 'Preferences',
        language: 'Language',
        theme: 'Theme',
        system: 'System',
        light: 'Light',
        dark: 'Dark',
        shortcuts: 'Keyboard shortcuts',
        signOut: 'Log out',
    },
    shortcuts: {
        title: 'Keyboard shortcuts',
        on: 'Single-key shortcuts are on. Turn them off in Preferences.',
        off: 'Single-key shortcuts are off. Turn them on in Preferences.',
        all: 'All keyboard shortcuts',
    },
    preferences: {
        title: 'Preferences',
        description: 'Saved to your account, so they follow you to every browser.',
        appearance: 'Appearance',
        density: 'Density',
        comfortable: 'Comfortable',
        comfortableHint: 'More space around every row.',
        compact: 'Compact',
        compactHint: 'More rows on the screen.',
        languageAndRegion: 'Language and region',
        dateFormat: 'Date format',
        timeZone: 'Time zone',
        keyboard: 'Keyboard',
        singleKey: 'Single-key shortcuts',
        singleKeyHint: 'Turn off if a screen reader needs these keys.',
    },
    help: {
        title: 'Help',
        description: 'Guides, shortcuts, release notes and the facts support asks for.',
        searchDocs: 'Search the documentation',
        gettingStarted: 'Getting started',
        documentation: 'Documentation and guides',
        whatsNew: (version: string) => `What's new in ${version}`,
        allNotes: 'All release notes',
        report: 'Report a problem',
        reportLine:
            'Copy the diagnostic and paste it into your ticket. It holds the version, the time and your last request ids, never patient data.',
        copyDiagnostic: 'Copy diagnostic',
        openTicket: 'Open a support ticket',
        about: 'About',
        aboutLine: 'What this server is and what it answers.',
        copyAbout: 'Copy for a support ticket',
        dependencies: 'Dependencies',
    },
    settings: {
        file: 'From file',
        fileHint: 'Set in the configuration file',
        environment: 'From environment',
        environmentHint: 'Set by an environment variable',
        default: 'Default',
        defaultHint: 'Nothing set it',
        live: 'Live',
        liveHint: 'Measured now',
    },
    identifier: {
        reveal: 'Reveal',
        hide: 'Hide',
        hidesIn: (seconds: number) => `hides in ${seconds} s`,
        revealLabel: (label: string) => `Reveal ${label}`,
        hideLabel: (label: string) => `Hide ${label}`,
    },
    confirm: {
        typeToConfirm: (expected: string) => `Type ${expected} to confirm`,
    },
    audit: {
        caption: 'Audit trail',
        at: 'Time',
        actor: 'Actor',
        action: 'Action',
        subject: 'Subject',
        reason: 'Reason',
        request: 'Request',
    },
    attention: {
        title: 'Needs attention',
        viewAll: 'View all',
    },
};

/** The shape every catalog of the package has. */
export type Messages = typeof en;
