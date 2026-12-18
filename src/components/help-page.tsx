// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ExternalLinkIcon, SearchIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { CopyButton } from '@/components/copy-button';
import { HelpAbout, type About } from '@/components/help-about';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { useShellActions } from '@/components/shell-context';
import { ShortcutList, type Shortcut } from '@/components/shortcut-keys';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item';
import { useMessages } from '@/i18n';

/** A first task the Help page points a new reader at, inside the product. */
export type HelpTask = { id: string; title: string; description: string; href: string; icon?: ReactNode };

/** A guide in the product's book. */
export type HelpGuide = { id: string; title: string; href: string };

/** This release's notes. */
export type ReleaseNotes = { version: string; notes: readonly string[]; allHref: string };

/** Where the documentation search goes: the book's search address and the query parameter it reads (`search` for an mdBook). */
export type DocsSearch = { action: string; param: string };

/**
 * The diagnostic a reader copies into a ticket: never a name, an identifier or other patient data.
 * `requestIds` are the last request ids, from `useRecentRequests`.
 */
export type Diagnostic = { text: string; supportHref: string; requestIds: readonly string[] };

function Section({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
    return (
        <Card>
            <CardHeader>
                <h2 className="text-base font-medium">{title}</h2>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">{children}</CardContent>
        </Card>
    );
}

/**
 * The Help page every product has: search the book, getting started, the guides, the keyboard
 * shortcuts, what is new, report a problem, and About.
 */
export function HelpPage({
    docsSearch,
    tasks,
    guides,
    shortcuts,
    release,
    diagnostic,
    about,
}: Readonly<{
    docsSearch: DocsSearch;
    tasks: readonly HelpTask[];
    guides: readonly HelpGuide[];
    shortcuts: readonly Shortcut[];
    release: ReleaseNotes;
    diagnostic: Diagnostic;
    about: About;
}>) {
    const t = useMessages();
    const shell = useShellActions();
    const id = useId();
    const diagnosticText =
        diagnostic.requestIds.length === 0
            ? diagnostic.text
            : `${diagnostic.text}\n${t.help.lastRequests}: ${diagnostic.requestIds.join(', ')}`;
    return (
        <>
            <PageHeader title={t.help.title} description={t.help.description} />
            <search className="max-w-2xl">
                <form action={docsSearch.action} method="get">
                    <InputGroup className="h-10">
                        <InputGroupInput
                            type="search"
                            name={docsSearch.param}
                            aria-label={t.help.searchDocs}
                            placeholder={t.help.searchDocs}
                        />
                        <InputGroupAddon>
                            <SearchIcon aria-hidden="true" />
                        </InputGroupAddon>
                    </InputGroup>
                </form>
            </search>
            <section aria-labelledby="getting-started" className="flex flex-col gap-3">
                <h2 id="getting-started" className="text-base font-semibold">
                    {t.help.gettingStarted}
                </h2>
                <div className="grid gap-3 md:grid-cols-3">
                    {tasks.map((task) => (
                        <Item key={task.id} variant="outline" render={<AppLink href={task.href} />}>
                            {task.icon ? <ItemMedia variant="icon">{task.icon}</ItemMedia> : null}
                            <ItemContent>
                                <ItemTitle>{task.title}</ItemTitle>
                                <ItemDescription>{task.description}</ItemDescription>
                            </ItemContent>
                        </Item>
                    ))}
                </div>
            </section>
            <div className="grid gap-4 lg:grid-cols-2">
                <Section title={t.help.documentation}>
                    <ul className="flex flex-col">
                        {guides.map((guide) => (
                            <li
                                key={guide.id}
                                className="flex items-center gap-2 border-b py-2 text-sm last:border-b-0"
                            >
                                <span id={`${id}-${guide.id}`} className="mr-auto">
                                    {guide.title}
                                </span>
                                <a
                                    href={guide.href}
                                    aria-describedby={`${id}-${guide.id}`}
                                    className={buttonVariants({ variant: 'link', size: 'sm' })}
                                >
                                    {t.common.read}
                                    <ExternalLinkIcon aria-hidden="true" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </Section>
                <Section title={t.shortcuts.title}>
                    <ShortcutList shortcuts={shortcuts} />
                    <Button variant="link" className="self-start px-0" onClick={shell.showShortcuts}>
                        {t.shortcuts.all}
                    </Button>
                </Section>
                <Section title={t.help.whatsNew(release.version)}>
                    <ul className="ml-5 list-disc text-sm [&>li]:mt-1">
                        {release.notes.map((note) => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                    <a
                        href={release.allHref}
                        className={buttonVariants({ variant: 'link', className: 'self-start px-0' })}
                    >
                        {t.help.allNotes}
                        <ExternalLinkIcon aria-hidden="true" />
                    </a>
                </Section>
                <Section title={t.help.report}>
                    <p className="text-sm text-muted-foreground">{t.help.reportLine}</p>
                    <pre className="rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere">
                        {diagnosticText}
                    </pre>
                    <div className="flex flex-wrap items-center gap-2">
                        <CopyButton text={diagnosticText} label={t.help.copyDiagnostic} />
                        <a href={diagnostic.supportHref} className={buttonVariants({ variant: 'link', size: 'sm' })}>
                            {t.help.openTicket}
                            <ExternalLinkIcon aria-hidden="true" />
                        </a>
                    </div>
                </Section>
            </div>
            <HelpAbout about={about} />
        </>
    );
}
