// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState, type FormEvent } from 'react';

import { PageHeader } from '@/components/page-header';
import { SecretField, secretDraft, type SecretDraft } from '@/components/secret-field';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { SwitchField } from '@/components/form-fields';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const endpoints: {
    id: string;
    kind: string;
    credentials: string;
    secret: boolean;
    state: [Tone, string];
}[] = [
    {
        id: 'north-gp-2-q',
        kind: 'Query',
        credentials: 'OAuth 2.0',
        secret: true,
        state: ['ok', 'Running'],
    },
    {
        id: 'north-gp-2-r',
        kind: 'Retrieve',
        credentials: 'Mutual TLS',
        secret: true,
        state: ['ok', 'Running'],
    },
    {
        id: 'north-lab-1',
        kind: 'Query',
        credentials: 'Not set',
        secret: false,
        state: ['warn', 'Waiting to apply'],
    },
];

const methods = [
    { value: 'oauth', label: 'OAuth 2.0 client credentials' },
    { value: 'mutualTls', label: 'Mutual TLS' },
    { value: 'basic', label: 'Basic authentication' },
    { value: 'none', label: 'None' },
];

/** An organisation's endpoints and the credentials sheet of one, after FED-NodeSheet. */
export function CredentialsExample() {
    const [open, setOpen] = useState<string | null>(null);
    const endpoint = endpoints.find((item) => item.id === open) ?? null;
    return (
        <>
            <PageHeader title="Northside GP" description="The endpoints the gateway calls for this organisation." />
            <div className="overflow-x-auto rounded-lg border">
                <Table>
                    <TableHeader className="bg-muted">
                        <TableRow>
                            <TableHead>Endpoint</TableHead>
                            <TableHead>Kind</TableHead>
                            <TableHead>Credentials</TableHead>
                            <TableHead>State</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {endpoints.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell className="font-mono">{item.id}</TableCell>
                                <TableCell className="text-muted-foreground">{item.kind}</TableCell>
                                <TableCell>
                                    <Button
                                        type="button"
                                        variant="link"
                                        className="h-auto p-0"
                                        aria-label={`${item.credentials}, credentials of ${item.id}`}
                                        onClick={() => setOpen(item.id)}
                                    >
                                        {item.credentials}
                                    </Button>
                                </TableCell>
                                <TableCell>
                                    <StatusBadge tone={item.state[0]}>{item.state[1]}</StatusBadge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <Sheet open={endpoint !== null} onOpenChange={(next) => !next && setOpen(null)}>
                {endpoint ? (
                    <CredentialsSheet
                        key={endpoint.id}
                        id={endpoint.id}
                        set={endpoint.secret}
                        close={() => setOpen(null)}
                    />
                ) : null}
            </Sheet>
        </>
    );
}

function CredentialsSheet({ id, set, close }: Readonly<{ id: string; set: boolean; close: () => void }>) {
    const [method, setMethod] = useState('oauth');
    const [secret, setSecret] = useState<SecretDraft>(() => secretDraft(set, false));
    const [bound, setBound] = useState(true);
    const [refused, setRefused] = useState(false);
    const submit = (event: FormEvent) => {
        event.preventDefault();
        const empty =
            (secret.mode === 'value' && secret.value === '') || (secret.mode === 'file' && secret.file === '');
        setRefused(empty);
        if (!empty) close();
    };
    return (
        <SheetContent size="md" className="overflow-y-auto">
            <form onSubmit={submit} className="flex min-h-full flex-col" noValidate>
                <SheetHeader>
                    <SheetTitle>Credentials of {id}</SheetTitle>
                    <SheetDescription>How the gateway signs in to this endpoint.</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col gap-5 px-4">
                    <Field>
                        <FieldLabel id="credentials-method-label">Method</FieldLabel>
                        <Select
                            items={methods}
                            value={method}
                            onValueChange={(next: string | null) => next && setMethod(next)}
                        >
                            <SelectTrigger className="w-full" aria-labelledby="credentials-method-label">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {methods.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="credentials-server">Authorization server</FieldLabel>
                        <Input
                            id="credentials-server"
                            className="font-mono"
                            defaultValue="https://idp.northside.example/token"
                            autoComplete="off"
                        />
                        <FieldDescription>Where the gateway asks for a token for this endpoint.</FieldDescription>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="credentials-client-id">Client id</FieldLabel>
                        <Input
                            id="credentials-client-id"
                            className="font-mono"
                            defaultValue="fed-acme"
                            autoComplete="off"
                        />
                    </Field>
                    <SecretField
                        label="Client secret"
                        name="client-secret"
                        set={set}
                        value={secret}
                        onChange={(next) => {
                            setSecret(next);
                            setRefused(false);
                        }}
                        error={
                            refused
                                ? secret.mode === 'file'
                                    ? 'Name the file.'
                                    : 'Enter the client secret.'
                                : undefined
                        }
                    />
                    <Field>
                        <FieldLabel htmlFor="credentials-scope">Scope</FieldLabel>
                        <Input
                            id="credentials-scope"
                            className="font-mono"
                            defaultValue="openehr.query"
                            autoComplete="off"
                        />
                    </Field>
                    <SwitchField
                        label="Bind tokens to the TLS client certificate"
                        description="RFC 8705: a stolen token is useless without the gateway's key."
                        name="certificate-bound"
                        checked={bound}
                        onChange={setBound}
                    />
                    <Field>
                        <FieldLabel htmlFor="credentials-reason">Reason</FieldLabel>
                        <Input id="credentials-reason" placeholder="Rotated by Northside on 18 Dec" />
                    </Field>
                    <p className="text-sm text-muted-foreground">
                        Saving makes a revision you apply on the Settings page.
                    </p>
                </div>
                <SheetFooter className="mt-auto flex-row gap-2">
                    <Button type="submit">Save as revision</Button>
                    <Button type="button" variant="outline" onClick={close}>
                        Cancel
                    </Button>
                </SheetFooter>
            </form>
        </SheetContent>
    );
}
