// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useCallback, type Ref } from 'react';

// Hands `element` to a ref of either kind and answers how to take it back.
function hold<T>(ref: Ref<T> | undefined, element: T | null): () => void {
    if (typeof ref === 'function') {
        const leave = ref(element);
        return typeof leave === 'function' ? leave : () => void ref(null);
    }
    if (ref) ref.current = element;
    return () => {
        if (ref) ref.current = null;
    };
}

/** One ref for an element that a component watches with `own` and its caller may hold too. */
export function useMergedRef<T>(own: Ref<T>, given: Ref<T> | undefined): (element: T | null) => () => void {
    return useCallback(
        (element) => {
            const leaves = [hold(own, element), hold(given, element)];
            return () => leaves.forEach((leave) => leave());
        },
        [own, given],
    );
}
