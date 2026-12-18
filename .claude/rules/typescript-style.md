---
paths: ["src/**", "gallery/**", "registry/**", "tests/**", "*.ts", "*.tsx"]
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# TypeScript and React style

Applies to every hand-written `.ts` and `.tsx` file. No specification governs the style:
our own design, held to the TypeScript, React and Tailwind documentation at
the pinned versions.

## TypeScript

- `strict` stays on. No `any`, no non-null `!`, no cast that lies, `import
  type` for a type. A suppression carries its reason at the smallest scope;
  relaxing a compiler or lint setting needs the owner.
- `npm run types:check` (tsc) and `npm run lint` (oxlint, then oxfmt
  --check) are the gate, with warnings denied. `.oxlintrc.json` and
  `.oxfmtrc.json` hold the settings; shadcn's files under
  `src/components/ui/` are left out of both, so they stay as shipped.
- A closed set is a union of string literals or a `const` array with its
  type (`type Tone = 'ok' | 'warn' | 'bad' | 'info' | 'neutral'`), named as
  the domain names it.
- Every exported component, hook and type has a one-line doc comment that
  says what it is; comments follow `comments.md`.
- No `console.log` in `src/`. No `eval`, no `new Function`, no
  `dangerouslySetInnerHTML`.

## React

- Function components and hooks only. A component's props are one typed
  object; children are `ReactNode`.
- A hook's effect cleans up what it started (a timer, a listener, a
  channel).
- State the server must know lives on the server; a component holds only
  what the screen needs between two requests.
- Class names are joined with `cn`, the npm package shadcn's Base UI
  styles import. A component uses a token class, never a hex value or an arbitrary
  colour.

## Files

- One component per file, named in kebab case as shadcn names its files
  (`status-badge.tsx`), exported by name, never by default.
- A file stays under 400 lines; past that it splits by concern.
- Tests sit beside the code (`status-badge.test.tsx`).
- No `utils`, `helpers` or `common` module; a module is named for what it
  holds.

## Code is written once

Two copies that change for the same reason move to one owner in the same
change; two pieces with different reasons to change stay apart, however
alike they read. One copy is fine, two are looked at, three are extracted.
Review holds it.

## No Python, anywhere

The tooling languages are bash and TypeScript. Reach for `jq`, `awk`,
`sed`, `grep` or a Node script.
