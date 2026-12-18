---
name: ferroui
description: "Every console draws in @ferrohealth/ui, pinned exactly; one uniform design, shared components, the consoles move together with every release, screenshots read, no user-visible string outside the catalogs"
metadata:
  type: project
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

Every FerroHEALTH console ([[family-architecture]]) draws in FerroUI's
React layer, `@ferrohealth/ui` on npm, pinned exactly (`"X.Y.Z"`), and takes
blocks from the `@ferrohealth` shadcn registry ([[reactive-console-ui]]).

- **One uniform design.** shadcn's components and blocks, the family
  tokens and one brand palette per product, so the consoles read as one
  family.
- **Shared, never single use.** A component a console needs and FerroUI
  lacks is filed on FerroUI (label `component`) and built here, never as a
  local one-off.
- **The consoles move together.** A FerroUI release reaches every console
  that has moved to the React layer through a pin-bump pull request in
  each, merged together.
- **Look at the screens.** Every change that moves a pixel is looked at in
  the screenshots CI captures, at 1440 and 390 px, light and dark, before
  it merges.
- **No user-visible string outside the catalogs.** Dutch and English ship,
  as typed TypeScript catalogs (`console-ui.md` §9).
