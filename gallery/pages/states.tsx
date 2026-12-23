// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { CopyIcon, ExternalLinkIcon, NetworkIcon } from 'lucide-react';

import { DefinitionList } from '@/components/definition-list';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { TableSkeleton } from '@/components/page-skeleton';
import { StatusBadge } from '@/components/status-badge';
import { ForbiddenPage, NotFoundPage, UnavailablePage } from '@/components/status-pages';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/** The first-run state of an overview with what a reader needs to start. */
export function EmptyExample() {
    return (
        <>
            <PageHeader title="Overview" description="No source has sent a record yet." />
            <EmptyState
                icon={<NetworkIcon aria-hidden="true" />}
                title="Connect your first source"
                description="Point a source at one of the addresses below. Persons appear here once the first record arrives."
                action={
                    <>
                        <Button variant="outline">
                            <CopyIcon aria-hidden="true" />
                            Copy the addresses
                        </Button>
                        <a href="https://ferrohealth.eu/book/sources/" className={buttonVariants()}>
                            Read: connect a source
                            <ExternalLinkIcon aria-hidden="true" />
                        </a>
                    </>
                }
            >
                <Card className="w-full text-left">
                    <CardContent>
                        <DefinitionList
                            items={[
                                { id: 'fhir', label: 'FHIR', value: <code>https://pix.acme.example/fhir</code> },
                                { id: 'mllp', label: 'HL7 v2 over MLLP', value: <code>pix.acme.example:2575</code> },
                            ]}
                        />
                    </CardContent>
                </Card>
            </EmptyState>
        </>
    );
}

/** The loading state of a list. */
export function LoadingExample() {
    return (
        <>
            <PageHeader title="Review queue" description="Likeliest and oldest pairs first." />
            <TableSkeleton label="Loading the review queue" />
        </>
    );
}

/** No access. */
export function ForbiddenExample() {
    return (
        <ForbiddenPage
            title="You need the Administrator role"
            description="Creating an identifier domain needs the Administrator role. Your account has the Data steward role."
            back={{ label: 'Back to identifier domains', href: '?page=list' }}
            requestId="req-8f22b4"
            at="18 Dec 2026 14:03"
        />
    );
}

/** No access, with what the console knows of the refusal and a second way out. */
export function ForbiddenFactsExample() {
    return (
        <ForbiddenPage
            title="You do not have access to this page"
            description="This page needs a role your account does not hold. Ask an administrator for it."
            facts={[
                { id: 'needed', label: 'Role needed', value: 'Records administrator' },
                {
                    id: 'held',
                    label: 'Your roles',
                    value: 'Data steward, REGIONAL_EXCHANGE_COORDINATOR_WITH_READ_ACCESS',
                },
            ]}
            back={{ label: 'Back to the overview', href: '?page=overview' }}
            help={{ label: 'Get help', href: '?page=help' }}
            requestId="req-8f22b5"
            at="18 Dec 2026 14:05"
        />
    );
}

/** Not found. */
export function NotFoundExample() {
    return (
        <NotFoundPage
            title="No person with this id"
            description="The id may be mistyped or cut short. A merged person keeps its id in the merge."
            links={[
                { label: 'Search the merges', href: '?page=list' },
                { label: 'Find a person', href: '?page=form' },
            ]}
            requestId="req-8f22c1"
            at="18 Dec 2026 14:04"
        />
    );
}

/** Unavailable. */
export function UnavailableExample() {
    return (
        <UnavailablePage
            title="The server cannot reach its database"
            description="The database did not answer within 5 seconds. Sources keep their messages and resend them."
            onRetry={() => undefined}
            statusHref="https://status.acme.example/"
            requestId="req-8f22d7"
            at="18 Dec 2026 14:07"
        />
    );
}

/** An inline refusal inside a card, and every status tone. */
export function StatesExample() {
    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-3">
                <StatusBadge tone="ok">Active</StatusBadge>
                <StatusBadge tone="warn">Overdue</StatusBadge>
                <StatusBadge tone="bad">Failed</StatusBadge>
                <StatusBadge tone="info">Running</StatusBadge>
                <StatusBadge tone="neutral">Draft</StatusBadge>
            </div>
            <Card>
                <CardContent>
                    <ErrorState
                        status={503}
                        title="The record server did not answer"
                        description="Try again in a minute."
                        onRetry={() => undefined}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
