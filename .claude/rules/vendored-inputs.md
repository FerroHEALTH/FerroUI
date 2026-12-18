<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Vendored inputs: fetched by a committed script, verbatim, with provenance

FerroUI vendors two external trees:

- shadcn's base stylesheet (`src/styles/vendor/shadcn/tailwind.css`), which
  `ferrohealth.css` imports so the package ships it with the tokens,
  copied by `scripts/vendor/shadcn-css.sh` from the pinned `shadcn`
  package in `node_modules`;
- Laravel for Rust's eight Agent Skills (`agent-kit/.agents/skills/`),
  which the agent kit hands to every console, copied by
  `scripts/vendor/laravel-skills.sh` from the starter kit `laravel/rust`
  at the commit the row "Laravel for Rust" of `docs/VERSIONS.md` names.

Icons come from `lucide-react`, a pinned dependency, and are not vendored.

## Rules

- **Every vendored file is copied by a committed script**, never by hand.
  Its `--check` mode fails when the copy differs from the pinned source or
  the provenance records another pin; CI runs both checks.
- **Vendored files are verbatim**: never edited. A change the stylesheet
  needs goes into `ferrohealth.css`, after the import; family guidance for
  consoles goes into `agent-kit/skills/` or the playbook.
- **Every vendored tree carries a `PROVENANCE.md`** (the source, the pinned
  version, the licence and how to refresh it) and the upstream licence file
  beside it (`LICENSE.md`, MIT for both).
- **Bumping a pin** is a deliberate change: move the pin, run the script,
  and read the diff (in the gallery for the stylesheet, against the
  playbook for the skills).
