<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Contributing to FerroUI

FerroUI is the family's React layer, published as `@ferrohealth/ui`, with a
shadcn registry of blocks and a gallery that shows every component in every
product theme. The working discipline is [`CLAUDE.md`](CLAUDE.md) and
the component rule set is
[`.claude/rules/console-ui.md`](.claude/rules/console-ui.md). Read both before
making a change. The contribution terms every FerroHEALTH product shares are
in the family book at <https://ferrohealth.eu/docs/licensing.html#contributions>.

## Build and test

Node is pinned in `.node-version`. Install scripts never run:

```
npm ci --ignore-scripts
npm run types:check
npm run lint
npm test
npm run build
npm run registry:build
bash scripts/vendor/shadcn-css.sh --check
```

`npm run gallery` serves the gallery on `127.0.0.1:5173`. Its Playwright
and axe checks and its screenshots run in CI only; CI uploads the
screenshots as an artifact for the reviewer, and nothing commits them
(`.claude/rules/parallel-prs.md`).

A change to a workflow or a shell script also needs the linters CI runs:

```
zizmor --min-severity=low .github/
actionlint
shellcheck --severity=style <the shell files you touched>
```

## Standards are the authority

WCAG 2.2 (Level AA), WAI-ARIA 1.2 with the Authoring Practices, the HTML
Living Standard and the CSS specifications decide a component's markup,
keyboard path and colours; the React, Tailwind, Base UI and shadcn
documentation at the pinned versions decide how it is written. Cite the
section in the pull request. Where none governs a choice, say so: "no
specification governs this: our own design".

## Branches and commits

- Branch names use conventional types: `feat/<slug>`, `fix/<slug>`,
  `chore/<slug>`, `docs/<slug>`, `refactor/<slug>`, `perf/<slug>`,
  `test/<slug>`, `ci/<slug>`, `build/<slug>`, `release/<slug>`.
- Commit messages describe only the change. Do **not** add AI or assistant
  attribution, co-author trailers, or "generated with" lines anywhere.
- **Sign your commits.** `main` refuses an unsigned commit.

## Pull requests

- Declare `Closes #N`, one keyword per issue.
- Never weaken, skip, or delete a test to make a build pass.
- Add a changelog fragment under `changelog.d/` for any change a console
  sees (`changelog.d/README.md`), and name what a console must change when an
  API breaks. Never edit `CHANGELOG.md` itself; the release assembles it.
- Keep `src/index.ts` and `registry.json` alphabetical, and give a new
  component its own file and gallery page (`.claude/rules/parallel-prs.md`).
- Write prose to `.claude/rules/writing-style.md`.

## Using AI tools

You may. If a contribution has AI-generated content, say so in the pull
request description: which tool, and what it did. Disclosure lives in the
description, never in a commit trailer. You remain responsible for the
submission in full.

## Security

Report vulnerabilities privately; see [`SECURITY.md`](SECURITY.md). Do not
open a public issue for a security problem.

## Licensing of contributions

FerroUI's own code is licensed under the Business Source License 1.1
([`LICENSE`](LICENSE)). These are the terms the family book states for every
FerroHEALTH product
([Contributions](https://ferrohealth.eu/docs/licensing.html#contributions)).
By opening a pull request you:

1. certify that you wrote it, or otherwise have the right to submit it under
   these terms;
2. license it under the Business Source License 1.1 as applied to the version
   it lands in, including that version's Change License, so it becomes Apache
   2.0 with the rest of that version; and
3. grant the Licensor named in `LICENSE`, Cadasto B.V., a perpetual,
   irrevocable, worldwide, royalty-free, transferable right to use, reproduce,
   modify, distribute, sublicense and relicense the contribution as part of
   the Licensed Work under any terms, including commercial licences.

You keep your copyright. There is no separate agreement to sign and no box to
tick: opening the pull request is your acceptance of these terms.
