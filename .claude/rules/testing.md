<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Testing discipline

Test discipline is non-negotiable (a standing hard rule; see `CLAUDE.md`).

## The hard rule

- **Never** silently weaken, skip, or delete an existing test to make a build
  pass.
- **Never** edit a test to route around a bug it exposes. If a test fails and
  the fix is unclear, leave it failing and record a `// TODO(#NNNN):` naming
  its issue.
- An accessibility test asserts the specification: cite the success
  criterion or the ARIA pattern it encodes, and never adjust an expectation to
  match a defect. A known axe violation is fixed, never excluded.

## Tooling

- **Unit tests:** Vitest under jsdom with Testing Library (`npm test`),
  beside the code they test (`status-badge.test.tsx`). A component test
  renders it and asserts its role, its accessible name and its words in
  both languages.
- **Contrast:** `src/styles/contrast.test.ts` reads every brand's light and
  dark tokens and computes every text and control pairing (WCAG 2.2 SC
  1.4.3 and SC 1.4.11).
- **The catalogs:** the type check holds every catalog to the `Messages`
  type, so a missing word fails `npm run types:check`.
- **The gallery in a browser:** Playwright in Chromium with
  `@axe-core/playwright` over every gallery page, in every brand, light and
  dark, at 1440 and 390 px, with the WCAG 2.2 A and AA tags. It waits on
  elements, never a timer. It runs in CI only, never on a developer
  machine (`ci-cd.md`); CI uploads the screenshots as the
  `gallery-screenshots` artifact, and you look at every image your change
  moves before it merges.

## Coverage is a mandate, not just pass rate

- Every component has a unit test and a gallery page; every brand has its
  contrast rows; every interactive component has its keyboard path in the
  Playwright run.
- **Coverage only ratchets up.** Cases are added, never removed to go green.
- **One behaviour per case.**

## No patient data, ever

Every name, identifier and value the gallery and the tests show is invented
for them.
