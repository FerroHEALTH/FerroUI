// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, useContext } from 'react';

/** What a page inside the shell can open: the shortcuts dialog and the command menu. */
export type ShellActions = { showShortcuts: () => void; showCommandMenu: () => void };

/** The shell's actions; outside a shell both do nothing. */
export const ShellContext = createContext<ShellActions>({
    showShortcuts: () => undefined,
    showCommandMenu: () => undefined,
});

/** The actions of the shell around the page. */
export function useShellActions(): ShellActions {
    return useContext(ShellContext);
}
