// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { AppLink } from '@/components/link';

/**
 * A patient as every list, search and worklist names them: the name, then birth date and sex, and
 * an optional short id. The console formats the date; the name links to the person when `href` is set.
 */
export function PersonSummary({
    name,
    birthDate,
    sex,
    id,
    href,
}: Readonly<{ name: string; birthDate: string; sex: string; id?: string; href?: string }>) {
    const title: ReactNode = href ? (
        <AppLink href={href} className="font-medium hover:underline">
            {name}
        </AppLink>
    ) : (
        <span className="font-medium">{name}</span>
    );
    return (
        <span className="flex flex-col leading-snug">
            {title}
            <span className="text-xs text-muted-foreground">
                {birthDate} · {sex}
                {id ? (
                    <>
                        {' · '}
                        <span className="font-mono">{id}</span>
                    </>
                ) : null}
            </span>
        </span>
    );
}
