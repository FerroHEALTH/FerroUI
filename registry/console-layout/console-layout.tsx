// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    AppShell,
    I18nProvider,
    LinkProvider,
    ThemeProvider,
    useSessionWatch,
    type Crumb,
    type LinkProps,
    type Locale,
    type NavArea,
    type SessionReport,
    type ShellProduct,
    type ShellUser,
} from '@ferrohealth/ui';
import { Link, router, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

/** The props the server shares with every signed-in page: a view model with nothing clinical in it. */
export type SharedProps = { locale: Locale; user: ShellUser; session: SessionReport | null };

function InertiaLink(props: LinkProps) {
    return <Link {...props} />;
}

function Frame({
    product,
    areas,
    crumbs,
    children,
}: {
    product: ShellProduct;
    areas: NavArea[];
    crumbs: Crumb[];
    children: ReactNode;
}) {
    const { props } = usePage<SharedProps>();
    useSessionWatch({
        session: props.session,
        isSignedIn: async () => (await fetch('/auth/session', { cache: 'no-store' })).ok,
        // A full load, so nothing of the page stays in memory.
        onEnded: () => window.location.assign('/login'),
    });
    return (
        <AppShell
            product={product}
            areasLabel={product.name}
            areas={areas}
            user={props.user}
            crumbs={crumbs}
            preferencesUrl="/preferences"
            onSignOut={() => router.post('/logout')}
            onNavigate={(url) => router.visit(url)}
        >
            {children}
        </AppShell>
    );
}

/** The signed-in layout of a console: shadcn's sidebar-07 shell over Inertia, in the server's language. */
export function ConsoleLayout(props: {
    product: ShellProduct;
    areas: NavArea[];
    crumbs: Crumb[];
    children: ReactNode;
}) {
    const { props: shared } = usePage<SharedProps>();
    return (
        <ThemeProvider>
            <I18nProvider locale={shared.locale}>
                <LinkProvider link={InertiaLink}>
                    <Frame {...props} />
                </LinkProvider>
            </I18nProvider>
        </ThemeProvider>
    );
}
