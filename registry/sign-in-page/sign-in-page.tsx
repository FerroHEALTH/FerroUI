// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { I18nProvider, SignIn, ThemeProvider, type Locale } from '@ferrohealth/ui';
import { Head, router } from '@inertiajs/react';
import { LayersIcon } from 'lucide-react';

/** The page's props: the language, and the basic form's refusal when the configuration offers the form. */
type Props = { locale: Locale; basic: { error?: string } | null };

/** The sign-in page of shadcn's login-03 block: FerroSMART first, the basic form only where configured. */
export default function SignInPage({ locale, basic }: Props) {
    return (
        <ThemeProvider>
            <I18nProvider locale={locale}>
                <Head title="Sign in" />
                <SignIn
                    product={{ name: 'Product', logo: <LayersIcon aria-hidden="true" className="size-4" /> }}
                    provider={{ name: 'FerroSMART', href: '/auth/redirect' }}
                    basic={
                        basic ? { error: basic.error, onSubmit: (values) => router.post('/login', values) } : undefined
                    }
                />
            </I18nProvider>
        </ThemeProvider>
    );
}
