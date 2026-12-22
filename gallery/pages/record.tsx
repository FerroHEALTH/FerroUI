// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { DefinitionList } from '@/components/definition-list';
import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const views = [
    'Summary',
    'Compositions',
    'Problems',
    'Medication',
    'Results',
    'Directory',
    'Status',
    'Contributions',
    'Tags',
    'Care',
    'Access',
    'Legal marks',
    'Access log',
];

/** A patient record with thirteen views, each a page of its own, on one row of a desktop. */
export function RecordExample() {
    return (
        <>
            <PageHeader title="Jordan Sample" description="Born 1 Jan 1980 · Female" />
            <PageTabs
                label="Record"
                tabs={views.map((title, index) => ({
                    title,
                    href: index === 0 ? '?page=record' : `?page=record&view=${title.toLowerCase().replace(' ', '-')}`,
                    isActive: index === 0,
                }))}
            />
            <Card>
                <CardHeader>
                    <CardTitle>Record</CardTitle>
                </CardHeader>
                <CardContent>
                    <DefinitionList
                        items={[
                            { id: 'created', label: 'Created', value: '2 Oct 2026, 10:00' },
                            { id: 'compositions', label: 'Compositions', value: '12' },
                            { id: 'status', label: 'Status', value: 'Queryable and modifiable' },
                        ]}
                    />
                </CardContent>
            </Card>
        </>
    );
}
