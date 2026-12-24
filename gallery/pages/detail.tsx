// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { GitMergeIcon, LockIcon, Undo2Icon } from 'lucide-react';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { CopyButton } from '@/components/copy-button';
import { DefinitionList } from '@/components/definition-list';
import { ChoiceField, SwitchField } from '@/components/form-fields';
import { LoggedNote } from '@/components/logged-note';
import { MaskedIdentifier } from '@/components/masked-identifier';
import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useFormat } from '@/i18n';
import { toast } from 'sonner';

const identifiers = [
    { domain: 'National ID', last: '1123', full: '999911123', state: 'Active' },
    { domain: 'Hospital EHR', last: '4471', full: '00004471', state: 'Active' },
    { domain: 'Laboratory', last: '5804', full: 'L-55804', state: 'Active' },
];

// The reasons a record's access can be restricted, invented for the gallery.
const reasons = [
    { value: 'request', label: "At the person's request" },
    { value: 'dispute', label: 'Under dispute' },
];

// The page's now, as a server would send it, so the captures stay the same.
const now = '2026-12-20T14:00:00Z';

// Three fields the server refused, so each carries its message: more than a small screen holds.
function LongFields({ id }: Readonly<{ id: string }>) {
    return (
        <FieldGroup className="gap-4">
            {[
                ['name', 'Your name', 'Write the name the decision is known by.'],
                ['ground', 'Ground', 'Name the article or the decision this rests on.'],
                ['reference', 'Reference', 'Write the number of the case, as your organisation files it.'],
            ].map(([name, label, message]) => (
                <Field key={name} data-invalid>
                    <FieldLabel htmlFor={`${id}-${name}`}>{label}</FieldLabel>
                    <Input
                        id={`${id}-${name}`}
                        autoComplete="off"
                        aria-invalid
                        aria-describedby={`${id}-${name}-error`}
                    />
                    <FieldError id={`${id}-${name}-error`}>{message}</FieldError>
                </Field>
            ))}
        </FieldGroup>
    );
}

// A region that scrolls inside the sheet, as a console's own forms have, with the controls that keep a
// hidden input beside them.
function RegionFields() {
    const [method, setMethod] = useState('oauth');
    const [bound, setBound] = useState<readonly string[]>(['certificate']);
    const choices = [
        { value: 'oauth', title: 'OAuth 2.0 client credentials', description: 'A token for each call.' },
        { value: 'mutual', title: 'Mutual TLS', description: "The gateway's client certificate alone." },
        { value: 'basic', title: 'Basic authentication', description: 'A user and a password on each call.' },
        { value: 'none', title: 'None', description: 'The gateway does not sign in.' },
    ];
    const rules = ['certificate', 'audience', 'expiry', 'refresh', 'revocation', 'rotation'];
    return (
        <div data-testid="region" className="flex flex-1 flex-col gap-5 overflow-y-auto px-4">
            <ChoiceField legend="Method" name="region-method" choices={choices} value={method} onChange={setMethod} />
            {rules.map((rule) => (
                <SwitchField
                    key={rule}
                    label={`Check the ${rule}`}
                    description="Refuses an answer that fails the check."
                    name={`region-${rule}`}
                    checked={bound.includes(rule)}
                    onChange={(on) => setBound((was) => (on ? [...was, rule] : was.filter((one) => one !== rule)))}
                />
            ))}
        </div>
    );
}

