// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { PlayIcon } from 'lucide-react';

import { CopyButton } from '@/components/copy-button';
import { PageHeader } from '@/components/page-header';
import { RunResult } from '@/components/run-result';
import type { Tone } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type Operation = {
    name: string;
    line: string;
    target: [string, string];
    code: [string, string];
    verdict: { tone: Tone; label: string };
    answer: [string, string][];
};

const operations: Operation[] = [
    {
        name: '$lookup',
        line: 'Read a code: its display, names and properties.',
        target: ['Code system', 'SNOMED CT'],
        code: ['Code', '44054006'],
        verdict: { tone: 'ok', label: 'Found' },
        answer: [
            ['Display', 'Type 2 diabetes mellitus'],
            ['Version', 'NL 2026-09-30'],
            ['Inactive', 'false'],
            ['Parent', '73211009 Diabetes mellitus'],
            ['Designations', '4, in en, nl and de'],
        ],
    },
    {
        name: '$validate-code',
        line: 'Check that a code belongs to a code system or a value set.',
        target: ['Value set', 'Diabetes diagnoses, v4'],
        code: ['Code', '11687002'],
        verdict: { tone: 'bad', label: 'Not in the value set' },
        answer: [
            ['Result', 'false'],
            ['Message', '11687002 is excluded by exclude 1'],
            ['Display', 'Gestational diabetes'],
            ['Code system', 'SNOMED CT, NL 2026-09-30'],
        ],
    },
    {
        name: '$subsumes',
        line: 'Say how two codes of one code system relate.',
        target: ['Code system', 'SNOMED CT'],
        code: ['Code A', '44054006'],
        verdict: { tone: 'info', label: 'Subsumed by' },
        answer: [
            ['Outcome', 'subsumed-by'],
            ['Code A', '44054006 Type 2 diabetes mellitus'],
            ['Code B', '73211009 Diabetes mellitus'],
            ['Version', 'NL 2026-09-30'],
        ],
    },
    {
        name: '$expand',
        line: 'List the codes a value set holds, a page at a time.',
        target: ['Value set', 'Diabetes diagnoses, v4'],
        code: ['Filter', 'type 2'],
        verdict: { tone: 'ok', label: '12 codes' },
        answer: [
            ['Total', '12'],
            ['Offset', '0'],
            ['Count', '25'],
            ['Used version', 'SNOMED CT NL 2026-09-30'],
            ['Timestamp', '18 Dec 2026, 09:41'],
        ],
    },
];

function parameters(operation: Operation): string {
    return JSON.stringify(
        {
            resourceType: 'Parameters',
            parameter: operation.answer.map(([name, value]) => ({
                name: name.toLowerCase().replaceAll(' ', '-'),
                valueString: value,
            })),
        },
        null,
        2,
    );
}

function Run({ operation }: Readonly<{ operation: Operation }>) {
    const [target, targetValue] = operation.target;
    const [code, codeValue] = operation.code;
    const request = `GET /fhir/${target === 'Value set' ? 'ValueSet' : 'CodeSystem'}/${operation.name}?code=${codeValue}`;
    return (
        <div className="flex flex-wrap gap-6">
            <form className="flex min-w-0 flex-[2_1_280px] flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
                <p className="text-muted-foreground">{operation.line}</p>
                <FieldGroup>
                    <Field>
                        <FieldLabel htmlFor={`${operation.name}-target`}>{target}</FieldLabel>
                        <Input id={`${operation.name}-target`} defaultValue={targetValue} />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor={`${operation.name}-code`}>{code}</FieldLabel>
                        <Input id={`${operation.name}-code`} defaultValue={codeValue} />
                    </Field>
                </FieldGroup>
                <Button type="submit" className="self-start">
                    <PlayIcon aria-hidden="true" />
                    Run {operation.name}
                </Button>
            </form>
            <div className="min-w-0 flex-[3_1_440px]">
                <RunResult
                    title="Result"
                    verdict={operation.verdict}
                    meta="200 OK · 4 ms"
                    rows={operation.answer.map(([label, value]) => ({ id: label, label, value }))}
                    request={request}
                    copyLabel="Copy request"
                    json={parameters(operation)}
                    jsonLabel="Parameters JSON"
                />
            </div>
        </div>
    );
}

/** A run page: an operation's parameters beside its result, with Copy request and the JSON. */
export function OperationExample() {
    return (
        <>
            <PageHeader
                title="Operations"
                description="Run a FHIR terminology operation."
                secondary={<CopyButton text="https://tx.example.org/r4" label="Copy the server's address" iconOnly />}
            />
            <Tabs defaultValue="$validate-code" className="gap-6">
                <TabsList>
                    {operations.map((operation) => (
                        <TabsTrigger key={operation.name} value={operation.name}>
                            {operation.name}
                        </TabsTrigger>
                    ))}
                </TabsList>
                {operations.map((operation) => (
                    <TabsContent key={operation.name} value={operation.name}>
                        <Run operation={operation} />
                    </TabsContent>
                ))}
            </Tabs>
        </>
    );
}
