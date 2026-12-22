// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

/**
 * The headers of a visit, naming the page it leaves in `Console-Page`, so a refused form goes back
 * to that page. The browser sends no `Referer` under `no-referrer`, and every tab shares the
 * session. `ferrohealth-server`'s `console_page::referer` reads it.
 */
export function withConsolePage(
    headers: Readonly<Record<string, string>> | undefined,
    page: Readonly<Pick<Location, 'pathname' | 'search'>>,
): Record<string, string> {
    return { ...headers, 'Console-Page': `${page.pathname}${page.search}` };
}
