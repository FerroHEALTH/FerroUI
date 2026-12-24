// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { DefinitionList, KeyText } from '@/components/definition-list';
import { CopyButton } from '@/components/copy-button';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

const url = 'https://terminology.example.org/fhir/CodeSystem/invented-local-procedure-codes';

/** A release that names no title, so its page is titled by its code system's canonical URL. */
export function ReleaseExample() {
    return (
        <>
            <PageHeader
                title={url}
                description="Version 2026-12 · stopped"
                secondary={<CopyButton text={url} label="Copy canonical URL" iconOnly />}
                more={[
                    { id: 'start', label: 'Start serving', onSelect: () => undefined },
                    { id: 'drop', label: 'Delete release…', destructive: true, onSelect: () => undefined },
                ]}
            />
            <Card>
                <CardHeader>
                    <h2 className="text-base font-medium">Release</h2>
                </CardHeader>
                <CardContent>
                    <DefinitionList
                        items={[
                            { id: 'url', label: 'Canonical URL', value: <KeyText text={url} /> },
                            { id: 'version', label: 'Version', value: '2026-12' },
                            { id: 'concepts', label: 'Concepts', value: '1,204' },
                            { id: 'state', label: 'State', value: <StatusBadge tone="neutral">Stopped</StatusBadge> },
                        ]}
                    />
                </CardContent>
            </Card>
        </>
    );
}
