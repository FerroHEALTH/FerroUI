// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import './gallery.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { LinkProvider } from '@/components/link';
import { ThemeProvider, themeStorageKey } from '@/components/theme-provider';
import { I18nProvider } from '@/i18n';

import { GalleryLink } from './frame';
import { Gallery } from './gallery';
import { readSettings } from './settings';

const settings = readSettings(window.location.search);
// The address decides the theme, so a screenshot of an address is always the same.
localStorage.setItem(themeStorageKey, settings.dark ? 'dark' : 'light');
// The theme holds from the first paint, as a console's themeScript makes it, so nothing turns over.
document.documentElement.classList.toggle('dark', settings.dark);
document.documentElement.style.colorScheme = settings.dark ? 'dark' : 'light';
document.documentElement.dataset.brand = settings.brand;
document.documentElement.lang = settings.locale;

const root = document.getElementById('root');
if (root) {
    createRoot(root).render(
        <StrictMode>
            <ThemeProvider density={settings.density}>
                <I18nProvider locale={settings.locale} timeZone="Europe/Amsterdam" dateFormat="medium">
                    <LinkProvider link={GalleryLink}>
                        <Gallery settings={settings} />
                    </LinkProvider>
                </I18nProvider>
            </ThemeProvider>
        </StrictMode>,
    );
}
