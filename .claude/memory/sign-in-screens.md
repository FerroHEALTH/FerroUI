---
name: sign-in-screens
description: "Sign-in is a shadcn login block with one provider button (OpenID Connect through FerroSMART), and a basic form only where a product's configuration asks for it"
metadata:
  type: feedback
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

The sign-in block of `@ferrohealth/ui` comes from a shadcn `login` block.
It shows one provider button, the OpenID Connect sign-in through
FerroSMART, and the basic username and password form only where a product's
configuration asks for it, with an "or" divider when both show.

**Why:** the owner, 2026-10-18 and 2026-12-18: the family signs in through
FerroSMART, and the screen takes its look from shadcn.

**How to apply:** the button starts the authorization redirect, a full
navigation; the form posts through Inertia with the `username` and
`current-password` autocomplete tokens. Sign-out clears Inertia's
encrypted history.
