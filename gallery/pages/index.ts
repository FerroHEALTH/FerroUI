// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ComponentType } from 'react';

import type { Crumb } from '@/components/app-shell';

import type { Brand } from '../brands';
import type { Slug } from './slugs';

import { HelpExample, PreferencesExample } from './account';
import {
    ConsentExample,
    SessionExpiredExample,
    SignedOutExample,
    SignInBasicExample,
    SignInDemoExample,
    SignInExample,
    SignInStoppedExample,
} from './auth';
import { ConnectedAppsExample } from './connected-apps';
import { CredentialsExample } from './credentials';
import { DetailExample } from './detail';
import { ExecutionsExample } from './executions';
import { FailuresExample } from './failures';
import {
    FlowColumnsExample,
    FlowExecutionExample,
    FlowHubExample,
    FlowMappingExample,
    FlowPipelineExample,
    FlowPlanExample,
} from './flow';
import { FormExample } from './form';
import { HeaderExample } from './header';
import { ImportExample } from './import';
import { JsonExample } from './json';
import { ListExample } from './list';
import { NodeExample } from './node';
import { OperationExample } from './operation';
import { OverviewExample } from './overview';
import { PatientsExample } from './patients';
import { RevisionsExample } from './revisions';
import { RecordExample } from './record';
import { ReleaseExample } from './release';
import { ResultsExample } from './results';
import { RunExample } from './run';
import {
    EmptyExample,
    ForbiddenExample,
    ForbiddenFactsExample,
    LoadingExample,
    NotFoundExample,
    StatesExample,
    UnavailableExample,
} from './states';
import { AuditTrailExample, SettingsExample } from './system';
import { TreeExample } from './tree';

/**
 * One gallery page: its address, its title, its breadcrumb, and whether it sits in the console
 * frame (`shell`), stands alone as a page without a signed-in user (`auth`), or stands alone as a
 * page a signed-in person reaches outside a console (`open`).
 */
export type GalleryPage = {
    slug: Slug;
    title: string;
    frame: 'shell' | 'auth' | 'open';
    crumbs: Crumb[];
    Page: ComponentType<{ brand?: Brand }>;
};

const home = { title: 'Overview', href: '?page=overview' };

