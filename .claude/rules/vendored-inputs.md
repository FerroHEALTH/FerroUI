<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Vendored inputs: fetched by a committed script, verbatim, with provenance

FerroUI vendors one external file: shadcn's base stylesheet
(`src/styles/vendor/shadcn/tailwind.css`), which `ferrohealth.css` imports
so the package ships it with the tokens. Icons come from `lucide-react`, a
pinned dependency, and are not vendored.

## Rules

- **Every vendored file is copied by a committed script**
  (`scripts/vendor/shadcn-css.sh`) from the pinned `shadcn` package in
  `node_modules`, never by hand. Its `--check` mode fails when the copy
  differs from the pinned package.
- **Vendored files are verbatim**: never edited. A change the package needs
  goes into `ferrohealth.css`, after the import.
- **Every vendored tree carries a `PROVENANCE.md`** (the source, the pinned
  version, the sha256, the licence and how to refresh it) and the upstream
  licence file beside it (`LICENSE.md`, MIT for shadcn).
- **Bumping the pin** is a deliberate change: bump `shadcn` in
  `package.json`, run the script, and read the diff in the gallery.
