// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { cn } from 'cn';
import type { ReactNode } from 'react';

import { LanguageSelect, type Language } from '@/components/language-select';
import { Card, CardContent } from '@/components/ui/card';

/** The product a page without a signed-in user names: its name and its mark. */
export type AuthProduct = { name: string; logo: ReactNode };

/**
 * The width of the column on a page without a signed-in user: `sm` is login-03's 24 rem, `md`
 * 28 rem and `lg` 32 rem, for a card that holds more than a sign-in (a consent, a picker).
 */
export type AuthSize = 'sm' | 'md' | 'lg';

const widths: Record<AuthSize, string> = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg' };

/** The language choice of a page without a signed-in user. */
export type AuthLanguage = {
    languages: readonly Language[];
    language: string;
    onLanguageChange: (code: string) => void;
};

/**
 * The frame of login-03 for every page without a signed-in user: the product above one card, a
 * short line under it, and the language choice, in a column as wide as `size`; `above` sits between
 * the product and the card, such as the steps of a launch.
 */
export function AuthLayout({
    product,
    hint,
    language,
    size = 'sm',
    above,
    children,
}: Readonly<{
    product: AuthProduct;
    hint?: string;
    language: AuthLanguage;
    size?: AuthSize;
    above?: ReactNode;
    children: ReactNode;
}>) {
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
            <div data-size={size} className={cn('flex w-full flex-col gap-6', widths[size])}>
                <div className="flex items-center gap-2 self-center font-medium">
                    <span className="flex size-6 items-center justify-center overflow-hidden rounded-md [&_img]:size-full">
                        {product.logo}
                    </span>
                    {product.name}
                </div>
                {above}
                <Card>
                    <CardContent className="flex flex-col gap-6">{children}</CardContent>
                </Card>
                {hint ? <p className="text-center text-sm text-muted-foreground">{hint}</p> : null}
                <LanguageSelect
                    languages={language.languages}
                    value={language.language}
                    onChange={language.onLanguageChange}
                    className="self-center border-0 shadow-none"
                />
            </div>
        </div>
    );
}

/** The heading block of an auth card: an optional icon, the title and one line. */
export function AuthHeading({ icon, title, line }: Readonly<{ icon?: ReactNode; title: string; line?: string }>) {
    return (
        <div className="flex flex-col items-center gap-2 text-center">
            {icon ? (
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted [&_svg]:size-5">
                    {icon}
                </span>
            ) : null}
            <h1 className="text-xl font-semibold">{title}</h1>
            {line ? <p className="text-sm text-muted-foreground">{line}</p> : null}
        </div>
    );
}
