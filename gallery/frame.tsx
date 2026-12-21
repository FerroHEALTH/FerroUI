// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import type { ReactNode } from 'react';

import { AppShell, type Crumb } from '@/components/app-shell';
import type { AuthLanguage } from '@/components/auth-layout';
import type { LinkProps } from '@/components/link';
import type { NavGroup } from '@/components/nav-main';
import { NoticeBand } from '@/components/notice-band';
import { ProductMark } from '@/components/product-mark';
import { buttonVariants } from '@/components/ui/button';
import { useLocale } from '@/i18n';

import { brandNames, type Brand } from './brands';
import { commands, goTo, languages, nav, products, shortcuts } from './fixtures';
import { hrefFor, readSettings } from './settings';

/** A gallery link: it keeps the brand, theme and language of the address it leaves. */
export function GalleryLink({ href, children, ...props }: Readonly<LinkProps>) {
    const target = new URLSearchParams(href.startsWith('?') ? href.slice(1) : '');
    const page = target.get('page');
    const next = page === null ? href : hrefFor(readSettings(window.location.search), { page });
    return (
        <a {...props} href={next}>
            {children}
        </a>
    );
}

/** The language choice of the pages without a signed-in user, as the gallery offers it. */
export function useAuthLanguage(): AuthLanguage {
    return { languages, language: useLocale(), onLanguageChange: () => undefined };
}

/** The product the gallery dresses as, by the brand of the address. */
export function galleryProduct(brand: Brand) {
    return { id: brand, name: brandNames[brand], logo: <ProductMark product={brand} />, href: '?page=overview' };
}

// The sidebar with the page the address names marked as the current one.
function navFor(slug: string): NavGroup[] {
    const here = (href: string | undefined) => href === `?page=${slug}`;
    return nav.map((group) => ({
        ...group,
        items: group.items.map((item) =>
            item.items
                ? { ...item, items: item.items.map((page) => ({ ...page, isActive: here(page.href) })) }
                : { ...item, isActive: here(item.href) },
        ),
    }));
}

/** The invented console frame every in-shell gallery page sits in. */
export function GalleryShell({
    brand,
    visitor,
    crumbs,
    slug,
    children,
}: Readonly<{ brand: Brand; visitor: boolean; crumbs: readonly Crumb[]; slug: string; children: ReactNode }>) {
    const locale = useLocale();
    return (
        <AppShell
            product={galleryProduct(brand)}
            products={products}
            organisation="Acme Hospital"
            nav={navFor(slug)}
            links={{
                settingsHref: '?page=settings',
                helpHref: '?page=help',
                active: slug === 'settings' || slug === 'help' ? slug : undefined,
            }}
            account={{
                viewer: visitor
                    ? { kind: 'visitor', signInHref: '?page=sign-in' }
                    : {
                          kind: 'person',
                          user: { name: 'Sam Example', email: 'sam@acme.example', role: 'Administrator' },
                          profileHref: '?page=detail',
                          signOut: { action: '?page=signed-out' },
                      },
                preferencesHref: '?page=preferences',
                languages,
                language: locale,
                onLanguageChange: () => undefined,
            }}
            crumbs={crumbs}
            status={{ tone: 'ok', label: 'Database up' }}
            commands={commands}
            shortcuts={shortcuts}
            goTo={goTo}
            onNavigate={(href) => window.location.assign(href)}
            // The overview shows the band a console raises while its server runs as a sandbox.
            notice={
                slug === 'overview' ? (
                    <NoticeBand
                        lead="Sandbox:"
                        action={
                            <a href="?page=settings" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                                Review
                            </a>
                        }
                    >
                        2 production safeguards are open.
                    </NoticeBand>
                ) : undefined
            }
        >
            {children}
        </AppShell>
    );
}
