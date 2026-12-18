---
paths: ["**/*.ts", "**/*.tsx", "**/*.mjs", "**/*.sh"]
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Comments and documentation

Doc comments follow TSDoc (<https://tsdoc.org/>), the form TypeScript and
editors read. Comments rot fastest of anything in a repository, so essays in
code are banned. This file is the one home of the comment rules.

## The prime rule: a comment earns its lines

Code says what; a comment exists only for what the code cannot show: the
citation, the non-obvious why, the constraint. Everything else has a durable
home:

| Content | Home |
|---|---|
| Adjudications, conflicts between texts, history | the pull request or the issue |
| Design decisions | `.claude/rules/console-ui.md`, `CLAUDE.md`, the issue |
| Usage and contracts | the doc comment (`/** … */`) |
| What changed and why it is correct | the pull request, never the code |

**No change narration** ("previously", "now correctly", "the former X"). A
comment describes the code as it is (owner rule, 2026-11-23): write one
only when the code cannot say it, and rewrite it whole when the code
changes.

## Budgets

- `// NOTE:` is a citation plus one sentence, at most 3 lines.
- A plain `//` run is at most 8 lines. Longer prose is a doc comment or a
  record on the issue.
- `/* … */` is for doc comments alone (`/** … */`); a line comment
  explains code.

## Doc comments (`/** … */`)

- Every exported component, hook, type and constant has one.
- The first sentence is a short summary in the third person present
  ("Draws…", "Returns…") or a noun phrase for a type ("The tones a state
  takes.").
- Code in backticks; URLs in `<…>`.
- The current contract only, never history. Citations follow
  `spec-adherence.md`.

## Markers (the only ones)

- `// TODO(#NNNN): <what is missing>`: pending work, always with its open
  issue. Deferred work is a TODO, never prose.
- `// NOTE: <citation plus one sentence>`: a settled decision, citing its
  source or saying "no specification governs this: our own design".
- No other marker: `FIXME`, `HACK`, `XXX` and `WIP` are refused in review.

## Enforcement

- `scripts/checks/todo-issues.sh` (the `guards` job): every `TODO(#N)`
  names an open issue.
- oxlint (`npm run lint`) refuses a `console` call and the unsafe APIs of
  `typescript-style.md`.
- Review holds the rest: narration, budgets, summary phrasing.
