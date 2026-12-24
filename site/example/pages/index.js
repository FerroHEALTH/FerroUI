// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import {
    answer,
    arrow,
    box,
    code,
    day,
    does,
    doors,
    drawing,
    facts,
    faint,
    figures as list,
    heading,
    label,
    lines,
    main,
    note,
    opening,
    pair,
    rule,
    say,
    section,
    stack,
    stands,
    table,
    text,
    verdict,
} from '../../dist/index.js';

const badge = 'https://raw.githubusercontent.com/FerroHEALTH/FerroPIX/main/conformance/badges/pixm.json';
const more = [['More', '/products/']];
const command = `curl -fsSLO \\
https://github.com/FerroHEALTH/FerroEHR/releases/latest/download/docker-compose.yml
docker compose up --wait`;

/** @type {import('../../dist/index.js').PageModule['default']} */
export default ({ site, figures }) => {
    const own = site.brand === 'ferrohealth' ? 'ferroehr' : site.brand;
    const release = figures.release('FerroUI');
    const writers = stack(['Ward', 'Laboratory', 'General practice'].map((x) => box(main(x, 'small'))));
    const record =
        label('Blood pressure, version 2') + main('128/82 mm Hg') + rule + label('Version 1') + faint('182/82 mm Hg');
    const readers = stack([
        box(answer('Test results', verdict(true)) + answer('Notes', verdict(false))),
        box(label('A code') + main('I10', 'huge')),
    ]);
    const parts = [
        opening({
            title: 'Health records that outlive the application that wrote them',
            lead: 'This page shows every part of the public sites, in the colours of one of them.',
            actions: [
                ['Run it', '/#run'],
                ['Read the documentation', '/#doors'],
            ],
            picture: drawing(own, 'Three places write into one record, which two applications read.', [
                writers,
                arrow,
                box(record, { own: true, share: 2 }),
                arrow,
                readers,
            ]),
        }),
        section({
            title: 'What it does',
            id: 'ehds',
            body: does([
                ['Keeps every version', 'Each says who wrote it and when.'],
                ['Checks what comes in', 'An entry is checked against its template before it is stored.', more],
            ]),
        }),
        section({
            title: 'Measured',
            id: 'figures',
            body:
                text('What was measured, and its result.') +
                list([
                    ['PIXm 3.1.0 examples', figures.badge(badge), 'https://github.com/FerroHEALTH/FerroPIX'],
                    ['Attributes of the European identity wallet, PID Rulebook 1.7', '27/27 handled'],
                ]) +
                note(`Release ${release.version}, ${day(release.published)}.`),
        }),
        section({
            title: 'What it covers',
            id: 'facts',
            body:
                heading('On white', 'white') +
                facts([
                    ['REST API', 'Records, folders and queries, in <code>JSON</code> and XML.', more],
                    ['Images', '<code>ghcr.io/ferrohealth/a-long-name-that-has-to-break@sha256:0123456789ab</code>'],
                ]) +
                heading('On the page') +
                lines([['Speaks', 'openEHR REST API and AQL.', more]]),
        }),
        section({
            title: 'A table',
            id: 'table',
            body: table({
                label: 'Releases',
                head: ['Product', 'Latest release', 'Published', 'Last change'],
                rows: [['FerroUI', release.version, release.published, release.pushed]],
            }),
        }),
        section({
            title: 'Two lists',
            body: pair([
                { title: 'Built', items: ['A log of every access', 'Sign-in with a wallet'] },
                { title: 'Missing', items: ['CE marking'] },
            ]),
        }),
        section({ title: 'Run it', id: 'run', body: text('With Docker, on your own machine:') + code(command) }),
        section({
            title: 'Documentation',
            id: 'doors',
            body: doors(
                ['Evaluate', 'Integrate', 'Operate', 'Contribute', 'Project'].map((title) => ({
                    title,
                    about: 'What does it take?',
                    links: [
                        ['Getting started', '/products/'],
                        ['Configuration', '/products/'],
                    ],
                })),
            ),
        }),
        section({
            title: 'Where it stands',
            deep: true,
            body:
                say('Nothing is certified, and no product has a CE marking.') +
                stands([
                    'Released <span class="whole">24 December 2026</span>, and free to test.',
                    'The rest is on <a href="/products/">another page</a>.',
                ]),
        }),
    ];
    return {
        title: `${site.name}, an example`,
        description: 'Every part of the public sites on one page.',
        data: { '@context': 'https://schema.org', '@type': 'Organization', name: 'Cadasto B.V.' },
        main: parts.join('\n'),
    };
};
