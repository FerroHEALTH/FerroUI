// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    BuildingIcon,
    ClockIcon,
    GitCompareIcon,
    GitMergeIcon,
    KeyboardIcon,
    LayoutGridIcon,
    NetworkIcon,
    SearchIcon,
    SlidersHorizontalIcon,
    TargetIcon,
    UsersIcon,
} from 'lucide-react';

import type { GoTo } from '@/components/app-shell';
import type { CommandSection } from '@/components/command-menu';
import { ProductMark } from '@/components/product-mark';
import type { NavGroup } from '@/components/nav-main';
import type { ShellProduct } from '@/components/product-switcher';
import type { ShortcutGroup } from '@/components/shortcut-keys';

import { brandNames, brands } from './brands';

/** Every name, date and identifier below is invented for the gallery and belongs to nobody. */

/** The site's consoles for the switcher. */
export const products: ShellProduct[] = brands.map((brand) => ({
    id: brand,
    name: brandNames[brand],
    logo: <ProductMark product={brand} />,
    href: `?brand=${brand}&page=overview`,
}));

/** The sidebar of an invented product, with counts and sub-items. */
export const nav: NavGroup[] = [
    {
        label: 'Work',
        items: [
            { title: 'Overview', href: '?page=overview', icon: <LayoutGridIcon aria-hidden="true" /> },
            { title: 'Review queue', href: '?page=loading', icon: <GitCompareIcon aria-hidden="true" />, count: 37 },
            { title: 'Merges', href: '?page=detail', icon: <GitMergeIcon aria-hidden="true" /> },
        ],
    },
    {
        label: 'Patients',
        items: [
            { title: 'Search', href: '?page=form', icon: <SearchIcon aria-hidden="true" /> },
            { title: 'Persons', href: '?page=list', icon: <UsersIcon aria-hidden="true" /> },
        ],
    },
    {
        label: 'Registry',
        items: [
            { title: 'Sources', href: '?page=settings', icon: <NetworkIcon aria-hidden="true" /> },
            {
                title: 'Domains',
                icon: <BuildingIcon aria-hidden="true" />,
                defaultOpen: true,
                items: [
                    { title: 'Identifier domains', href: '?page=empty' },
                    { title: 'Pseudonym domains', href: '?page=unavailable', count: 2 },
                ],
            },
        ],
    },
    {
        label: 'Trail',
        items: [{ title: 'Audit trail', href: '?page=audit-trail', icon: <ClockIcon aria-hidden="true" /> }],
    },
    {
        label: 'Console',
        items: [{ title: 'Matching', href: '?page=states', icon: <TargetIcon aria-hidden="true" /> }],
    },
];

/** The languages the invented console offers. */
export const languages = [
    { code: 'en', name: 'English' },
    { code: 'nl', name: 'Nederlands' },
    { code: 'de', name: 'Deutsch' },
    { code: 'fr', name: 'Français' },
    { code: 'es', name: 'Español' },
    { code: 'it', name: 'Italiano' },
    { code: 'pl', name: 'Polski' },
    { code: 'pt', name: 'Português' },
    { code: 'sv', name: 'Svenska' },
    { code: 'da', name: 'Dansk' },
    { code: 'fi', name: 'Suomi' },
    { code: 'cs', name: 'Čeština' },
];

/** The command menu's sections. */
export const commands: CommandSection[] = [
    {
        heading: 'Persons',
        note: 'Opening a person is logged',
        entries: [
            {
                id: 'p-1',
                title: 'Jordan Sample',
                description: '1 Jan 1980 · Female · 0193f2a4…',
                href: '?page=detail',
                icon: <UsersIcon aria-hidden="true" />,
            },
            {
                id: 'p-2',
                title: 'Jorinde Sample',
                description: '1 Jan 1981 · Female · 0193f2a3…',
                href: '?page=detail',
                icon: <UsersIcon aria-hidden="true" />,
            },
        ],
    },
    {
        heading: 'Go to',
        entries: [
            { id: 'queue', title: 'Review queue', href: '?page=list', icon: <GitCompareIcon aria-hidden="true" /> },
            { id: 'audit', title: 'Audit trail', href: '?page=audit-trail', icon: <ClockIcon aria-hidden="true" /> },
        ],
    },
    {
        heading: 'Actions',
        entries: [
            {
                id: 'prefs',
                title: 'Preferences',
                href: '?page=preferences',
                icon: <SlidersHorizontalIcon aria-hidden="true" />,
            },
            { id: 'shortcuts', action: 'shortcuts', icon: <KeyboardIcon aria-hidden="true" /> },
        ],
    },
];

/** The invented product's go-to keys: `g` then a letter. */
export const goTo: GoTo[] = [
    { key: 'o', href: '?page=overview', label: 'Overview' },
    { key: 'q', href: '?page=loading', label: 'Review queue' },
    { key: 'p', href: '?page=list', label: 'Persons' },
    { key: 'a', href: '?page=audit-trail', label: 'Audit trail' },
];

/** The invented product's keyboard shortcuts. */
export const shortcuts: ShortcutGroup[] = [
    {
        heading: 'Everywhere',
        shortcuts: [
            { label: 'Command menu', keys: ['⌘', 'K'] },
            { label: 'Go to search', keys: ['/'] },
            { label: 'Toggle the sidebar', keys: ['⌘', 'B'] },
            { label: 'This list', keys: ['?'] },
        ],
    },
    {
        heading: 'Lists',
        shortcuts: [
            { label: 'Move through a list', keys: ['j', 'k'] },
            { label: 'Open the row', keys: ['Enter'] },
            { label: 'Select the row', keys: ['x'] },
        ],
    },
];
