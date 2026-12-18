<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

## What changed and why

<!-- Describe the change and the reason for it. Name what a console must change if an API breaks. -->

Closes #NNN

## Checklist

- [ ] Accessibility decisions cite WCAG 2.2, WAI-ARIA 1.2 or the Authoring Practices, not memory and not another library.
- [ ] Gates pass: `npm run types:check`, `npm run lint`, `npm test`, `npm run build` and `npm run registry:build`.
- [ ] I looked at every gallery screenshot a visible change moves (the `gallery-screenshots` artifact), in every brand, light and dark, and committed none.
- [ ] A new component has its own gallery page, and a piece shadcn has is shadcn's (`.claude/rules/console-design.md`).
- [ ] A release pull request says, per screen and per state, what was checked and what was fixed.
- [ ] Shell and workflow files are clean: `shellcheck --severity=style`, `actionlint`, `zizmor --min-severity=low .github/`.
- [ ] A fragment under `changelog.d/` records the change, if a console sees it (`changelog.d/README.md`); `CHANGELOG.md` is untouched.
- [ ] No patient data in a fixture, test, gallery row or example.
- [ ] Every commit is signed.
- [ ] No AI or assistant attribution anywhere in the commits or this PR.
