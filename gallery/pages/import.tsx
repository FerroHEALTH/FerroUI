// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState, type FormEvent } from 'react';

import { FileDropzone } from '@/components/file-dropzone';
import { ChoiceField } from '@/components/form-fields';
import { AppLink } from '@/components/link';
import { PageHeader } from '@/components/page-header';
import { StatusBadge, type Tone } from '@/components/status-badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const releases: { name: string; system: string; built: string; size: string; state: [Tone, string] }[] = [
    { name: 'LOINC 2.82', system: 'LOINC', built: 'Now', size: '612 MB', state: ['info', 'Building'] },
    { name: 'NL edition 2026-11-30', system: 'SNOMED CT', built: '17 Dec', size: '3.1 GB', state: ['warn', 'Staged'] },
    { name: 'G-Standaard 2026-12', system: 'G-Standaard', built: '1 Dec', size: '220 MB', state: ['bad', 'Failed'] },
    { name: 'NL edition 2026-09-30', system: 'SNOMED CT', built: '2 Oct', size: '3.0 GB', state: ['ok', 'Served'] },
    { name: 'LOINC 2.81', system: 'LOINC', built: '12 Aug', size: '410 MB', state: ['ok', 'Served'] },
];

/** The releases of a terminology server and the import of a new one in a side sheet, after TERM-ImportSheet. */
export function ImportExample() {
    const [open, setOpen] = useState(false);
    const [lane, setLane] = useState('rf2');
    const [when, setWhen] = useState('stage');
    const [file, setFile] = useState<File | null>(null);
    const [refused, setRefused] = useState(false);
    // The share of the file sent so far; the gallery holds it still so the capture is the same each run.
    const [sent, setSent] = useState<number | null>(null);
    const submit = (event: FormEvent) => {
        event.preventDefault();
        setRefused(file === null);
        if (file === null) return;
        setSent(42);
    };
    return (
        <>
            <PageHeader
                title="Releases"
                description="Code system releases built into indexes on this server."
                secondary={
                    <AppLink href="?page=run" className={buttonVariants({ variant: 'outline' })}>
                        Sync runs
                    </AppLink>
                }
                primary={<Button onClick={() => setOpen(true)}>Import a release</Button>}
            />
            <div className="overflow-x-auto rounded-lg border">
                <Table>
                    <TableHeader className="bg-muted">
                        <TableRow>
                            <TableHead>Release</TableHead>
                            <TableHead phone="under">Code system</TableHead>
                            <TableHead phone="under">Built</TableHead>
                            <TableHead phone="hide" className="text-right">
                                Size
                            </TableHead>
                            <TableHead>State</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {releases.map((release) => (
                            <TableRow key={release.name}>
                                <TableCell
                                    className="font-medium"
                                    under={[
                                        { label: 'Code system', value: release.system },
                                        { label: 'Built', value: release.built },
                                    ]}
                                >
                                    {release.name}
                                </TableCell>
                                <TableCell phone="under" className="text-muted-foreground">
                                    {release.system}
                                </TableCell>
                                <TableCell phone="under" className="text-muted-foreground">
                                    {release.built}
                                </TableCell>
                                <TableCell phone="hide" className="text-right tabular-nums">
                                    {release.size}
                                </TableCell>
                                <TableCell>
                                    <StatusBadge tone={release.state[0]}>{release.state[1]}</StatusBadge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent size="md" className="overflow-y-auto">
                    <form onSubmit={submit} className="flex min-h-full flex-col" noValidate>
                        <SheetHeader>
                            <SheetTitle>Import a release</SheetTitle>
                            <SheetDescription>
                                The build runs on the server. Readers keep the current release until it is served.
                            </SheetDescription>
                        </SheetHeader>
                        <div className="flex flex-col gap-6 px-4">
                            <ChoiceField
                                legend="Kind of file"
                                name="lane"
                                value={lane}
                                onChange={setLane}
                                choices={[
                                    {
                                        value: 'rf2',
                                        title: 'Release archive',
                                        description: 'SNOMED CT RF2, LOINC or ICD.',
                                    },
                                    { value: 'fhir', title: 'FHIR resources', description: 'NDJSON, one per line.' },
                                ]}
                            />
                            <FileDropzone
                                label="Release file"
                                description={
                                    lane === 'fhir'
                                        ? 'FHIR resources as NDJSON, one per line.'
                                        : 'SNOMED CT RF2 snapshot, LOINC, ICD-10, ICD-11, ATC or G-Standaard.'
                                }
                                accept={lane === 'fhir' ? '.ndjson,.json' : '.zip,application/zip'}
                                name="file"
                                file={file}
                                onChange={(next) => {
                                    setFile(next);
                                    setRefused(false);
                                    setSent(null);
                                }}
                                error={refused ? 'Choose the release file.' : undefined}
                            />
                            <Field>
                                <FieldLabel htmlFor="import-sha256">Expected sha256</FieldLabel>
                                <Input
                                    id="import-sha256"
                                    className="font-mono"
                                    spellCheck={false}
                                    autoComplete="off"
                                    defaultValue="9f2c8e41ab"
                                />
                                <FieldDescription>From the publisher, to check the download.</FieldDescription>
                            </Field>
                            <ChoiceField
                                legend="When the build is ready"
                                name="when"
                                value={when}
                                onChange={setWhen}
                                choices={[
                                    { value: 'stage', title: 'Stage it', description: 'You activate it.' },
                                    { value: 'serve', title: 'Serve it right away' },
                                ]}
                            />
                        </div>
                        <SheetFooter className="mt-auto gap-4">
                            {sent !== null && file !== null ? (
                                <Progress value={sent}>
                                    <ProgressLabel>Uploading {file.name}</ProgressLabel>
                                    <ProgressValue />
                                </Progress>
                            ) : null}
                            <div className="flex flex-row items-center gap-2">
                                <Button type="submit" disabled={sent !== null}>
                                    Start build
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </SheetFooter>
                    </form>
                </SheetContent>
            </Sheet>
        </>
    );
}
