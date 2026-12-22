// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { CircleAlertIcon, ClockIcon, LogOutIcon } from 'lucide-react';
import { useId, type ReactNode, type SyntheticEvent } from 'react';

import { AuthHeading, AuthLayout, type AuthLanguage, type AuthProduct, type AuthSize } from '@/components/auth-layout';
import { DemoAccountBlock, type DemoAccount } from '@/components/demo-account';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/i18n';

/** The basic form's values. */
export type SignInValues = { username: string; secret: string };

/** What every page without a signed-in user shares. */
type AuthPageProps = { product: AuthProduct; language: AuthLanguage; hint?: string; size?: AuthSize };

function text(value: FormDataEntryValue | null): string {
    return typeof value === 'string' ? value : '';
}

/** The provider a sign-in page offers: OpenID Connect through FerroSMART, its name and where it starts. */
export type SignInProvider = { name: string; href: string };

/** The basic form of a sign-in page: what it does with the values, its refusal and whether it is busy. */
export type BasicSignIn = { onSubmit: (values: SignInValues) => void; error?: string; processing?: boolean };

/** How a person can sign in: the provider, the basic form, or both, never neither. */
export type SignInMethods =
    | { provider: SignInProvider; basic?: BasicSignIn }
    | { provider?: undefined; basic: BasicSignIn };

/**
 * The sign-in page of shadcn's login-03 block: one provider button (OpenID Connect through
 * FerroSMART) and, where a product's configuration asks for it, the basic form below an "or". A
 * product configured with the basic form alone draws only the form, its button the primary one. A
 * sandbox passes `demoAccount`, drawn above the card with a copy button for each value.
 */
export function SignInPage({
    product,
    language,
    hint,
    size,
    organisation,
    provider,
    basic,
    demoAccount,
}: Readonly<
    AuthPageProps & {
        organisation: string;
        demoAccount?: DemoAccount;
    } & SignInMethods
>) {
    const t = useMessages();
    const id = useId();
    const submit = (event: SyntheticEvent<HTMLFormElement, SubmitEvent>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        basic?.onSubmit({ username: text(data.get('username')), secret: text(data.get('secret')) });
    };
    return (
        <AuthLayout
            product={product}
            language={language}
            hint={hint}
            size={size}
            above={demoAccount ? <DemoAccountBlock account={demoAccount} /> : undefined}
        >
            <AuthHeading title={t.auth.signInTitle} line={t.auth.accountLine(organisation)} />
            <FieldGroup>
                {provider ? (
                    <a href={provider.href} className={buttonVariants()}>
                        {t.auth.continueWith(provider.name)}
                    </a>
                ) : null}
                {basic ? (
                    <>
                        {provider ? (
                            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                                {t.auth.or}
                            </FieldSeparator>
                        ) : null}
                        <form onSubmit={submit} noValidate>
                            <FieldGroup>
                                <Field>
                                    <FieldLabel htmlFor={`${id}-username`}>{t.auth.username}</FieldLabel>
                                    <Input id={`${id}-username`} name="username" autoComplete="username" required />
                                </Field>
                                <Field data-invalid={basic.error ? true : undefined}>
                                    <FieldLabel htmlFor={`${id}-secret`}>{t.auth.secret}</FieldLabel>
                                    <Input
                                        id={`${id}-secret`}
                                        name="secret"
                                        type="password"
                                        autoComplete="current-password"
                                        required
                                        aria-invalid={basic.error ? true : undefined}
                                        aria-describedby={basic.error ? `${id}-error` : undefined}
                                    />
                                    {basic.error ? <FieldError id={`${id}-error`}>{basic.error}</FieldError> : null}
                                </Field>
                                <Button
                                    type="submit"
                                    variant={provider ? 'outline' : 'default'}
                                    disabled={basic.processing}
                                >
                                    {t.auth.submit}
                                </Button>
                            </FieldGroup>
                        </form>
                    </>
                ) : null}
            </FieldGroup>
        </AuthLayout>
    );
}

/** What a notice page without a signed-in user shows: why it is there and where to sign in. */
type NoticeProps = AuthPageProps & { line: string; signInHref: string };

function Notice({
    icon,
    title,
    product,
    language,
    hint,
    size,
    line,
    signInHref,
}: Readonly<NoticeProps & { icon: ReactNode; title: string }>) {
    const t = useMessages();
    return (
        <AuthLayout product={product} language={language} hint={hint} size={size}>
            <AuthHeading icon={icon} title={title} line={line} />
            <a href={signInHref} className={buttonVariants()}>
                {t.auth.signInAgain}
            </a>
        </AuthLayout>
    );
}

/** The page after sign-out: a confirmation, what was cleared, and "Sign in again". */
export function SignedOutPage(props: Readonly<NoticeProps>) {
    const t = useMessages();
    return <Notice {...props} icon={<LogOutIcon aria-hidden="true" />} title={t.auth.signedOutTitle} />;
}

/** The page a lapsed session lands on: why it ended, and "Sign in again". */
export function SessionExpiredPage(props: Readonly<NoticeProps>) {
    const t = useMessages();
    return <Notice {...props} icon={<ClockIcon aria-hidden="true" />} title={t.auth.sessionExpiredTitle} />;
}

/**
 * Why `ferrohealth-session` stopped a sign-in, one code for each of its `Stopped` reasons in their
 * order there.
 */
export const signInStops = [
    'not_configured',
    'no_sign_in_pending',
    'state_mismatch',
    'no_code',
    'no_launch',
    'untrusted_issuer',
    'rejected',
    'not_completed',
    'full',
    'store',
] as const;

/** A reason a sign-in stopped. */
export type SignInStop = (typeof signInStops)[number];

/**
 * The page of a sign-in that `ferrohealth-session` stopped: why, in the reader's language, and
 * "Try again" only where `retry` says a fresh sign-in may help (its `Stopped::retry`).
 */
export function SignInStoppedPage({
    product,
    language,
    hint,
    size,
    code,
    retry,
    signInHref,
}: Readonly<AuthPageProps & { code: SignInStop; retry: boolean; signInHref: string }>) {
    const t = useMessages();
    return (
        <AuthLayout product={product} language={language} hint={hint} size={size}>
            <AuthHeading
                icon={<CircleAlertIcon aria-hidden="true" />}
                title={t.auth.stoppedTitle}
                line={t.auth.stopped[code]}
            />
            {retry ? (
                <a href={signInHref} className={buttonVariants()}>
                    {t.auth.tryAgain}
                </a>
            ) : null}
        </AuthLayout>
    );
}
