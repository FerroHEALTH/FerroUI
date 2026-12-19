// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { LayoutGridIcon } from 'lucide-react';

import { CopyButton } from '@/components/copy-button';
import { OpenPageLayout } from '@/components/open-page-layout';
import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemSeparator,
    ItemTitle,
} from '@/components/ui/item';

import { defaultBrand, type Brand } from '../brands';
import { galleryProduct, useAuthLanguage } from '../frame';

const apps = [
    {
        id: 'ward-board',
        name: 'Ward Board',
        what: 'Measurements and test results, health problems, medicines, care plans',
        meta: 'Registered by Acme Hospital · used 10 min ago · stays connected while you are signed in',
        kind: 'Connected now',
        tone: 'info' as const,
    },
    {
        id: 'medication-review',
        name: 'Medication Review',
        what: 'Medicines, prescriptions, allergies',
        meta: 'Registered by Acme Hospital · used yesterday · stays connected after you sign out, until you disconnect it',
        kind: 'Remembered',
        tone: 'ok' as const,
    },
    {
        id: 'task-console',
        name: 'FerroTASK console',
        what: 'Care plans, tasks',
        meta: 'Your organisation’s own app · used 2 days ago · works again the next time you sign in to it',
        kind: 'Remembered',
        tone: 'ok' as const,
    },
];

// An invented identifier, generated for the gallery.
const subject = 'u7Q2kXmN4c0pR8sVwz1eLtA5yHbJ3gDfK9oUiE6';

/** A person's connected apps after the canvas SMART-ConnectedApps, in `OpenPageLayout`. */
export function ConnectedAppsExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <OpenPageLayout
            product={galleryProduct(brand)}
            organisation="Acme Hospital"
            language={useAuthLanguage()}
            signOut={{ action: '?page=signed-out', fields: { _token: 'invented-token' } }}
        >
            <PageHeader
                title="Connected apps"
                description="These apps can reach your data. Disconnect one and its access ends at once."
            />
            <Card className="py-0">
                <ul className="flex flex-col">
                    {apps.map((app, index) => (
                        <li key={app.id}>
                            {index > 0 ? <ItemSeparator className="my-0" /> : null}
                            <Item className="rounded-none sm:flex-nowrap">
                                <ItemMedia variant="icon">
                                    <LayoutGridIcon aria-hidden="true" />
                                </ItemMedia>
                                <ItemContent className="min-w-0 basis-full sm:basis-auto">
                                    <ItemTitle>{app.name}</ItemTitle>
                                    <p className="text-sm">{app.what}</p>
                                    <ItemDescription className="line-clamp-none">{app.meta}</ItemDescription>
                                </ItemContent>
                                <ItemActions className="shrink-0">
                                    <StatusBadge tone={app.tone}>{app.kind}</StatusBadge>
                                    <Button variant="outline" size="sm">
                                        Disconnect
                                    </Button>
                                </ItemActions>
                            </Item>
                        </li>
                    ))}
                </ul>
            </Card>
            <section className="flex flex-col gap-4 border-t pt-4">
                <div className="flex items-center gap-3">
                    <div className="flex flex-1 flex-col gap-0.5">
                        <h2 className="font-medium">Patients you chose lately</h2>
                        <p className="text-sm text-muted-foreground">
                            The patient picker keeps 6 patients to offer again.
                        </p>
                    </div>
                    <Button variant="outline" size="sm">
                        Forget them
                    </Button>
                </div>
                <div className="flex flex-col gap-1.5">
                    <h2 className="font-medium">Your identifier at this server</h2>
                    <p className="text-sm text-muted-foreground">
                        An administrator may ask for it to link you to your records.
                    </p>
                    <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 truncate rounded-md border bg-background px-2.5 py-2 text-xs">
                            {subject}
                        </code>
                        <CopyButton text={subject} label="Copy identifier" iconOnly />
                    </div>
                </div>
            </section>
        </OpenPageLayout>
    );
}
