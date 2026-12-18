// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;
const onApple = () => (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl ');

/** The modifier key a shortcut names on this device: `⌘` on Apple devices, `Ctrl` elsewhere. */
export function useModifierKey(): string {
    return useSyncExternalStore(subscribe, onApple, () => '⌘');
}