/** A detail page: the header with actions and More, the logged line, page tabs, a masked identifier, a side sheet and a type-to-confirm dialog. */
export function DetailExample() {
    const [sheet, setSheet] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [restrict, setRestrict] = useState(false);
    const [reason, setReason] = useState('request');
    const { recent } = useFormat();
    // The long dialogs and the sheet with a region of its own open by the address (`dialog=erase`, `save`
    // or `region`), with no button on the page.
    const [long, setLong] = useState(new URLSearchParams(window.location.search).get('dialog'));
    // The tab the address names with `view` is the current one, so a phone can show one past the edge.
    const view = new URLSearchParams(window.location.search).get('view');
    const current = view === null ? '?page=detail' : `?page=detail&view=${view}`;
    return (
        <>
            <PageHeader
                title="Jordan Sample"
                avatar="JS"
                description={
                    <span className="flex flex-wrap items-center gap-2">
                        Born 1 Jan 1980 · Female · <code>0193f2a4-7c1e…</code>
                        <CopyButton text="0193f2a4-7c1e" label="Copy person id" iconOnly />
                    </span>
                }
                secondary={
                    <Button variant="outline" onClick={() => setSheet(true)}>
                        <GitMergeIcon aria-hidden="true" />
                        Merge into…
                    </Button>
                }
                more={[
                    { id: 'history', label: 'History', href: '?page=audit-trail' },
                    {
                        id: 'restrict',
                        label: 'Restrict access…',
                        icon: <LockIcon aria-hidden="true" />,
                        onSelect: () => setRestrict(true),
                    },
                    {
                        id: 'undo',
                        label: 'Undo latest merge…',
                        destructive: true,
                        icon: <Undo2Icon aria-hidden="true" />,
                        onSelect: () => setConfirm(true),
                    },
                ]}
            />
            <LoggedNote>Your view of this person is logged in the audit trail, with your name and the time.</LoggedNote>
            <PageTabs
                label="Person"
                tabs={[
                    { title: 'Identifiers', href: '?page=detail' },
                    { title: 'Records', href: '?page=list', count: 4 },
                    { title: 'History', href: '?page=audit-trail' },
                    { title: 'Links', href: '?page=detail&view=links', count: 2 },
                    { title: 'Merges', href: '?page=detail&view=merges' },
                    { title: 'Sources', href: '?page=detail&view=sources' },
                    { title: 'Consents', href: '?page=detail&view=consents' },
                    { title: 'Contact points', href: '?page=detail&view=contact-points' },
                    { title: 'Relationships', href: '?page=detail&view=relationships' },
                    { title: 'Notes', href: '?page=detail&view=notes' },
                    { title: 'Legal marks', href: '?page=detail&view=legal-marks' },
                    { title: 'Access log', href: '?page=detail&view=access-log' },
                    { title: 'Documents', href: '?page=detail&view=documents', count: 7 },
                    { title: 'Appointments', href: '?page=detail&view=appointments' },
                ].map((tab) => ({ ...tab, isActive: tab.href === current }))}
            />
            <div className="overflow-clip rounded-lg border">
                <Table>
                    <TableHeader className="bg-muted">
                        <TableRow>
                            <TableHead>Domain</TableHead>
                            <TableHead>Identifier</TableHead>
                            <TableHead>State</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {identifiers.map((identifier) => (
                            <TableRow key={identifier.domain}>
                                <TableCell>{identifier.domain}</TableCell>
                                <TableCell>
                                    <MaskedIdentifier
                                        last={identifier.last}
                                        label={identifier.domain}
                                        reveal={async () => identifier.full}
                                    />
                                </TableCell>
                                <TableCell>
                                    <StatusBadge tone="ok">{identifier.state}</StatusBadge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <Card>
                <CardHeader>
                    <h2 className="text-base font-medium">Latest changes</h2>
                </CardHeader>
                <CardContent>
                    <DefinitionList
                        items={[
                            { id: 'c1', label: recent('2026-12-20T12:58:00Z', now), value: 'Opened by Sam Example' },
                            {
                                id: 'c2',
                                label: recent('2026-12-19T09:12:00Z', now),
                                value: 'Merged 0193f2a3-d740… into this person',
                            },
                            {
                                id: 'c3',
                                label: recent('2026-12-12T08:30:00Z', now),
                                value: 'Hospital EHR sent a new version',
                            },
                        ]}
                    />
                </CardContent>
            </Card>
            <Sheet open={sheet} onOpenChange={setSheet}>
                <SheetContent>
                    <SheetHeader>
                        <SheetTitle>
                            Merge Jordan Sample-van der Voorbeeld into another person of the regional collaboration of
                            hospitals
                        </SheetTitle>
                        <SheetDescription>Pick the person this one merges into. The sources are told.</SheetDescription>
                    </SheetHeader>
                    <div className="px-4">
                        <LoggedNote />
                    </div>
                    <SheetFooter>
                        <Button
                            onClick={() => {
                                setSheet(false);
                                toast.success('Merge previewed', { description: 'Nothing changed yet.' });
                            }}
                        >
                            Preview merge
                        </Button>
                    </SheetFooter>
                </SheetContent>
            </Sheet>
            <ConfirmDialog
                open={confirm}
                onOpenChange={setConfirm}
                title="Undo the latest merge?"
                description="The two persons are separate again and every source is told. This cannot be undone."
                confirmLabel="Undo merge"
                destructive
                typeToConfirm="M-2207"
                typeToConfirmLabel="Type the number of the merge:"
                onConfirm={() => {
                    setConfirm(false);
                    toast.success('Merge M-2207 undone');
                }}
            >
                The undo is recorded in the audit trail.
            </ConfirmDialog>
            <ConfirmDialog
                open={restrict}
                onOpenChange={setRestrict}
                title="Restrict access to Jordan Sample?"
                description="Only the people you name keep reading the record."
                confirmLabel="Restrict access"
                onConfirm={() => {
                    setRestrict(false);
                    toast.success('Access restricted');
                }}
            >
                <FieldGroup className="gap-4">
                    <Field>
                        <FieldLabel id="restrict-reason-label">Reason</FieldLabel>
                        <Select
                            items={reasons}
                            value={reason}
                            onValueChange={(next: string | null) => next && setReason(next)}
                        >
                            <SelectTrigger className="w-full" aria-labelledby="restrict-reason-label">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {reasons.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="restrict-note">Note</FieldLabel>
                        <Input id="restrict-note" defaultValue="Asked at the desk" autoComplete="off" />
                    </Field>
                    <Field orientation="horizontal">
                        <Checkbox id="restrict-tell" defaultChecked />
                        <FieldLabel htmlFor="restrict-tell">Tell the person's care team</FieldLabel>
                    </Field>
                </FieldGroup>
            </ConfirmDialog>
            <ConfirmDialog
                open={long === 'erase'}
                onOpenChange={() => setLong(null)}
                title="Erase this entry of the access log?"
                description="The entry is erased for good and the erasure itself is logged. The person can no longer see who read the record on this day. This cannot be undone."
                confirmLabel="Erase the entry"
                destructive
                onConfirm={() => setLong(null)}
            >
                <LongFields id="erase" />
            </ConfirmDialog>
            <Sheet open={long === 'region'} onOpenChange={() => setLong(null)}>
                <SheetContent>
                    <form className="flex h-full flex-col" onSubmit={(event) => event.preventDefault()}>
                        <SheetHeader>
                            <SheetTitle>Credentials of laboratory-1</SheetTitle>
                            <SheetDescription>How the gateway signs in to this endpoint.</SheetDescription>
                        </SheetHeader>
                        <RegionFields />
                        <SheetFooter>
                            <Button type="submit">Save as revision</Button>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>
            <Dialog open={long === 'save'} onOpenChange={() => setLong(null)}>
                <DialogContent>
                    <form className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
                        <DialogHeader>
                            <DialogTitle>Save this query</DialogTitle>
                            <DialogDescription>Everyone who may query can run it by its name.</DialogDescription>
                        </DialogHeader>
                        <LongFields id="save" />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setLong(null)}>
                                Cancel
                            </Button>
                            <Button type="submit">Save the query</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
