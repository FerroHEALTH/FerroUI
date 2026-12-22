// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useId } from 'react';

import { CopyButton } from '@/components/copy-button';
import { Toaster } from '@/components/ui/sonner';
import { useMessages } from '@/i18n';

/** The demo account a sandbox's sign-in page shows: what to sign in with, a note and links. */
export type DemoAccount = {
    username: string;
    secret: string;
    note?: string;
    links?: readonly { label: string; href: string }[];
};

/**
 * The block a sandbox's sign-in page draws above its card: each value as text to select, beside a
 * button that copies it. It mounts the toaster that announces the copy, because a page without a
 * signed-in user stands outside `AppShell`.
 */
export function DemoAccountBlock({ account }: Readonly<{ account: DemoAccount }>) {
    const t = useMessages();
    const heading = useId();
    const rows = [
        { label: t.auth.username, value: account.username, copy: t.auth.copyUsername },
        { label: t.auth.secret, value: account.secret, copy: t.auth.copySecret },
    ];
    return (
        <section
            aria-labelledby={heading}
            data-slot="demo-account"
            className="rounded-xl border bg-background p-4 text-sm"
        >
            <div className="flex flex-col gap-3">
                <h2 id={heading} className="font-medium">
                    {t.auth.demoAccount}
                </h2>
                <dl className="flex flex-col gap-1">
                    {rows.map(({ label, value, copy }) => (
                        <div key={label} className="flex items-center gap-3">
                            <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
                            <dd className="flex min-w-0 flex-1 items-center justify-between gap-2">
                                <code className="min-w-0 font-mono wrap-anywhere select-all">{value}</code>
                                <CopyButton text={value} label={copy} iconOnly />
                            </dd>
                        </div>
                    ))}
                </dl>
                {account.note ? <p className="text-muted-foreground">{account.note}</p> : null}
                {account.links && account.links.length > 0 ? (
                    <ul className="flex flex-wrap gap-x-4 gap-y-1">
                        {account.links.map(({ label, href }) => (
                            <li key={href}>
                                <a href={href} className="font-medium text-link underline underline-offset-4">
                                    {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                ) : null}
            </div>
            <Toaster />
        </section>
    );
}
