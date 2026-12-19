// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { createContext, createElement, use, type ComponentType, type CSSProperties, type ReactNode } from 'react';

/** The props a link component takes: Inertia's `Link` fits, as does a plain `<a>`. */
export type LinkProps = {
    href: string;
    className?: string;
    children?: ReactNode;
    'aria-current'?: 'page';
    id?: string;
    role?: 'treeitem';
    tabIndex?: number;
    style?: CSSProperties;
    'aria-level'?: number;
    'aria-expanded'?: boolean;
    'aria-setsize'?: number;
    'aria-posinset'?: number;
};

const LinkContext = createContext<ComponentType<LinkProps> | 'a'>('a');

/** Gives the shell the console's link component, so a navigation is an Inertia visit. */
export function LinkProvider({ link, children }: Readonly<{ link: ComponentType<LinkProps>; children: ReactNode }>) {
    return <LinkContext value={link}>{children}</LinkContext>;
}

/** A link drawn by the console's link component, or a plain `<a>` with no provider. */
export function AppLink(props: Readonly<LinkProps>) {
    return createElement(use(LinkContext), props);
}
