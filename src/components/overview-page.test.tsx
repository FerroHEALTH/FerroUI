// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it } from 'vitest';

import { I18nProvider } from '@/i18n';

import { OverviewPage, type OverviewStat } from './overview-page';

const stat = (id: string): OverviewStat => ({ id, label: `Figure ${id}`, value: '7', line: `Line ${id}` });
const chart = (title: string) => ({
    title,
    data: [{ day: '1 Dec', open: 3 }],
    xKey: 'day',
    series: [{ key: 'open', label: 'Open' }],
    summary: `${title} today`,
});

const page: ComponentProps<typeof OverviewPage> = {
    description: 'Everything invented.',
    primary: <a href="/queue">Review queue</a>,
    stats: [stat('a'), stat('b'), stat('c'), stat('d')],
    attention: {
        items: [{ id: 'late', title: '12 pairs waited', tone: 'warn', state: 'Waiting', href: '/queue' }],
        viewAllHref: '/queue',
    },
    charts: [chart('Queue depth'), chart('Records fed')],
    details: {
        status: { title: 'Listeners', link: { label: 'Settings', href: '/settings' }, children: <p>Serving</p> },
        table: { title: 'Oldest in the queue', link: { label: 'View queue', href: '/queue' }, children: <p>Rows</p> },
    },
};

describe('OverviewPage', () => {
    it('draws the header, the figures, what needs attention, the charts and the details in that order', () => {
        render(<OverviewPage {...page} />);
        const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);
        expect(headings).toEqual([
            'Overview',
            'Needs attention',
            'Queue depth',
            'Records fed',
            'Listeners',
            'Oldest in the queue',
        ]);
        expect(screen.getByText('Everything invented.')).toBeVisible();
        expect(screen.getAllByText('Line d')).not.toHaveLength(0);
        expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');
        expect(screen.getByRole('link', { name: 'View queue' })).toHaveAttribute('href', '/queue');
    });

    it('takes its title from the catalog', () => {
        render(
            <I18nProvider locale="nl" timeZone="Europe/Amsterdam" dateFormat="medium">
                <OverviewPage {...page} />
            </I18nProvider>,
        );
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Overzicht');
    });

    it('says in one quiet line that nothing needs attention', () => {
        render(<OverviewPage {...page} attention={{ items: [] }} />);
        expect(screen.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
        expect(screen.getByText('Nothing needs attention.')).toBeVisible();
        expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    });

    it('draws the quiet line the console gives', () => {
        render(<OverviewPage {...page} attention={{ items: [], empty: 'All lanes run.' }} />);
        expect(screen.getByText('All lanes run.')).toBeVisible();
    });

    it('draws one chart and one detail card at full width', () => {
        const { container } = render(
            <OverviewPage
                {...page}
                charts={[chart('Queue depth')]}
                details={{ table: { title: 'Oldest in the queue', children: <p>Rows</p> } }}
            />,
        );
        expect(screen.queryByRole('heading', { name: 'Listeners' })).toBeNull();
        expect(container.querySelector('.lg\\:grid-cols-2')).toBeNull();
        expect(container.querySelector('.lg\\:grid-cols-\\[2fr_3fr\\]')).toBeNull();
    });

    it('draws no detail row without details', () => {
        render(<OverviewPage {...page} details={undefined} />);
        expect(screen.queryByRole('heading', { name: 'Listeners' })).toBeNull();
        expect(screen.queryByRole('heading', { name: 'Oldest in the queue' })).toBeNull();
    });

    it('refuses the wrong shape at the type level', () => {
        // @ts-expect-error three figures are not an overview
        const three: ComponentProps<typeof OverviewPage>['stats'] = [stat('a'), stat('b'), stat('c')];
        // @ts-expect-error five figures are not an overview
        const five: ComponentProps<typeof OverviewPage>['stats'] = [
            stat('a'),
            stat('b'),
            stat('c'),
            stat('d'),
            stat('e'),
        ];
        // @ts-expect-error a figure needs its context line
        const bare: OverviewStat = { id: 'a', label: 'Figure a', value: '7' };
        // @ts-expect-error at most two charts
        const charts: ComponentProps<typeof OverviewPage>['charts'] = [chart('a'), chart('b'), chart('c')];
        // @ts-expect-error at most a status card and a table card
        const details: ComponentProps<typeof OverviewPage>['details'] = { other: { title: 'x', children: null } };
        expect([three, five, bare, charts, details]).toHaveLength(5);
    });
});
