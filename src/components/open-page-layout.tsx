// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import type { AuthLanguage, AuthProduct } from '@/components/auth-layout';
import { LanguageSelect } from '@/components/language-select';
import type { SignOut } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import { useMessages } from '@/i18n';

/**
 * The frame of a page a person reaches outside a console, such as the apps connected to their
 * account: a header row with the product, the organisation, the language choice and Log out, then
 * the page in one column of 45 rem on the muted background. Log out posts `signOut` as a real form;
 * without it the header has no Log out.
 */
export function OpenPageLayout({
    product,
    organisation,
    language,
    signOut,
    children,
}: Readonly<{
    product: AuthProduct;
    organisation?: string;
    language: AuthLanguage;
    signOut?: SignOut;
    children: ReactNode;
}>) {
    const t = useMessages();
    return (
        <div className="min-h-svh bg-muted px-4 pb-12 sm:px-6">
            <header className="mx-auto flex h-16 max-w-180 items-center gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md [&_img]:size-full">
                    {product.logo}
                </span>
                <span className="mr-auto min-w-0 truncate font-medium">
                    {product.name}
                    {organisation ? (
                        <span className="hidden font-normal text-muted-foreground sm:inline"> · {organisation}</span>
                    ) : null}
                </span>
                <LanguageSelect
                    languages={language.languages}
                    value={language.language}
                    onChange={language.onLanguageChange}
                />
                {signOut ? (
                    <form method="post" action={signOut.action}>
                        {Object.entries(signOut.fields ?? {}).map(([name, value]) => (
                            <input key={name} type="hidden" name={name} value={value} />
                        ))}
                        <Button type="submit" variant="outline" size="sm">
                            {t.userMenu.signOut}
                        </Button>
                    </form>
                ) : null}
            </header>
            <main id="main" className="mx-auto flex max-w-180 flex-col gap-6 pt-4">
                {children}
            </main>
        </div>
    );
}
