---
name: brand-palettes
description: "Each product keeps its own accent: BRIDGE indigo, FED azure, EHR ferro red-brown, TERM teal, PIX plum, SMART its yellow with bronze for text on light, TASK emerald; a shade moves only when it fails WCAG 2.2 AA, and the change says so"
metadata:
  type: project
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

Owner decision, 2026-10-18: FerroBRIDGE keeps indigo, FerroFED its azure
accent, FerroTERM its teal. FerroEHR takes the ferro of its logo and the
approved canvas (owner, 2026-12-18): ferro `#B7431B` on light and ember
`#D97742` on dark (`src/styles/themes/ferroehr.css`, FerroHEALTH/FerroEHR
`assets/brand/tokens.css`, FerroUI #927). Each product's theme matches the
`accent` of its canvas screens. FerroPIX, the fifth console, takes the plum of its own brand tokens
(`src/styles/themes/ferropix.css`). FerroSMART takes its own yellow `#FBBF24`, with
bronze `#78350F` for text, links and the focus on a light ground, where
the yellow (1.6:1) is only a fill carrying ink (`src/styles/themes/ferrosmart.css`,
FerroHEALTH/FerroSMART `assets/brand/tokens.css`, FerroUI #686,
2026-11-17). FerroTASK takes the emerald of its "Emerald & Iron",
`#065F46` on light and emerald-light `#34D399` on dark, both unmoved
(`src/styles/themes/ferrotask.css`, FerroHEALTH/FerroTASK `assets/brand/tokens.css`,
FerroUI #726, 2026-12-15). The default theme with no brand is the
FerroHEALTH steel.

**How to apply:** a theme file under `src/styles/themes/` sets the accent
tokens for light and dark and nothing else. A palette change that fails
`src/styles/contrast.test.ts` moves the smallest shade that passes and names
the move in the pull request.
