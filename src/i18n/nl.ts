// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { Messages } from './en';
import { grouped, plural } from './plural';

/** The Dutch words of the package's own components. */
export const nl: Messages = {
    dataTable: {
        range: (from, to, total) => `${grouped('nl', from)} tot ${grouped('nl', to)} van ${grouped('nl', total)}`,
        rowsPerPage: 'Rijen per pagina',
        page: (page, pages) => `Pagina ${grouped('nl', page)} van ${grouped('nl', pages)}`,
        first: 'Eerste pagina',
        previous: 'Vorige pagina',
        next: 'Volgende pagina',
        last: 'Laatste pagina',
        sortBy: (column) => `Sorteren op ${column}`,
        rows: (n) => plural('nl', n, { one: '1 rij', other: `${grouped('nl', n)} rijen` }),
    },
    errorState: {
        status: (code) => `Fout ${code}`,
        retry: 'Opnieuw proberen',
    },
    language: { name: 'Nederlands' },
    session: {
        ended: 'Je sessie is afgelopen',
    },
    shell: {
        skip: 'Naar de inhoud',
        toggleSidebar: 'Zijbalk tonen of verbergen',
        breadcrumb: 'Kruimelpad',
        search: 'Zoeken',
        searchPlaceholder: 'Typ om te zoeken',
        searchNothing: 'Niets gevonden',
    },
    signIn: {
        title: 'Aanmelden',
        withProvider: (provider) => `Aanmelden met ${provider}`,
        or: 'of',
        username: 'Gebruikersnaam',
        password: 'Wachtwoord',
        submit: 'Aanmelden',
    },
    userMenu: {
        open: 'Accountmenu',
        theme: 'Thema',
        system: 'Systeem',
        light: 'Licht',
        dark: 'Donker',
        preferences: 'Voorkeuren',
        signOut: 'Afmelden',
    },
};
