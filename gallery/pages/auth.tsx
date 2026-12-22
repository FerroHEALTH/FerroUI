// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useState } from 'react';

import { AuthLayout } from '@/components/auth-layout';
import { SessionExpiredPage, SignedOutPage, SignInPage, SignInStoppedPage } from '@/components/auth-pages';
import { Stepper } from '@/components/stepper';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';

import { defaultBrand, type Brand } from '../brands';
import { galleryProduct, useAuthLanguage } from '../frame';

const hint = 'Access is logged. Only staff with a steward role can sign in.';

/** The sign-in page with its provider button. */
export function SignInExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <SignInPage
            product={galleryProduct(brand)}
            organisation="Acme Hospital"
            provider={{ name: 'FerroSMART', href: '?page=overview' }}
            hint={hint}
            language={useAuthLanguage()}
        />
    );
}

/** The sign-in page of a product configured with the basic form alone, without a provider. */
export function SignInBasicExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    const [error, setError] = useState<string>();
    return (
        <SignInPage
            product={galleryProduct(brand)}
            organisation="Acme Hospital"
            basic={{ onSubmit: () => setError('Wrong username or password'), error }}
            hint={hint}
            language={useAuthLanguage()}
        />
    );
}

/** The sign-in page of a public sandbox, with the demo account to sign in with. */
export function SignInDemoExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <SignInPage
            product={galleryProduct(brand)}
            organisation="Acme Hospital"
            basic={{ onSubmit: () => undefined }}
            demoAccount={{
                username: 'demo.nurse',
                secret: 'invented-words-only',
                note: 'Every patient here is invented. The sandbox starts afresh each night.',
                links: [
                    { label: 'About the sandbox', href: '?page=help' },
                    { label: 'Documentation', href: '?page=tree' },
                ],
            }}
            language={useAuthLanguage()}
        />
    );
}

/** The page after sign-out. */
export function SignedOutExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <SignedOutPage
            product={galleryProduct(brand)}
            line="Your session has ended on this browser. Revealed identifiers are cleared from the screen."
            signInHref="?page=sign-in"
            hint="Close the browser if others use this computer."
            language={useAuthLanguage()}
        />
    );
}

/** The page a lapsed session lands on. */
export function SessionExpiredExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <SessionExpiredPage
            product={galleryProduct(brand)}
            line="You were signed out after 30 minutes without activity. Sign in to continue where you were."
            signInHref="?page=sign-in"
            hint={hint}
            language={useAuthLanguage()}
        />
    );
}

/** A sign-in the provider could not complete, with "Try again". */
export function SignInStoppedExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    return (
        <SignInStoppedPage
            product={galleryProduct(brand)}
            code="not_completed"
            retry
            signInHref="?page=sign-in"
            hint={hint}
            language={useAuthLanguage()}
        />
    );
}

const scopes = [
    { id: 'observations', title: 'Measurements and test results', line: 'Vital signs, lab values and scores' },
    { id: 'conditions', title: 'Health problems and diagnoses', line: 'Active and past conditions' },
    { id: 'medicines', title: 'Medicines', line: 'Prescriptions and medicines given' },
    { id: 'care-plans', title: 'Care plans', line: 'Tasks and goals on the ward, read and change' },
];

/** A console's own page without a signed-in user at the `lg` width: an app asks for access. */
export function ConsentExample({ brand = defaultBrand }: Readonly<{ brand?: Brand }>) {
    const [off, setOff] = useState<ReadonlySet<string>>(new Set());
    const given = scopes.length - off.size;
    const flip = (id: string, checked: boolean) =>
        setOff((now) => {
            const next = new Set(now);
            if (checked) next.delete(id);
            else next.add(id);
            return next;
        });
    return (
        <AuthLayout
            product={galleryProduct(brand)}
            hint="We log every access in the patient's audit trail."
            language={useAuthLanguage()}
            size="lg"
            above={
                <Stepper
                    label="Steps"
                    orientation="horizontal"
                    steps={[
                        { id: 'patient', title: 'Patient', state: 'done' },
                        { id: 'encounter', title: 'Encounter', state: 'done' },
                        { id: 'allow', title: 'Allow', state: 'current' },
                    ]}
                />
            }
        >
            <div className="flex flex-col gap-1">
                <h1 className="text-lg font-semibold">Allow Ward Board to use your data?</h1>
                <p className="text-sm text-muted-foreground">Signed in as Sam Example · Acme Hospital</p>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2.5">
                <div className="flex min-w-0 flex-col">
                    <span className="font-medium">Jordan Sample</span>
                    <span className="text-xs text-muted-foreground">female · born 12 Mar 1958 · Ward 4B</span>
                </div>
                <a href="?page=consent" className="ml-auto text-sm font-medium text-link">
                    Change
                </a>
            </div>
            <FieldSet>
                <FieldLegend variant="label">Access to the patient's data</FieldLegend>
                <FieldDescription>Untick what you do not want to give.</FieldDescription>
                <FieldGroup className="gap-4">
                    {scopes.map((scope) => (
                        <Field key={scope.id} orientation="horizontal">
                            <Checkbox
                                id={`consent-${scope.id}`}
                                checked={!off.has(scope.id)}
                                onCheckedChange={(checked) => flip(scope.id, checked)}
                            />
                            <FieldContent>
                                <FieldLabel htmlFor={`consent-${scope.id}`}>{scope.title}</FieldLabel>
                                <FieldDescription>{scope.line}</FieldDescription>
                            </FieldContent>
                        </Field>
                    ))}
                </FieldGroup>
            </FieldSet>
            <div className="flex gap-2">
                <Button variant="outline" className="flex-1">
                    Deny
                </Button>
                <Button className="flex-1">
                    {given === scopes.length ? 'Allow' : `Allow ${given} of ${scopes.length}`}
                </Button>
            </div>
        </AuthLayout>
    );
}
