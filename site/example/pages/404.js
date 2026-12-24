// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { opening } from '../../dist/index.js';

export default () => ({
    title: 'Page not found',
    description: 'No page stands at this address.',
    hidden: true,
    main: opening({
        title: 'No page stands here',
        lead: 'The address may have changed.',
        actions: [['To the first page', '/']],
    }),
});