/** The gallery's pages, one per address of `slugs`, in the same order. */
export const pages: GalleryPage[] = [
    {
        slug: 'audit-trail',
        title: 'Audit trail',
        frame: 'shell',
        crumbs: [{ title: 'Audit trail' }],
        Page: AuditTrailExample,
    },
    { slug: 'connected-apps', title: 'Connected apps', frame: 'open', crumbs: [], Page: ConnectedAppsExample },
    { slug: 'consent', title: 'Consent', frame: 'auth', crumbs: [], Page: ConsentExample },
    {
        slug: 'credentials',
        title: 'Credentials',
        frame: 'shell',
        crumbs: [{ title: 'Organisations', href: '?page=list' }, { title: 'Northside GP' }],
        Page: CredentialsExample,
    },
    {
        slug: 'detail',
        title: 'Detail page',
        frame: 'shell',
        crumbs: [{ title: 'Persons', href: '?page=list' }, { title: 'Jordan Sample' }],
        Page: DetailExample,
    },
    { slug: 'empty', title: 'Empty', frame: 'shell', crumbs: [{ title: 'Overview' }], Page: EmptyExample },
    {
        slug: 'executions',
        title: 'Executions',
        frame: 'shell',
        crumbs: [{ title: 'Executions' }],
        Page: ExecutionsExample,
    },
    { slug: 'failures', title: 'Failures', frame: 'shell', crumbs: [{ title: 'Failures' }], Page: FailuresExample },
    {
        slug: 'flow-columns',
        title: 'Flow: columns',
        frame: 'shell',
        crumbs: [{ title: 'Topology' }],
        Page: FlowColumnsExample,
    },
    {
        slug: 'flow-execution',
        title: 'Flow: execution',
        frame: 'shell',
        crumbs: [{ title: 'Executions', href: '?page=list' }, { title: 'Sepsis screening, execution 1' }],
        Page: FlowExecutionExample,
    },
    { slug: 'flow-hub', title: 'Flow: hub', frame: 'shell', crumbs: [{ title: 'Federation' }], Page: FlowHubExample },
    {
        slug: 'flow-mapping',
        title: 'Flow: concept map',
        frame: 'shell',
        crumbs: [{ title: 'Concept maps', href: '?page=list' }, { title: 'ICPC-2 to SNOMED CT' }],
        Page: FlowMappingExample,
    },
    {
        slug: 'flow-pipeline',
        title: 'Flow: pipeline',
        frame: 'shell',
        crumbs: [{ title: 'Mappings', href: '?page=list' }, { title: 'Admissions feed' }],
        Page: FlowPipelineExample,
    },
    {
        slug: 'flow-plan',
        title: 'Flow: work plan',
        frame: 'shell',
        crumbs: [{ title: 'Work plans', href: '?page=list' }, { title: 'Sepsis screening' }],
        Page: FlowPlanExample,
    },
    {
        slug: 'forbidden',
        title: 'No access (403)',
        frame: 'shell',
        crumbs: [home, { title: 'No access' }],
        Page: ForbiddenExample,
    },
    {
        slug: 'forbidden-facts',
        title: 'No access (403) with its facts',
        frame: 'shell',
        crumbs: [home, { title: 'No access' }],
        Page: ForbiddenFactsExample,
    },
    {
        slug: 'form',
        title: 'Form',
        frame: 'shell',
        crumbs: [{ title: 'Domains', href: '?page=list' }, { title: 'New identifier domain' }],
        Page: FormExample,
    },
    {
        slug: 'header',
        title: 'A long page header',
        frame: 'shell',
        crumbs: [{ title: 'Domains', href: '?page=list' }, { title: 'New identifier domain' }],
        Page: HeaderExample,
    },
    { slug: 'help', title: 'Help', frame: 'shell', crumbs: [{ title: 'Help' }], Page: HelpExample },
    {
        slug: 'import',
        title: 'Import',
        frame: 'shell',
        crumbs: [{ title: 'Releases' }],
        Page: ImportExample,
    },
    {
        slug: 'json',
        title: 'JSON',
        frame: 'shell',
        crumbs: [{ title: 'Concept maps', href: '?page=list' }, { title: 'ICPC-2 to SNOMED CT' }],
        Page: JsonExample,
    },
    { slug: 'list', title: 'List page', frame: 'shell', crumbs: [{ title: 'Persons' }], Page: ListExample },
    { slug: 'loading', title: 'Loading', frame: 'shell', crumbs: [{ title: 'Review queue' }], Page: LoadingExample },
    {
        slug: 'node',
        title: 'Node',
        frame: 'shell',
        crumbs: [{ title: 'Nodes', href: '?page=list' }, { title: 'eastgate-ehr-1' }],
        Page: NodeExample,
    },
    {
        slug: 'not-found',
        title: 'Not found (404)',
        frame: 'shell',
        crumbs: [home, { title: 'Not found' }],
        Page: NotFoundExample,
    },
    {
        slug: 'operation',
        title: 'Operation',
        frame: 'shell',
        crumbs: [{ title: 'Operations' }, { title: '$validate-code' }],
        Page: OperationExample,
    },
    { slug: 'overview', title: 'Overview', frame: 'shell', crumbs: [{ title: 'Overview' }], Page: OverviewExample },
    {
        slug: 'patients',
        title: 'Table with real-size content',
        frame: 'shell',
        crumbs: [{ title: 'Patients' }],
        Page: PatientsExample,
    },
    {
        slug: 'preferences',
        title: 'Preferences',
        frame: 'shell',
        crumbs: [{ title: 'Preferences' }],
        Page: PreferencesExample,
    },
    {
        slug: 'record',
        title: 'Record with thirteen views',
        frame: 'shell',
        crumbs: [{ title: 'Patients', href: '?page=patients' }, { title: 'Jordan Sample' }],
        Page: RecordExample,
    },
    {
        slug: 'release',
        title: 'Release',
        frame: 'shell',
        crumbs: [{ title: 'Releases', href: '?page=import' }, { title: 'Release' }],
        Page: ReleaseExample,
    },
    {
        slug: 'results',
        title: 'Results',
        frame: 'shell',
        crumbs: [
            { title: 'Records', href: '?page=list' },
            { title: 'Jordan Sample', href: '?page=detail' },
            { title: 'Results' },
        ],
        Page: ResultsExample,
    },
    {
        slug: 'revisions',
        title: 'Table with a narrow first column',
        frame: 'shell',
        crumbs: [{ title: 'Revisions' }],
        Page: RevisionsExample,
    },
    {
        slug: 'run',
        title: 'Run',
        frame: 'shell',
        crumbs: [{ title: 'Sync runs', href: '?page=list' }, { title: '18 Dec 2026, 09:12' }],
        Page: RunExample,
    },
    { slug: 'session-expired', title: 'Session expired', frame: 'auth', crumbs: [], Page: SessionExpiredExample },
    { slug: 'settings', title: 'Settings', frame: 'shell', crumbs: [{ title: 'Settings' }], Page: SettingsExample },
    { slug: 'sign-in', title: 'Sign in', frame: 'auth', crumbs: [], Page: SignInExample },
    {
        slug: 'sign-in-basic',
        title: 'Sign in with the basic form',
        frame: 'auth',
        crumbs: [],
        Page: SignInBasicExample,
    },
    {
        slug: 'sign-in-demo',
        title: 'Sign in to a sandbox',
        frame: 'auth',
        crumbs: [],
        Page: SignInDemoExample,
    },
    {
        slug: 'sign-in-stopped',
        title: 'Sign-in stopped',
        frame: 'auth',
        crumbs: [],
        Page: SignInStoppedExample,
    },
    { slug: 'signed-out', title: 'Signed out', frame: 'auth', crumbs: [], Page: SignedOutExample },
    {
        slug: 'states',
        title: 'Status badges and inline errors',
        frame: 'shell',
        crumbs: [{ title: 'States' }],
        Page: StatesExample,
    },
    {
        slug: 'tree',
        title: 'Tree',
        frame: 'shell',
        crumbs: [{ title: 'Concepts', href: '?page=list' }, { title: 'Diabetes mellitus' }],
        Page: TreeExample,
    },
    {
        slug: 'unavailable',
        title: 'Unavailable (503)',
        frame: 'shell',
        crumbs: [home, { title: 'Unavailable' }],
        Page: UnavailableExample,
    },
];
