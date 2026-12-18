---
name: reactive-console-ui
description: Every console and the FerroEHR viewer is Laravel for Rust with Inertia, React 19, shadcn on Base UI and Tailwind 4, flows on React Flow with elkjs; FerroUI is the family's React layer (owner, 2026-12-18, FerroUI #776)
metadata:
  type: feedback
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

The owner decided on 2026-12-18 (FerroUI #776) that every FerroHEALTH
console and the FerroEHR viewer is built on Laravel for Rust
(`laravel-rust`, for the console or viewer app only) with Inertia, React
19, shadcn on Base UI and Tailwind 4, and every flow view on React Flow
with elkjs. FerroUI is the React layer they share: the npm package
`@ferrohealth/ui` and the `@ferrohealth` shadcn registry.

**Why:** the owner judged the consoles' look and feel not good enough, and
OpenCash, built on this stack, is the bar. React Flow is the standard for
flow views.

**How to apply:**
- Take every piece from shadcn first, then from OpenCash, and write our own
  only for what is FerroHEALTH's (brand themes, status badges, clinical
  displays, the flow layer).
- The CSP keeps `script-src` strict with a nonce and allows
  `style-src 'unsafe-inline'`, which React Flow and Base UI need.
- A console may run Inertia's SSR as a Node process in its runtime image.
- Props follow the privacy rules of `docs/rendering-model.md`: history
  encryption, `no-store`, no prefetch, no browser telemetry carrying props,
  typed view models that redact.
- The order: FerroPIX, then FerroTERM, then FerroBRIDGE, FerroFED,
  FerroTASK and the FerroEHR viewer; FerroSMART's pages last.
