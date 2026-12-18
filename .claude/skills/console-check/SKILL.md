---
name: console-check
description: Reviews a diff against the console UI rules of .claude/rules/console-ui.md (React on shadcn, typed props, the privacy of Inertia props, words from the catalogs, WCAG 2.2 AA). Runs the local gates, then walks every review-enforced rule over the changed lines and reports each finding with its file and line, the rule, why it matters and the fix. Use before opening a pull request that touches src/, gallery/ or registry/, or when reviewing one.
allowed-tools: Read, Grep, Glob, Bash
argument-hint: "[base ref, default origin/main] or a PR number"
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# /console-check

A review pass, not a fix: it reports, and the caller decides. The rules and
their citations are `.claude/rules/console-ui.md`; this skill says where to
look.

## Steps

1. **Take the diff.** With a PR number, run `gh pr diff <n>`. Otherwise run
   `git diff <base>...HEAD -- src gallery registry registry.json`, the base
   `origin/main` after a `git fetch`. Read each changed file whole.
2. **Run the local gates**: `npm run types:check`, `npm run lint`,
   `npm test`. Never a browser: CI runs Playwright and axe.
3. **Walk the review-enforced rules** over the changed lines.

   | Search | Ask (rule) |
   |---|---|
   | a new file under `src/components/ui/` | Is it shadcn's file as `shadcn add` wrote it, changed only for tokens, words and these rules (§0)? |
   | a new component | Does the PR name its shadcn block or OpenCash source (`console-design.md`)? |
   | `fetch(`, `axios`, `useEffect` loading data | Does it fetch data the handler did not send (§0)? |
   | `prefetch` | Prefetch is banned (`docs/rendering-model.md`) |
   | `dangerouslySetInnerHTML`, `href={`, `src={` | Is text rendered as text, and a URL's scheme checked (§0)? |
   | `localStorage`, `sessionStorage` | Is it the theme alone, never clinical data (§8)? |
   | a string literal in JSX or an `aria-label` | Is it a catalog message in both languages (§9)? |
   | a hex colour, `bg-[#`, `text-[#` | Use a token (§8) |
   | a colour carrying a state | Is there an icon and a word beside it (§4)? |
   | `key={index}` or `key={i}` | Use a stable key from the data (§2) |
   | a sort or slice of table rows | Paging and sorting are the server's (§5) |
   | a long help text | Less text: one short line, the rest behind a tooltip (§0) |

4. **Check the tests that should move with it:** a unit test beside a new
   component, a gallery page in every brand, light and dark, and a contrast
   row for a new token.
5. **Report.** One line per finding: `path:line`, the rule, why it matters
   in one sentence, and the fix. End with "clean" when there are none. Do
   not edit files.
