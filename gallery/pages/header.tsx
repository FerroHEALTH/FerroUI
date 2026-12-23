// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { PageHeader } from '@/components/page-header';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';

/** The longest head a console draws: a long title and line, a primary, three secondary buttons and a More menu. */
export function HeaderExample() {
    return (
        <PageHeader
            title="Laboratory test result report for the regional collaboration of hospitals"
            description="An operational template of 214 nodes on 31 archetypes, stored on 18 December 2026 by the clinical models group and used by 12,480 compositions."
            primary={<Button>New composition</Button>}
            secondary={
                <>
                    <Button variant="outline">Example composition</Button>
                    <Button variant="outline">Download OPT</Button>
                    <Button variant="outline">Compare versions</Button>
                </>
            }
            more={[
                { id: 'history', label: 'History', href: '?page=audit-trail' },
                { id: 'delete', label: 'Delete…', destructive: true, onSelect: () => undefined },
            ]}
        >
            <StatusBadge tone="ok">In use</StatusBadge>
            <StatusBadge tone="warn" className="h-auto text-left whitespace-normal">
                A later version of this template waits for the approval of a second reviewer in the regional
                collaboration
            </StatusBadge>
        </PageHeader>
    );
}
