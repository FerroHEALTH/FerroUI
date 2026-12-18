// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { ErrorState } from '@/components/error-state';

/** A refusal with its status and a retry. */
export function ErrorStatePage() {
    return (
        <ErrorState
            status={503}
            title="The record server did not answer"
            description="Try again in a minute."
            onRetry={() => undefined}
        />
    );
}
