// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ArrowRightLeftIcon } from 'lucide-react';

import { JsonBlock } from '@/components/json-block';
import { PageHeader } from '@/components/page-header';
import { PageTabs } from '@/components/page-tabs';
import { Button } from '@/components/ui/button';

const conceptMap = JSON.stringify(
    {
        resourceType: 'ConceptMap',
        id: 'icpc2-sct',
        url: 'https://acme.example/fhir/ConceptMap/icpc2-sct',
        version: '3',
        name: 'Icpc2ToSnomedCt',
        title: 'ICPC-2 to SNOMED CT',
        status: 'active',
        // One line wider than the screen, so the page shows it scrolling inside the block.
        description:
            'Maps the ICPC-2 rubrics the general practices of the region record to SNOMED CT, so that a problem list written in one practice reads the same in the hospital. The terminology team reviews every mapping twice a year, and a rubric with no match in SNOMED CT keeps its ICPC-2 code beside the text the practice wrote.',
        publisher: 'Acme Hospital, terminology team',
        sourceScopeUri: 'http://hl7.org/fhir/sid/icpc-2',
        targetScopeUri: 'http://snomed.info/sct?fhir_vs=ecl/<404684003',
        group: [
            {
                source: 'http://hl7.org/fhir/sid/icpc-2',
                target: 'http://snomed.info/sct',
                element: [
                    {
                        code: 'T90',
                        display: 'Diabetes non-insulin dependent',
                        target: [{ code: '44054006', display: 'Type 2 diabetes mellitus', relationship: 'equivalent' }],
                    },
                    {
                        code: 'K86',
                        display: 'Hypertension uncomplicated',
                        target: [
                            { code: '38341003', relationship: 'source-is-narrower-than-target' },
                            { code: '59621000', relationship: 'source-is-broader-than-target' },
                        ],
                    },
                ],
                unmapped: { mode: 'fixed', code: 'no-match' },
            },
        ],
    },
    null,
    2,
);

/** A record's JSON tab: the resource as text in a block that scrolls, with Copy. */
export function JsonExample() {
    return (
        <>
            <PageHeader
                title="ICPC-2 to SNOMED CT"
                description="Version 3 · 1,204 mappings in 1 group · stored here"
                secondary={
                    <Button variant="outline">
                        <ArrowRightLeftIcon aria-hidden="true" />
                        Translate
                    </Button>
                }
                primary={<Button>Edit mappings</Button>}
            />
            <PageTabs
                label="Concept map"
                tabs={[
                    { title: 'Mappings', href: '?page=list' },
                    { title: 'Graph', href: '?page=flow-hub' },
                    { title: 'JSON', href: '?page=json', isActive: true },
                ]}
            />
            <JsonBlock label="Concept map JSON" text={conceptMap} />
        </>
    );
}
