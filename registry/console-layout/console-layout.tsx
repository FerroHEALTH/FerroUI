// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    AppShell,
    I18nProvider,
    LinkProvider,
    ThemeProvider,
    useSessionWatch,
    type CommandSection,
    type Crumb,
    type DateFormat,
    type Density,
    type Language,
    type LinkProps,
    type NavGroup,
    type SessionReport,
    type ShellProduct,
    type ShellStatus,
    type ShellUser,
    type ShortcutGroup,
} from '@ferrohealth/ui';
import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

/** The props the server shares with every signed-in page: a view model with nothing clinical in it. */
export type SharedProps = {
    locale: string;
    density: Density;
    timeZone: string;
    dateFormat: DateFormat;
    languages: Language[];
    organisation: string;
    products: ShellProduct[];
    user: ShellUser;
    profileHref: string;
    singleKeyShortcuts: boolean;
    status: ShellStatus | null;
    session: SessionReport | null;
    csrfToken: string;
};

/** What the console fixes for every page: its own product, its sidebar, its commands and shortcuts. */
export type ConsoleFrame = {
    product: ShellProduct;
    nav: NavGroup[];
    commands: CommandSection[];
    shortcuts: ShortcutGroup[];
};

function InertiaLink(props: Readonly<LinkProps>) {
    return <Link {...props} />;
}

function Frame({ frame, crumbs, children }: Readonly<{ frame: ConsoleFrame; crumbs: Crumb[]; children: ReactNode }>) {
    const { props } = usePage<SharedProps>();
    useSessionWatch({
        session: props.session,
        isSignedIn: async () => (await fetch('/auth/session', { cache: 'no-store' })).ok,
        // A full load, so nothing of the page stays in memory.
        onEnded: () => window.location.assign('/session-expired'),
    });
    return (
        <AppShell
            {...frame}
            products={props.products}
            organisation={props.organisation}
            links={{ settingsHref: '/settings', helpHref: '/help' }}
            account={{
                viewer: {
                    kind: 'person',
                    user: props.user,
                    profileHref: props.profileHref,
                    // A real form post, so the browser follows the provider's end-session redirect.
                    signOut: { action: '/logout', fields: { _token: props.csrfToken } },
                },
                preferencesHref: '/preferences',
                languages: props.languages,
                language: props.locale,
                onLanguageChange: (locale) => router.post('/preferences/language', { locale }),
            }}
            crumbs={crumbs}
            status={props.status ?? undefined}
            singleKeyShortcuts={props.singleKeyShortcuts}
            onNavigate={(href) => router.visit(href)}
        >
            {children}
        </AppShell>
    );
}

/** The signed-in layout of a console: the chrome of `@ferrohealth/ui` over Inertia, in the server's language. */
export function ConsoleLayout(props: Readonly<{ frame: ConsoleFrame; crumbs: Crumb[]; children: ReactNode }>) {
    const { props: shared } = usePage<SharedProps>();
    return (
        <ThemeProvider density={shared.density}>
            <I18nProvider locale={shared.locale} timeZone={shared.timeZone} dateFormat={shared.dateFormat}>
                <LinkProvider link={InertiaLink}>
                    <Frame {...props} />
                </LinkProvider>
            </I18nProvider>
        </ThemeProvider>
    );
}
