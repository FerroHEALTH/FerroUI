---
paths: ["src/**", "gallery/**", "registry/**", "registry.json"]
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# The design source and the family rules

No specification governs the design itself: our own design, held to WCAG
2.2 and WAI-ARIA 1.2 like every component (`spec-adherence.md`).

## Where a piece comes from

The rule of thumb (owner, 2026-12-18): if shadcn or OpenCash already has
it, use theirs.

1. **shadcn.** The components and blocks of the shadcn registry
   (`shadcn-ui/ui`, `apps/v4/registry/`, the Base UI variants): the
   sidebar blocks (`sidebar-07` is the shell), the login blocks, the
   data-table example, `dashboard-01`, the charts. Added with
   `npx shadcn@<pinned> add`, at the version `package.json` pins.
2. **OpenCash** (the owner's reference app): its layouts, `app-sidebar`,
   `nav-user`, theme provider, session watch, typed catalogs and its
   `app.css` mapping of brand tokens onto shadcn's variables.
3. **Our own code**, only for what is FerroHEALTH's: the brand themes, the
   status and lifecycle badges, the clinical displays and the flow layer.

A pull request that adds a piece names its source: the shadcn block or
component, or the OpenCash file.

## The family rules

A page that breaks one is a defect.

1. One home per thing: each object, setting and document is shown in full
   and changed on one page; others link to it.
2. No second sidebar: navigation inside a page is tabs, and a page with
   one or two sections has none.
3. No hover layout shift: hover and focus change paint only.
4. No link underlines in tables: a name in a table is ink, the row is the
   target.
5. The theme is set in the user menu and in the preferences, never in the
   header.
6. No key hints below 40 rem.
7. Destructive actions come last in a menu, after a separator, in the
   destructive tone, with an ellipsis when a confirmation follows.
8. The simplest design that does the job: ten items or fewer have no
   summary strip and no filter menus, three facts have no tabs.
9. Comfortable is the default density.
10. Times are relative in lists with the full timestamp in a tooltip, and
    absolute in records and revisions.
11. A state is a shape, an icon and a word together.
12. Every mark keeps its meaning under forced colours.
13. Less text: a title, the controls and at most one short line.
