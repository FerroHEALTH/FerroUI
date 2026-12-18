// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { SessionExpiredPage, SignedOutPage, SignInPage, SignInStoppedPage } from '@/components/auth-pages';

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
