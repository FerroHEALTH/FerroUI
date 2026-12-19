// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CodeIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { CopyButton } from '@/components/copy-button';
import { DefinitionList, type Definition } from '@/components/definition-list';
import { JsonBlock } from '@/components/json-block';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

/**
 * The answer to a run the reader started, such as a terminology operation or a query: a heading
 * with the verdict and a status line, the answer as `rows` of key and value or as `children`, then
 * a button that copies the request and one that opens the response's JSON.
 */
export function RunResult({
    title,
    verdict,
    meta,
    rows,
    children,
    request,
    copyLabel,
    json,
    jsonLabel,
}: Readonly<{
    title: string;
    verdict?: { tone: Tone; label: string };
    meta?: string;
    rows?: readonly Definition[];
    children?: ReactNode;
    request: string;
    copyLabel: string;
    json: string;
    jsonLabel: string;
}>) {
    const heading = useId();
    return (
        <section aria-labelledby={heading} className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <h2 id={heading} className="text-base font-semibold">
                    {title}
                </h2>
                {verdict ? <StatusBadge tone={verdict.tone}>{verdict.label}</StatusBadge> : null}
                {meta ? <span className="ml-auto text-xs text-muted-foreground tabular-nums">{meta}</span> : null}
            </div>
            {rows && rows.length > 0 ? (
                <Card size="sm" className="py-0">
                    <CardContent>
                        <DefinitionList items={rows} />
                    </CardContent>
                </Card>
            ) : null}
            {children}
            <Collapsible className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <CopyButton text={request} label={copyLabel} />
                    <CollapsibleTrigger render={<Button type="button" variant="outline" size="sm" />}>
                        <CodeIcon aria-hidden="true" />
                        {jsonLabel}
                    </CollapsibleTrigger>
                </div>
                <CollapsibleContent>
                    <JsonBlock label={jsonLabel} text={json} maxHeight="24rem" />
                </CollapsibleContent>
            </Collapsible>
        </section>
    );
}
