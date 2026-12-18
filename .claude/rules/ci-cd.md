---
paths:
  - ".github/**"
  - "scripts/**"
  - "package.json"
  - "package-lock.json"
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# CI/CD and supply-chain discipline

No specification governs this: our own design, grounded in the OWASP GitHub
Actions Security Cheat Sheet, SLSA v1.0, OpenSSF Scorecard and npm's
trusted publishing.

## What runs

- `.github/workflows/ci.yml`: the gate on every pull request, merge-group
  run and push to `main`. The `conclusion` job is the single required check
  on `main`; it passes when every job it needs passed or was skipped.
  - `guards`: zizmor, actionlint, shellcheck, the changelog fragments and
    guard, the SPDX lines, the README badges and the pending-work pointers.
    Each step runs with `if: ${{ !cancelled() }}`, so a run reports every
    finding.
  - `frontend`: `npm ci --ignore-scripts --no-audit --no-fund` on the Node
    release `.node-version` pins, then `npm run types:check`, `npm run
    lint`, `npm test` (Vitest under jsdom, the contrast test among them),
    `npm run build`, `npm run registry:build`, `npm pack --dry-run` and
    `npm audit --audit-level=high`.
  - `gallery`: builds the gallery and runs Playwright in Chromium over every
    page, in every brand, light and dark, at 1440 and 390 px, with axe
    (WCAG 2.2 A and AA tags) on each. It uploads the screenshots as the
    `gallery-screenshots` artifact and the traces of a failed run.
  - `dependency-review` on pull requests.
- **Few jobs, started at once.** The hosted runner pool is shared across
  the organisation, so a job that waits for another pays the queue twice.
  Add a step to a job before adding a job.
- `.github/workflows/codeql.yml`: CodeQL over `actions` and
  `javascript-typescript`.
- `.github/workflows/scorecard.yml`: OpenSSF Scorecard.
- `.github/workflows/sonar.yml`: SonarQube Cloud, advisory; it gates no
  merge.
- `.github/workflows/release.yml`: dormant until a `v*` tag. Its `plan`
  job refuses a tag that is not the `package.json` version, or whose
  milestone is missing or still holds an open item. It writes the SPDX
  SBOM with `syft` over `package-lock.json` before any install, builds and
  packs the tarball, attests the tarball and the SBOM, drafts the GitHub
  release with the notes from `CHANGELOG.md`, publishes the package through
  the `npm` leg (`npm-publishing.md`), publishes the release, and closes
  the milestone once every leg succeeded.

## Browsers run in CI only

Playwright, axe, the screenshot capture and any other browser run happen in
CI, never on a developer machine or in an agent session: they have crashed
the owner's machine. Locally you run `npm ci --ignore-scripts`, the type
check, the lint, Vitest under jsdom and the build, and you read the
screenshots CI uploads.

## Workflow security (every workflow, no exceptions)

- **Every `uses:` is pinned to a full commit SHA** with a trailing
  `# vX.Y.Z` comment; Dependabot bumps them, and the `npm` ecosystem.
- **`permissions: {}` at workflow level**, the minimum granted per job;
  only the `npm` leg holds `id-token: write`.
- **`persist-credentials: false`** on every `actions/checkout`.
- **No `${{ }}` context interpolation inside `run:`:** pass context
  through `env:`.
- **A publishing lane restores no cache.**

Run `zizmor --min-severity=low .github/`, `actionlint` and `shellcheck
--severity=style` before pushing a workflow or script change. A finding is
fixed, or carries a `# zizmor: ignore[audit]` or `# shellcheck
disable=SCnnnn` with its reason on the line it names.

## Supply chain

- **Exact pins and a committed lockfile** (`npm-publishing.md`); CI
  installs with `npm ci --ignore-scripts`.
- **`npm audit --audit-level=high`** on every pull request.
- **An SBOM over `package-lock.json`** with every release, attested.
- **The package publishes through Trusted Publishing** with provenance;
  no npm token exists.
- **A release is assembled as a draft and published last.** A bad cut is
  fixed by a new patch version, never a retag.
- **Every tag is signed**, on the merge commit on `main`.

## Never

- Never unpin a `uses:` or a dependency, widen a job's permissions without
  cause, interpolate context into `run:`, or restore a cache in a
  publishing lane.
- Never run an install script, a browser or a container locally.
- Never weaken a gate to go green (`testing.md`); fix the cause.
- **Never add AI or Claude attribution** to any commit, PR or release text.

## Official documentation (durable citations)

- OWASP GitHub Actions Security Cheat Sheet:
  <https://cheatsheetseries.owasp.org/cheatsheets/GitHub_Actions_Security_Cheat_Sheet.html>
- SLSA v1.0: <https://slsa.dev/spec/v1.0/>
- OpenSSF Scorecard: <https://github.com/ossf/scorecard-action>
- npm trusted publishing: <https://docs.npmjs.com/trusted-publishers>
- Playwright: <https://playwright.dev/docs/intro>
- axe-core for Playwright: <https://www.npmjs.com/package/@axe-core/playwright>
