<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Parallel pull requests: no shared lines

No specification governs this: our own design (owner decision, 2026-10-22).
Many pull requests are open at once, and each merge used to put every other
one in conflict. The rules below keep two pull requests that work on
different components off each other's lines. Each one has a check.

## The rules

- **A changelog entry is a fragment.** Add
  `changelog.d/<issue>-<kebab-slug>.<section>.md`, `<section>` one of
  `added`, `changed`, `deprecated`, `removed`, `fixed`, `security`, holding
  the entry as it will read in `CHANGELOG.md` (`changelog.d/README.md`).
  Never edit the `[Unreleased]` section of `CHANGELOG.md`; the release pull
  request assembles the fragments (`docs/release.md`). A change no console
  sees carries the `no-changelog` label instead. Check:
  `scripts/checks/changelog-guard.sh` and `scripts/release/changelog.sh
  --check`, in the CI `guards` job.
- **Gallery states live in their area's file.** A state is added to the
  `STATES` list and the capture function of its area under
  `app/ferrohealth-ui-gallery/tests/it/states/` (overview, tables, menus and
  so on). A new area is a new file there, a `mod` line and an `AREAS` entry
  in `states.rs`, and a call in the capture driver. The `mod` lines, the
  `AREAS` entries and the driver's calls each go in alphabetical position,
  so two new areas land on different lines; the areas capture
  independently, each loading its own page, so the order changes no image.
  Check: `every_state_is_listed_once` and
  `a_state_states_does_not_list_is_refused` over every area's list, and
  `scripts/checks/mod-order.sh` over the three lists.
- **Gallery words live in their area's files.** A message is declared in
  `app/ferrohealth-ui-gallery/src/locale/<area>.rs` and its English in
  `locales/en/<area>.ftl`, the area being the gallery page that draws it
  (`shell` for the shell and a word more than one page draws), each file in
  the order of the ids. Check: `the_catalog_holds_every_message_and_no_other`
  over every catalog file; a constant declared twice does not compile.
- **Library words live in their area's files too.** A word a component
  draws itself is a `Text` declared in
  `crates/ferrohealth-ui/src/i18n/words/<area>.rs` and its English in
  `crates/ferrohealth-ui/locales/en/<area>.ftl`, the area being the
  component family that draws it, each file in the order of the ids. A new
  area is a new pair of files, a `mod` line and an `AREAS` entry in
  `words/mod.rs`. Check: `every_catalog_holds_every_message_and_no_other`
  and `every_area_declares_its_messages_in_the_order_of_their_ids`.
- **Feature pull requests commit no screenshot.** CI captures the pages and
  uploads them as the `gallery-screenshots` artifact, which the reviewer
  opens; locally you capture and look as before (`testing.md`), then leave
  `docs/screenshots/` as `main` has it. The refresh pull request, branch
  `chore/screenshots`, made by the coordinator after each wave and before
  each release, commits the whole set. Check:
  `scripts/checks/screenshot-paths.sh` refuses an image in any other pull
  request.
- **The screenshot guard runs on the refresh.** The test that every listed
  page and state has both images and that no other image is kept runs behind
  `FERROUI_SCREENSHOT_GUARD=1`: in CI on `chore/screenshots`, on every
  `release/` branch, with the `screenshots` label (read when the run
  starts, and a label added later re-runs the capture) and on a manual run. A
  feature pull request that adds a state passes without its image, says the
  state's name in its body, and the refresh pull request before the tag
  draws it (`docs/release.md`).
- **Module lists are alphabetical.** Every top-level `mod` declaration of a
  file, `tests/it/main.rs` and the `view` list included, is in ascending order of its name, so two new modules land on
  different lines. Check: `scripts/checks/mod-order.sh`.
- **The journeys' page list is a slice in alphabetical order.** `PAGES` in
  `app/ferrohealth-ui-gallery/tests/it/journeys.rs` is a `&[&str]`, so no
  length changes with a page, and holds one page per line in ascending
  order, so two new pages land on different lines. Check:
  `scripts/checks/mod-order.sh`, which also refuses a sized array.
- **`affected.sh` names no journey module.** Every module of
  `app/ferrohealth-ui-gallery/tests/it/` runs whole when its file changes;
  the script names only the harness (`browser`, `main`, `stack`), which runs
  every journey, and the two modules that open no browser (`http`,
  `screenshots`). A new journey module needs no line there. Check: the
  script's `--self-test`.
- **The script modules are listed once.** `script::MODULES` in
  `crates/ferrohealth-ui/src/script.rs` holds one entry per module, the
  loader first and the rest in ascending order of the file name, so two
  new modules land in different places; the crate's `CLAUDE.md` and its `README.md` point at it instead of
  naming every module. Review-enforced.

## On a conflict anyway

Run `git fetch` and a signed `git merge origin/main`, keep both sides, run
the gates, and push your branch with a plain `git push`. Never rebase a
pushed branch and never force push, `--force-with-lease` included: the
merge queue squashes, so the merge commit never reaches `main`. A conflict
in one of the files above means a rule was broken; say so in the pull
request.
