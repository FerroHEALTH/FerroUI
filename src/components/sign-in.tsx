// SPDX-FileCopyrightText: shadcn
// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: MIT AND BUSL-1.1

import { LogInIcon } from 'lucide-react';
import { useId, type FormEvent, type ReactNode } from 'react';

import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMessages } from '@/i18n';

/** The basic form's values. */
export type SignInValues = { username: string; password: string };

/**
 * The sign-in card of shadcn's login-03 block: one provider button (OpenID Connect through
 * FerroSMART) and, where a product's configuration asks for it, the basic form below an "or".
 */
export function SignIn({
    product,
    provider,
    basic,
}: {
    product: { name: string; logo: ReactNode };
    provider: { name: string; href: string };
    basic?: { onSubmit: (values: SignInValues) => void; error?: string; processing?: boolean };
}) {
    const t = useMessages();
    const id = useId();
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        basic?.onSubmit({ username: String(data.get('username') ?? ''), password: String(data.get('password') ?? '') });
    };
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
            <div className="flex w-full max-w-sm flex-col gap-6">
                <div className="flex items-center gap-2 self-center font-medium">
                    <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        {product.logo}
                    </div>
                    {product.name}
                </div>
                <Card>
                    <CardHeader className="text-center">
                        <CardTitle className="text-xl">
                            <h1>{t.signIn.title}</h1>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <FieldGroup>
                            <Field>
                                <a href={provider.href} className={buttonVariants()}>
                                    <LogInIcon aria-hidden="true" />
                                    {t.signIn.withProvider(provider.name)}
                                </a>
                            </Field>
                            {basic ? (
                                <>
                                    <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                                        {t.signIn.or}
                                    </FieldSeparator>
                                    <form onSubmit={submit} noValidate>
                                        <FieldGroup>
                                            <Field>
                                                <FieldLabel htmlFor={`${id}-username`}>{t.signIn.username}</FieldLabel>
                                                <Input
                                                    id={`${id}-username`}
                                                    name="username"
                                                    autoComplete="username"
                                                    required
                                                />
                                            </Field>
                                            <Field data-invalid={basic.error ? true : undefined}>
                                                <FieldLabel htmlFor={`${id}-password`}>{t.signIn.password}</FieldLabel>
                                                <Input
                                                    id={`${id}-password`}
                                                    name="password"
                                                    type="password"
                                                    autoComplete="current-password"
                                                    required
                                                    aria-invalid={basic.error ? true : undefined}
                                                    aria-describedby={basic.error ? `${id}-error` : undefined}
                                                />
                                                {basic.error ? (
                                                    <FieldError id={`${id}-error`}>{basic.error}</FieldError>
                                                ) : null}
                                            </Field>
                                            <Field>
                                                <Button type="submit" variant="outline" disabled={basic.processing}>
                                                    {t.signIn.submit}
                                                </Button>
                                            </Field>
                                        </FieldGroup>
                                    </form>
                                </>
                            ) : null}
                        </FieldGroup>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
