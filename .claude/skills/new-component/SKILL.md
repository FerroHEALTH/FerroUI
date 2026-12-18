---
name: new-component
description: Walks a FerroUI component from its issue to a merged change, shadcn first. Covers finding the shadcn block or OpenCash file to start from, adding it with the shadcn CLI, adapting it to the tokens and the catalogs, the export, the unit test, the gallery page in every brand light and dark, the registry entry for a block, and the changelog fragment. Use when an issue asks for a new or rebuilt component.
allowed-tools: Read, Grep, Glob, Bash, Edit, Write
argument-hint: "<issue number>"
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# /new-component

One component, end to end. The rules are `.claude/rules/console-ui.md` and
`.claude/rules/console-design.md`.

## Steps

1. **Read the contract.** Read the issue with
   `gh issue view <n> --json title,body,comments --jq '.title, .body, (.comments[] | "--- comment ---", .body)'`
   and its edges with `scripts/gh/rel.sh tree <n>`.
2. **Find the source.** Look for it in this order and write down which one
   you took:
   - a shadcn component or block (`shadcn-ui/ui`,
     `apps/v4/registry/`, the Base UI variants), read with `gh api` or a
     shallow clone in your scratch folder;
   - OpenCash's adaptation (`resources/js/components/`,
     `resources/js/layouts/`, `resources/js/lang/`);
   - only for what is FerroHEALTH's, our own code.
3. **Add it.** A shadcn primitive goes in with `npx shadcn@<pinned> add
   <name>` into `src/components/ui/`, unchanged but for tokens, words and
   the rules. A family component goes in `src/components/<name>.tsx`, a
   block for the registry under `registry/` with its `registry.json` item.
4. **Words.** Every word is a message in `src/i18n/en.ts` and
   `src/i18n/nl.ts`, in the component's group (§9).
5. **Export** it by name from `src/index.ts`, in alphabetical position.
6. **Test it** beside the code: role, accessible name, the words in both
   languages, and each state. A new token gets its contrast rows.
7. **Show it** on its own gallery page in `gallery/pages/`, in every brand,
   light and dark, with every state.
8. **Gate it locally:** `npm run types:check`, `npm run lint`, `npm test`,
   `npm run build`, `npm run registry:build`. No browser: CI runs Playwright
   with axe and uploads the screenshots; read the images your change moves.
9. **Changelog:** a fragment under `changelog.d/` naming the component and
   its source.
