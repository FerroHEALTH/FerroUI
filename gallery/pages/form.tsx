// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { TriangleAlertIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { toast } from 'sonner';

import { ChoiceField, SwitchField } from '@/components/form-fields';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const teams = [
    { value: 'radiology', label: 'Radiology desk' },
    { value: 'registration', label: 'Registration desk' },
];

// The gallery has no server: a submit only shows the toast a console shows after its save.
function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    toast.success('Domain created', { description: 'Radiology' });
}

/** A single-column form with a refusal the server sent, a field error, choices, switches and a toast on save. */
export function FormExample() {
    const [kind, setKind] = useState('local');
    const [sensitive, setSensitive] = useState(false);
    const [exact, setExact] = useState(true);
    return (
        <>
            <PageHeader title="New identifier domain" description="Needs the Administrator role." />
            <form onSubmit={submit} className="max-w-xl" noValidate>
                <FieldGroup>
                    <Alert variant="destructive">
                        <TriangleAlertIcon aria-hidden="true" />
                        <AlertTitle>Radiology already exists</AlertTitle>
                        <AlertDescription>
                            Another steward created it while you were editing. Your entries are kept.
                        </AlertDescription>
                        <div className="col-start-2 mt-2 text-foreground">
                            <AppLink href="?page=detail" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                                Open Radiology
                            </AppLink>
                        </div>
                    </Alert>
                    <Field>
                        <FieldLabel htmlFor="name">Name</FieldLabel>
                        <Input id="name" name="name" defaultValue="Radiology" />
                    </Field>
                    <Field data-invalid>
                        <FieldLabel htmlFor="system">System (OID)</FieldLabel>
                        <Input
                            id="system"
                            name="system"
                            defaultValue="2.999.10.x"
                            aria-invalid
                            aria-describedby="system-error"
                        />
                        <FieldError id="system-error">Use digits separated by dots.</FieldError>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="note">Note</FieldLabel>
                        <Input id="note" name="note" aria-describedby="note-help" />
                        <FieldDescription id="note-help">Shown to stewards beside the domain.</FieldDescription>
                    </Field>
                    <Field>
                        <FieldLabel id="team-label">Steward team</FieldLabel>
                        <Select items={teams} name="team">
                            <SelectTrigger className="w-full" aria-labelledby="team-label">
                                <SelectValue placeholder="Choose a team" />
                            </SelectTrigger>
                            <SelectContent>
                                {teams.map((team) => (
                                    <SelectItem key={team.value} value={team.value}>
                                        {team.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <ChoiceField
                        legend="Kind"
                        name="kind"
                        value={kind}
                        onChange={setKind}
                        choices={[
                            {
                                value: 'local',
                                title: 'Local record number',
                                description: 'Issued by one system for its own records.',
                            },
                            {
                                value: 'national',
                                title: 'National identifier',
                                description: 'Issued by a national authority.',
                            },
                        ]}
                    />
                    <SwitchField
                        label="Sensitive"
                        description="Ask for a reason before every reveal."
                        name="sensitive"
                        checked={sensitive}
                        onChange={setSensitive}
                    />
                    <SwitchField
                        label="Match exactly"
                        description="A shared identifier in this domain links two records without review."
                        name="exact"
                        checked={exact}
                        onChange={setExact}
                    />
                    <Field orientation="horizontal">
                        <Button type="submit">Create domain</Button>
                        <AppLink href="?page=list" className={buttonVariants({ variant: 'outline' })}>
                            Cancel
                        </AppLink>
                    </Field>
                </FieldGroup>
            </form>
        </>
    );
}
