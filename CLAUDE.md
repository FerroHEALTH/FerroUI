<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# CLAUDE.md

**FerroUI** is the React layer of the FerroHEALTH consoles and the FerroEHR
viewer: the npm package `@ferrohealth/ui`, the `@ferrohealth` shadcn
registry, and a gallery that shows every component in every brand, light
and dark. Each console is a Laravel for Rust app with Inertia, React 19,
shadcn on Base UI and Tailwind 4, and every flow view draws on React Flow
with elkjs (owner decision, 2026-12-18, #776; `docs/rendering-model.md`).

FerroUI in prose, `@ferrohealth/ui` in identifiers. Never name anything
`ferroui`.

## What the layer is

- **`@ferrohealth/ui`** holds what must look the same in every product:
  the tokens and the seven brand themes as Tailwind 4 CSS variables, the
  shadcn primitives, the app shell from shadcn's `sidebar-07`, status and
  lifecycle badges (shape, icon and word), the data table over TanStack
  with server-side paging, empty and error states, the sign-in block, the
  session watch, and the i18n provider with Dutch and English catalogs.
  Consoles pin it exactly.
- **The `@ferrohealth` registry** (`registry.json`, built by `shadcn
  build`) holds the blocks an app copies and adapts: layouts and pages.
- **shadcn first, our own code last**
  (`.claude/rules/console-design.md`): if shadcn has a piece, use theirs; our own code is only what is FerroHEALTH's.
- **The CSP** keeps `script-src` strict with a nonce and allows
  `style-src 'unsafe-inline'`. A console may run Inertia's SSR in Node.
- **Props are private**: history encryption, `no-store`, no prefetch, no
  browser telemetry carrying props, typed view models that redact
  (`docs/rendering-model.md`).

## Repo map

- `src/`: the package. `components/ui/` (shadcn primitives as shipped),
  `components/` (the family components), `hooks/`, `i18n/` (`en.ts`, the
  reference catalog, and `nl.ts`), `styles/`
  (`ferrohealth.css`, `themes/<brand>.css`, the contrast test) and
  `index.ts`, the exports.
- `registry/` and `registry.json`: the shadcn registry's blocks.
- `gallery/`: the Vite app that shows every component and block.
- `site/`: `@ferrohealth/site`, the package the public sites are built with
  (`site/README.md`), and its example site, which the `gallery` job opens in
  every brand.
- `agent-kit/`: the agent setup a console copies: Laravel for Rust's
  skills (vendored by `scripts/vendor/laravel-skills.sh`), the console
  playbook, the family skills, the `ui-implementer` and `ui-reviewer`
  agents and the hooks (`agent-kit/README.md`).
- `tests/e2e/`: Playwright with axe over the gallery, in CI only.
- `scripts/`: `checks/` (the guards), `release/` (the changelog, the
  milestone), `gh/` (the tracker helpers).
- `changelog.d/`: the changelog fragments, assembled into `CHANGELOG.md`
  by the release pull request (`docs/release.md`).
- `.github/`: CI with one required `conclusion` job, CodeQL, Scorecard,
  Dependabot, and the release lane with npm Trusted Publishing.
- `.claude/`: the working discipline (rules, agents, skills, hooks,
  memory).

## IMPORTANT hard rules

- **Family rules are in `.claude/memory/` (index `MEMORY.md`).** No
  legacy support is ever kept (`no-compat-shims.md`); build the proper
  solution even when it breaks an export (`no-half-solutions.md`).
- **The component rules are `.claude/rules/console-ui.md`.** Each product's
  own `console-ui.md` keeps only what is particular to it and points here.
- **Less text** (owner rule): a page shows its title, its controls and at
  most one short line.
- **The authorities are the specifications**: WCAG 2.2, WAI-ARIA 1.2 and
  the Authoring Practices, the HTML Living Standard and CSS, and each
  library's documentation at the pinned version. Never resolve a question
  from memory; where none governs, say "no specification governs this: our
  own design".
- **Never run a browser, Playwright, a container or an install script on a
  developer machine.** CI runs them (`.claude/rules/ci-cd.md`). Locally:
  `npm ci --ignore-scripts`, `npm run types:check`, `npm run lint`,
  `npm test`, `npm run build`.
- **Every dependency is pinned exactly**, checked against the npm registry
  the day it is added (`.claude/rules/npm-publishing.md`).
- **Comments follow `.claude/rules/comments.md`**; prose follows
  `.claude/rules/writing-style.md`.
- **Branches use conventional types**; every commit is signed; `main`
  takes changes only through pull requests and the merge queue.
- **NEVER add AI or Claude attribution** to a commit, PR, issue, comment or
  code comment.
- **Never weaken, skip, or delete a test** (`.claude/rules/testing.md`).
- **Keep the changelog** through a fragment under `changelog.d/`; never
  edit its `[Unreleased]` section.
- **Parallel pull requests share no lines**
  (`.claude/rules/parallel-prs.md`).
- **Look at every gallery screenshot** a change moves, from the CI
  artifact, before it merges.

## Licence

Business Source License 1.1 (`LICENSE`, `NOTICE`), Licensor Cadasto B.V.,
Change License Apache 2.0 four years after each version; every first-party
file carries `SPDX-FileCopyrightText: Cadasto B.V.` and
`SPDX-License-Identifier: BUSL-1.1`. A file taken from shadcn
keeps its MIT notice beside ours.

## Working discipline (`.claude/`)

- Rules: `writing-style`, `typescript-style`, `comments`, `testing`,
  `ci-cd`, `npm-publishing`, `issue-workflow`, `issue-relationships`,
  `project-board`, `vendored-inputs`, `console-ui` (the component rule
  set), `console-design` (the design source and the family rules), and
  `parallel-prs`.
- Agents: `implementer`, `spec-researcher`. Skills: `next-task`,
  `phase-done`, `phase-status`, `new-component`, `console-check`.
