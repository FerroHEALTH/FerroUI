// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ComponentType } from 'react';

import type { Slug } from './slugs';

import { AppShellPage } from './app-shell';
import { DataTablePage } from './data-table';
import { EmptyStatePage } from './empty-state';
import { ErrorStatePage } from './error-state';
import { SignInPage } from './sign-in';
import { StatusBadgePage } from './status-badge';

/** One gallery page: its address, its title and whether it fills the window itself. */
export type GalleryPage = { slug: Slug; title: string; Page: ComponentType; fullScreen?: boolean };

/** The gallery's pages, one per address of `slugs`, in the same order. */
export const pages: GalleryPage[] = [
    { slug: 'app-shell', title: 'App shell', Page: AppShellPage, fullScreen: true },
    { slug: 'data-table', title: 'Data table', Page: DataTablePage },
    { slug: 'empty-state', title: 'Empty state', Page: EmptyStatePage },
    { slug: 'error-state', title: 'Error state', Page: ErrorStatePage },
    { slug: 'sign-in', title: 'Sign-in', Page: SignInPage, fullScreen: true },
    { slug: 'status-badge', title: 'Status badge', Page: StatusBadgePage },
];
