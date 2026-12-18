<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->
<div align="center">

<img src="assets/brand/ferroui-lockup-auto.svg" alt="FerroUI" width="220">

**The React layer every FerroHEALTH console is built from.**

[What it provides](#what-it-provides) ·
[Install](#install) ·
[Rendering model](docs/rendering-model.md) ·
[Licensing](https://ferrohealth.eu/docs/licensing.html)

**Project**<br>
[![Release](https://img.shields.io/github/v/release/FerroHEALTH/FerroUI?sort=semver&logo=github&label=release)](https://github.com/FerroHEALTH/FerroUI/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/FerroHEALTH/FerroUI/ci.yml?branch=main&logo=githubactions&logoColor=white&label=CI)](https://github.com/FerroHEALTH/FerroUI/actions/workflows/ci.yml)
[![License: BUSL-1.1](https://img.shields.io/badge/License-BUSL--1.1-blue?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgZD0iTTEyIDN2MThNNyAyMWgxME00IDdoMTZNNCA3TDEgMTRhMyAzIDAgMCAwIDYgMFpNMjAgN2wtMyA3YTMgMyAwIDAgMCA2IDBaIi8%2BPC9zdmc%2B)](LICENSE)
[![npm](https://img.shields.io/npm/v/@ferrohealth/ui?logo=npm&label=npm)](https://www.npmjs.com/package/@ferrohealth/ui)

**Quality and security**<br>
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/FerroHEALTH/FerroUI?label=openssf%20scorecard&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgZD0iTTEyIDJsOCAzdjZjMCA1LTMuNSA5LjUtOCAxMS00LjUtMS41LTgtNi04LTExVjVaTTguNSAxMmwyLjUgMi41IDQuNS01Ii8%2BPC9zdmc%2B)](https://scorecard.dev/viewer/?uri=github.com/FerroHEALTH/FerroUI)
[![CodeQL](https://img.shields.io/github/actions/workflow/status/FerroHEALTH/FerroUI/codeql.yml?branch=main&logo=github&label=CodeQL)](https://github.com/FerroHEALTH/FerroUI/actions/workflows/codeql.yml)
[![Signed releases](https://img.shields.io/badge/releases-signed-brightgreen?logo=github)](docs/release.md)
[![SLSA Build L3](https://slsa.dev/images/gh-badge-level3.svg)](docs/release.md)

</div>

## What FerroUI does

Every FerroHEALTH product comes with a web console. FerroUI is the set of
React building blocks those consoles are made from, so they look and behave
alike in seven brand colours, light and dark, and meet WCAG 2.2 AA.

It is built on [shadcn](https://ui.shadcn.com/) with Base UI and Tailwind
4. Each console is a Laravel for Rust app that draws its pages with Inertia
and React ([rendering model](docs/rendering-model.md)).

## What it provides

- **`@ferrohealth/ui`** on npm: the tokens and brand themes; the console
  frame (shadcn `sidebar-07` with the product switcher, the user menu, the
  command menu and the keyboard shortcuts); the pages every console has
  (sign-in, signed out, session expired, 403, 404, unavailable, loading,
  empty, Preferences, Help, Settings and the audit trail); the building
  blocks of a page (page header, needs attention, stat cards, one chart, the
  server-paged data table, detail tabs, confirm dialogs, form fields, the
  masked identifier); the session watch; Dutch and English words; and, under
  `@ferrohealth/ui/flow`, the flow layer on React Flow and elkjs. The
  [API](docs/api.md) lists every export and its props.
- **The `@ferrohealth` shadcn registry**: page blocks a console copies and
  adapts.
- **The gallery**: every page and block once, light and dark, at desktop
  and phone width.
- **The [agent kit](agent-kit/README.md)**: the Laravel for Rust skills at
  the pinned version, the console playbook, the family skills, the UI agents
  and the hooks a product copies into its repository when its console moves.

## Install

`@ferrohealth/ui` publishes on npm from 0.8.0 on. Pin it exactly:

```sh
npm install --save-exact @ferrohealth/ui
```

Import the tokens after Tailwind, then your product's theme, and name the
brand on `<html data-brand="ferropix">`:

```css
@import "tailwindcss";
@import "@ferrohealth/ui/styles.css";
@import "@ferrohealth/ui/themes/ferropix.css";
```

A page block is copied in with the shadcn CLI once `components.json` names
the registry ([rendering model](docs/rendering-model.md)):

```sh
npx shadcn add @ferrohealth/console-layout
```

## Security and accessibility

- Every release is published from CI with npm provenance and carries an
  SBOM of its locked dependency tree.
- Every colour pairing of every theme meets WCAG 2.2 AA, held by a test,
  and axe checks every gallery page in CI.
- Report a vulnerability privately as the [security policy](SECURITY.md)
  describes.

## Part of FerroHEALTH

FerroHEALTH is a family of servers for health data, each its own product:
FerroEHR, FerroBRIDGE, FerroFED, FerroPIX, FerroTERM, FerroTASK and
FerroSMART. FerroUI is the shared layer their consoles draw with.

## Support and licence

[SUPPORT.md](SUPPORT.md) says where to ask. Read
[CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request.

Business Source License 1.1 ([LICENSE](LICENSE), [NOTICE](NOTICE)), with
Apache License 2.0 as the Change License four years after each version.
Code taken from shadcn keeps its MIT notice. The
[licensing page](https://ferrohealth.eu/docs/licensing.html) says when you
need a commercial licence from Cadasto B.V.
