---
name: package-name
description: "The npm package is @ferrohealth/ui and the shadcn registry @ferrohealth; ferroui is never used as a name"
metadata:
  type: project
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

The package is `@ferrohealth/ui` on npm, and the shadcn registry is
`@ferrohealth`. The repository is `FerroHEALTH/FerroUI`, and FerroUI is the
name in prose.

**Why:** `ferroui` on crates.io belongs to an unrelated project (owner,
2026-10-18), and the family publishes under its own scope.

**How to apply:** never name a package, a registry or an export `ferroui`.
Consoles depend on `"@ferrohealth/ui": "X.Y.Z"`, pinned exactly.
