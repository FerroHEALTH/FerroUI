// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { buttonVariants } from '@/components/ui/button';
import { locales } from '@/i18n';

import { pages } from './pages';
import { brands } from './brands';
import { hrefFor, type Settings } from './settings';

const link = (active: boolean) => buttonVariants({ variant: active ? 'default' : 'outline', size: 'sm' });

function Choices({ settings }: { settings: Settings }) {
    return (
        <nav aria-label="Gallery settings" className="flex flex-wrap items-center gap-2 border-b p-4">
            <a href={hrefFor(settings, { page: '' })} className={link(false)}>
                All pages
            </a>
            {brands.map((brand) => (
                <a
                    key={brand}
                    href={hrefFor(settings, { brand })}
                    className={link(brand === settings.brand)}
                    aria-current={brand === settings.brand ? 'true' : undefined}
                >
                    {brand}
                </a>
            ))}
            <a href={hrefFor(settings, { dark: !settings.dark })} className={link(false)}>
                {settings.dark ? 'Light' : 'Dark'}
            </a>
            {locales.map(({ code, name }) => (
                <a
                    key={code}
                    href={hrefFor(settings, { locale: code })}
                    className={link(code === settings.locale)}
                    lang={code}
                    aria-current={code === settings.locale ? 'true' : undefined}
                >
                    {name}
                </a>
            ))}
        </nav>
    );
}

/** The gallery: the list of pages, or one page in the brand, theme and language the address names. */
export function Gallery({ settings }: { settings: Settings }) {
    const current = pages.find((page) => page.slug === settings.page);
    if (current?.fullScreen) return <current.Page />;
    return (
        <div className="min-h-svh bg-background text-foreground">
            <Choices settings={settings} />
            <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
                {current ? (
                    <>
                        <h1 className="text-2xl font-semibold">{current.title}</h1>
                        <current.Page />
                    </>
                ) : (
                    <>
                        <h1 className="text-2xl font-semibold">FerroUI gallery</h1>
                        <ul className="flex flex-col gap-2">
                            {pages.map((page) => (
                                <li key={page.slug}>
                                    <a
                                        className="text-link underline underline-offset-4"
                                        href={hrefFor(settings, { page: page.slug })}
                                    >
                                        {page.title}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </main>
        </div>
    );
}
