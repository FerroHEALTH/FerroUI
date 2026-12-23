// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CloudOffIcon, ExternalLinkIcon, FileQuestionIcon, RotateCwIcon, ShieldXIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { type Definition, DefinitionList } from '@/components/definition-list';
import { AppLink } from '@/components/link';
import { LoggedNote } from '@/components/logged-note';
import { Button, buttonVariants } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { useMessages } from '@/i18n';

/** What every status page says: what happened, one line on what to do, and the request it answered. */
export type StatusPageProps = { title: string; description: string; requestId?: string; at?: string };

/** A way out of a status page. */
export type StatusLink = { label: string; href: string };

function StatusPage({
    code,
    icon,
    title,
    description,
    requestId,
    at,
    logged,
    facts = [],
    children,
}: Readonly<
    StatusPageProps & {
        code: number;
        icon: ReactNode;
        logged?: boolean;
        facts?: readonly Definition[];
        children: ReactNode;
    }
>) {
    const t = useMessages();
    return (
        <Empty className="flex-none">
            <EmptyHeader className="max-w-lg">
                <EmptyMedia variant="icon">{icon}</EmptyMedia>
                <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
                <EmptyDescription>{description}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="max-w-lg">
                {facts.length > 0 ? (
                    <div className="w-full text-start">
                        <DefinitionList items={facts} />
                    </div>
                ) : null}
                {/* The icon stands in the text, so it stays beside the first word where the line wraps. */}
                {logged ? (
                    <LoggedNote className="block [&>svg]:me-1.5 [&>svg]:inline-block [&>svg]:align-text-bottom">
                        {t.common.refusalLogged}
                    </LoggedNote>
                ) : null}
                <div className="flex flex-wrap justify-center gap-2">{children}</div>
                <code className="text-xs text-muted-foreground">{t.statusPage.line(code, requestId, at)}</code>
            </EmptyContent>
        </Empty>
    );
}

/**
 * No access (403): what was refused, that the refusal is logged, and a way back.
 *
 * `facts` are what the console knows of the refusal, such as the role needed and the roles held, and
 * `help` is a second way out beside `back`.
 */
export function ForbiddenPage({
    back,
    help,
    ...props
}: Readonly<
    StatusPageProps & {
        back: StatusLink;
        help?: StatusLink;
        facts?: readonly Definition[];
    }
>) {
    return (
        <StatusPage {...props} code={403} icon={<ShieldXIcon aria-hidden="true" />} logged>
            <AppLink href={back.href} className={buttonVariants({ variant: 'outline' })}>
                {back.label}
            </AppLink>
            {help ? (
                <AppLink href={help.href} className={buttonVariants({ variant: 'ghost' })}>
                    {help.label}
                </AppLink>
            ) : null}
        </StatusPage>
    );
}

/** Not found (404): what was not found, and the ways back the console passes. */
export function NotFoundPage({ links, ...props }: Readonly<StatusPageProps & { links: readonly StatusLink[] }>) {
    return (
        <StatusPage {...props} code={404} icon={<FileQuestionIcon aria-hidden="true" />}>
            {links.map((link) => (
                <AppLink key={link.href} href={link.href} className={buttonVariants({ variant: 'outline' })}>
                    {link.label}
                </AppLink>
            ))}
        </StatusPage>
    );
}

/** Unavailable (500 or 503): what failed, a retry, and where the service status is published. */
export function UnavailablePage({
    code = 503,
    onRetry,
    statusHref,
    ...props
}: Readonly<StatusPageProps & { code?: 500 | 502 | 503 | 504; onRetry: () => void; statusHref?: string }>) {
    const t = useMessages();
    return (
        <StatusPage {...props} code={code} icon={<CloudOffIcon aria-hidden="true" />}>
            <Button onClick={onRetry}>
                <RotateCwIcon aria-hidden="true" />
                {t.statusPage.retry}
            </Button>
            {statusHref ? (
                <a href={statusHref} className={buttonVariants({ variant: 'link' })}>
                    {t.statusPage.serviceStatus}
                    <ExternalLinkIcon aria-hidden="true" />
                </a>
            ) : null}
        </StatusPage>
    );
}
