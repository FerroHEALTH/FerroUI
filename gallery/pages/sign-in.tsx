// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { LayersIcon } from 'lucide-react';

import { SignIn } from '@/components/sign-in';

/** The sign-in page with its provider button and the basic form. */
export function SignInPage() {
    return (
        <SignIn
            product={{ name: 'FerroUI', logo: <LayersIcon aria-hidden="true" className="size-4" /> }}
            provider={{ name: 'FerroSMART', href: '#' }}
            basic={{ onSubmit: () => undefined }}
        />
    );
}
