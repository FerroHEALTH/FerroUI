<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Parallel pull requests: no shared lines

No specification governs this: our own design (owner decision, 2026-10-22).
Many pull requests are open at once. The rules below keep two pull requests
that work on different components off each other's lines.

## The rules

- **A changelog entry is a fragment.** Add
  `changelog.d/<issue>-<kebab-slug>.<section>.md`, `<section>` one of
  `added`, `changed`, `deprecated`, `removed`, `fixed`, `security`
  (`changelog.d/README.md`). Never edit the `[Unreleased]` section of
  `CHANGELOG.md`; the release pull request assembles the fragments. A
  change no console sees carries the `no-changelog` label instead. Check:
  `scripts/checks/changelog-guard.sh` and `scripts/release/changelog.sh
  --check`.
- **One component, one file, one gallery page.** A component lives in its
  own file under `src/components/`, its test beside it, and its gallery
  page in its own file under `gallery/pages/`; the gallery's page list and
  the package's exports in `src/index.ts` are in alphabetical order, one
  per line, so two new components land on different lines.
- **Words live in the catalog area of their component.** A catalog is
  grouped by component (`statusBadge`, `dataTable`), each group in
  alphabetical position, so two new components add two separate groups.
- **Feature pull requests commit no screenshot.** CI captures the gallery
  and uploads it as the `gallery-screenshots` artifact, which the reviewer
  opens.
- **`registry.json` items are in alphabetical order** of their name.

## On a conflict anyway

Run `git fetch` and a signed `git merge origin/main`, keep both sides, run
the gates, and push your branch with a plain `git push`. Never rebase a
pushed branch and never force push, `--force-with-lease` included: the
merge queue squashes, so the merge commit never reaches `main`.
