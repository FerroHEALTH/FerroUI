// SPDX-FileCopyrightText: Cadasto B.V.
// SPDX-License-Identifier: BUSL-1.1

import { opening, section, text } from '../../dist/index.js';

export default () => ({
    title: 'Products',
    description: 'A second page, which the bar marks as the current one.',
    main:
        opening({ title: 'Seven servers, each with one job', lead: 'Each has its own releases and documentation.' }) +
        section({ title: 'Back', body: text('<a href="/">To the first page</a>.') }),
});
