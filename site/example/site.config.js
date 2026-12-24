// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

// The example site CI builds in each brand's colours and opens in a browser (tests/e2e/site.spec.ts).
import process from 'node:process';

const brand = process.env.FERRO_BRAND ?? 'ferrohealth';
const name = `Ferro${brand.slice(5).toUpperCase()}`;

/** @type {import('../dist/index.js').Site} */
export default {
    brand,
    name,
    url: `https://${brand}.eu`,
    base: process.env.FERRO_BASE ?? '/',
    mark: brand === 'ferrohealth' ? '/mark.svg' : '/product.svg',
    favicon: '/mark.svg',
    nav:
        brand === 'ferrohealth'
            ? [
                  ['Products', '/products/'],
                  ['EHDS', '/#ehds'],
                  ['Libraries', '/#facts'],
                  ['Security', '/#figures'],
                  ['Licence', '/#table'],
                  ['Documentation', '/#doors'],
                  ['GitHub', 'https://github.com/FerroHEALTH'],
              ]
            : [
                  ['Documentation', '/#doors'],
                  ['GitHub', `https://github.com/FerroHEALTH/${name}`],
                  ['Part of FerroHEALTH', 'https://ferrohealth.eu/'],
              ],
    footer: {
        links: [['info@cadasto.com', 'mailto:info@cadasto.com']],
        small: 'openEHR® is a registered trademark of the openEHR Foundation, which does not endorse FerroHEALTH.',
    },
};
