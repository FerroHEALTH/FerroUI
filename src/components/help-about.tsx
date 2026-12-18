// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { CopyButton } from '@/components/copy-button';
import { DefinitionList, type Definition } from '@/components/definition-list';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useMessages } from '@/i18n';

/** A titled block of facts About shows: the server, its components, the specifications it implements. */
export type AboutSection = { id: string; title: string; facts: readonly Definition[] };

/** A system the product depends on and whether it answers now. */
export type Dependency = { id: string; name: string; tone: Tone; state: string; detail?: ReactNode };

/** What the About section of Help shows; `text` is the same facts as plain text for a ticket. */
export type About = {
    sections: readonly AboutSection[];
    dependencies?: readonly Dependency[];
    text: string;
    extra?: ReactNode;
};

/** The About section of the Help page: version, build, licence, components, specifications and dependencies. */
export function HelpAbout({ about }: Readonly<{ about: About }>) {
    const t = useMessages();
    return (
        <section id="about" aria-labelledby="about-title" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start gap-2">
                <div className="mr-auto flex flex-col gap-1">
                    <h2 id="about-title" className="text-lg font-semibold">
                        {t.help.about}
                    </h2>
                    <p className="text-sm text-muted-foreground">{t.help.aboutLine}</p>
                </div>
                <CopyButton text={about.text} label={t.help.copyAbout} />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
                {about.sections.map((section) => (
                    <Card key={section.id}>
                        <CardHeader>
                            <h3 className="text-base font-medium">{section.title}</h3>
                        </CardHeader>
                        <CardContent>
                            <DefinitionList items={section.facts} />
                        </CardContent>
                    </Card>
                ))}
            </div>
            {about.dependencies && about.dependencies.length > 0 ? (
                <Card>
                    <CardHeader>
                        <h3 className="text-base font-medium">{t.help.dependencies}</h3>
                    </CardHeader>
                    <CardContent>
                        <DefinitionList
                            items={about.dependencies.map((dependency) => ({
                                id: dependency.id,
                                label: dependency.name,
                                value: (
                                    <span className="flex flex-wrap items-center gap-2">
                                        <StatusBadge tone={dependency.tone}>{dependency.state}</StatusBadge>
                                        <span className="font-normal text-muted-foreground">{dependency.detail}</span>
                                    </span>
                                ),
                            }))}
                        />
                    </CardContent>
                </Card>
            ) : null}
            {about.extra}
        </section>
    );
}
