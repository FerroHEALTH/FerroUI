<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Versions

## Runtime and libraries

`package.json` pins every dependency exactly and `package-lock.json` locks
the tree; Node is pinned in `.node-version`, which CI reads. The versions
were read from the npm registry on 2026-12-18.

| Piece | Pin |
|---|---|
| Node | `26.15.0` (`.node-version`); the package needs `>=22.14.0`, npm Trusted Publishing's floor |
| React, React DOM | `19.3.1` (a peer dependency, `^19.3.0`) |
| Tailwind CSS | `4.3.5` |
| Base UI (`@base-ui/react`) | `1.9.0` |
| shadcn | `4.24.1` (the CLI and the vendored stylesheet) |
| TanStack Table | `9.3.1` |
| lucide-react | `1.94.0` |
| TypeScript | `7.1.2` |
| Vite, Vitest | `8.4.4`, `5.1.2` |
| oxlint, oxfmt | `1.98.0`, `0.83.0` |
| Playwright, axe | `1.66.1`, `@axe-core/playwright` `4.14.1` (CI only) |
| Laravel for Rust | `laravel-rust` `0.5.0`, the version every console pins (`=0.5.0`); the agent kit's skills come from the starter kit `laravel/rust` at tag `v0.5.0`, commit `2b825621c61a6118256dcc3186a084f18ef2da4b` |

## CI tools

The CI tools a workflow installs (zizmor, actionlint, shellcheck, syft and
the Playwright browsers) are pinned in the workflow step that runs them.
