// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { I18nProvider, SignInPage, ThemeProvider, type Language, type SignInValues } from '@ferrohealth/ui';
import { Head, router } from '@inertiajs/react';
import { LayersIcon } from 'lucide-react';

/** The page's props: the language, the deployment's time zone, the organisation, and the basic form's refusal when the configuration offers the form. */
type Props = {
    locale: string;
    timeZone: string;
    languages: Language[];
    organisation: string;
    basic: { error?: string } | null;
};

/** The sign-in page of shadcn's login-03 block: FerroSMART first, the basic form only where configured. */
export default function SignIn({ locale, timeZone, languages, organisation, basic }: Readonly<Props>) {
    return (
        <ThemeProvider>
            <I18nProvider locale={locale} timeZone={timeZone} dateFormat="medium">
                <Head title="Sign in" />
                <SignInPage
                    product={{ name: 'Product', logo: <LayersIcon aria-hidden="true" className="size-4" /> }}
                    organisation={organisation}
                    provider={{ name: 'FerroSMART', href: '/auth/redirect' }}
                    hint="Access is logged."
                    language={{
                        languages,
                        language: locale,
                        onLanguageChange: (code) => router.post('/language', { locale: code }),
                    }}
                    basic={
                        basic
                            ? { error: basic.error, onSubmit: (values: SignInValues) => router.post('/login', values) }
                            : undefined
                    }
                />
            </I18nProvider>
        </ThemeProvider>
    );
}
