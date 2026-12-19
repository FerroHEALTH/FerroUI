// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState } from 'react';

import { DefinitionList } from '@/components/definition-list';
import { PageHeader } from '@/components/page-header';
import { TreeNav, type TreeRow } from '@/components/tree-nav';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

type Concept = { id: string; label: string; count?: number; children?: Concept[] };

const hierarchy: Concept = {
    id: '404684003',
    label: 'Clinical finding',
    children: [
        {
            id: '362969004',
            label: 'Disorder of endocrine system',
            children: [
                {
                    id: '73211009',
                    label: 'Diabetes mellitus',
                    count: 5,
                    children: [
                        { id: '46635009', label: 'Type 1 diabetes mellitus', count: 14, children: [] },
                        { id: '44054006', label: 'Type 2 diabetes mellitus', count: 38, children: [] },
                        { id: '11687002', label: 'Gestational diabetes', count: 4, children: [] },
                        { id: '1', label: 'Diabetes mellitus in remission', count: 2, children: [] },
                    ],
                },
            ],
        },
        { id: '14304000', label: 'Disorder of thyroid gland', count: 61, children: [] },
    ],
};

// The gallery opens the nodes in memory; a console asks its server for the rows instead.
function visible(concept: Concept, open: ReadonlySet<string>, depth = 0): TreeRow[] {
    const node = concept.children !== undefined && concept.children.length > 0;
    const row: TreeRow = {
        id: concept.id,
        label: concept.label,
        href: `?page=tree&concept=${concept.id}`,
        depth,
        open: node || concept.count ? open.has(concept.id) : undefined,
        current: concept.id === '73211009',
        count: concept.count,
    };
    if (!open.has(concept.id)) return [row];
    return [row, ...(concept.children ?? []).flatMap((child) => visible(child, open, depth + 1))];
}

/** A concept page: the hierarchy as a tree of links beside the concept's details. */
export function TreeExample() {
    const [open, setOpen] = useState<ReadonlySet<string>>(new Set(['404684003', '362969004', '73211009']));
    const toggle = (id: string) =>
        setOpen((now) => {
            const next = new Set(now);
            if (!next.delete(id)) next.add(id);
            return next;
        });
    return (
        <>
            <PageHeader title="Diabetes mellitus" description="SNOMED CT 73211009 · active" />
            <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
                <Card>
                    <CardHeader>
                        <h2 className="text-base font-medium">Hierarchy</h2>
                    </CardHeader>
                    <CardContent className="px-3">
                        <TreeNav label="Hierarchy" rows={visible(hierarchy, open)} onToggle={toggle} />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <h2 className="text-base font-medium">Concept</h2>
                    </CardHeader>
                    <CardContent>
                        <DefinitionList
                            items={[
                                { id: 'fsn', label: 'Fully specified name', value: 'Diabetes mellitus (disorder)' },
                                { id: 'code', label: 'Code', value: '73211009' },
                                { id: 'children', label: 'Children', value: '5' },
                            ]}
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
