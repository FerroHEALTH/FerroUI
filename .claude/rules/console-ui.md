---
paths: ["src/**", "gallery/**", "registry/**", "tests/**", "registry.json", "components.json", "package.json"]
---

<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# Console UI rules (FerroUI, and every FerroHEALTH console)

The one component rule set of the FerroHEALTH consoles and the FerroEHR
viewer. Each console's own `console-ui.md` keeps only what is particular to
it (its pages, its session, its catalog) and points here. The stack and its
ground are `docs/rendering-model.md` (owner decision, 2026-12-18, #776).
The oracles are WCAG 2.2, WAI-ARIA 1.2 and the Authoring Practices, the
HTML Living Standard and CSS, and for each library its documentation at the
pinned version: React, Inertia (through `laravel-rust`'s
`docs/inertia.md`), shadcn, Base UI, Tailwind, TanStack Table, React Flow.
Never resolve a question from memory.

## 0. The mandates

- **shadcn first.** A piece comes from a shadcn component or block as
  shadcn ships it, and only then from our own code (`console-design.md`). A generated shadcn file changes only
  to apply the tokens, the words and these rules.
- **The server decides what a page shows.** Data arrives as props from the
  handler. A component never fetches data the handler did not send, and the
  library defines no route.
- **Privacy of props** is `docs/rendering-model.md` § Inertia props and
  privacy: history encryption, `no-store`, no prefetch, no browser telemetry
  carrying props, typed view models that redact, no patient identifier in a
  URL, no clinical data in browser storage.
- **No `dangerouslySetInnerHTML`.** Text from data renders as text. A URL
  built from data has its scheme checked before it goes in `href` or `src`.
- **No user-visible string outside the catalogs** (§9).
- **Less text** (owner rule). A page shows its title, its controls and at
  most one short line. An explanation that is needed goes behind a Tooltip
  or an info icon. Messages are short and say what to fix.

## 1. The CSP

`script-src` carries a nonce per response and no `'unsafe-eval'`;
`style-src` allows `'unsafe-inline'` for the positioned elements of React
Flow and Base UI. No component writes a `<style>` element built from data,
and no library that needs `eval` or `new Function` enters the tree.

## 2. Components

- `src/components/ui/` holds the shadcn primitives (style `base-vega`, on
  Base UI) as `shadcn add` writes them, with the family's token classes where a stock class
  fails contrast (the primary hover, text in the link colour). `src/components/` holds the family
  components built from them. Each is a named export of the package root.
- A component takes its data as typed props and its words from the i18n
  provider. It keeps no state the server must know.
- A list's items carry a stable key from the data, never an index.
- An error never renders as nothing: a refusal shows its status and what to
  fix (`ErrorState`), and an empty list shows `EmptyState`.
- No non-determinism in a render: no random id outside React's `useId`, no
  clock read during render.

## 3. The shell

The shell (`AppShell`) is shadcn's `sidebar-07` block on `SidebarProvider`
and `SidebarInset`, with a skip link. The sidebar holds the product switcher
in its header (every console of the site, the current one checked), the
product's navigation with sub-items and counts, Settings (the Lucide cog) and
Help, and the user menu in its footer: Profile, Preferences, Language,
Theme, Keyboard shortcuts and Log out. The top bar holds the sidebar
trigger, the breadcrumb, an optional status pill and the search button,
at least 16 rem wide, that opens the command menu (`command`, ⌘K). Below
48 rem the sidebar is a sheet with the account laid out inline. The session watch
(`useSessionWatch`) sends a signed-in page to sign-in once
the session the server reported has ended, across tabs.

## 4. Status and lifecycle

A state is a shape, an icon and a word together, never a colour alone
(WCAG 2.2 SC 1.4.1): `StatusBadge` takes a tone (`ok`, `warn`, `bad`,
`info`, `neutral`) and a word, and draws the tone's Lucide icon beside it.
A lifecycle state maps to a tone in the console, never in the badge.

## 5. Tables and paging

`DataTable` wraps TanStack Table as shadcn's data-table example does, with
paging and sorting on the server (`manualPagination`, `manualSorting`):
the page asks the handler for the next window, and the client never sorts
or slices what it was not sent. Page size choices are 25, 50 and 100. The
range names the rows on the page ("1 to 25 of 312"). Headers are real
`<th>` with `aria-sort` on a sorted column; numbers align right with
tabular figures. A table wider than its card scrolls inside it, never the
page (SC 1.4.10).

## 6. Forms

- Forms post through Inertia; the server validates and its errors map to
  their field through shadcn's `Field`. Client checks are a convenience.
- Every control has a label; help and errors are tied with
  `aria-describedby`; a result is announced in a live region (sonner).
- Sign-in is a shadcn `login` block with one provider button (OpenID
  Connect through FerroSMART), and a basic form only where a product's
  configuration asks for it, with the `username` and `current-password`
  autocomplete tokens.

## 7. Accessibility

The bar is WCAG 2.2 AA in the light and the dark theme of every brand:
4.5:1 for text, 3:1 for a control edge and the focus ring, held by the
contrast test over the tokens (`src/styles/contrast.test.ts`) and by axe in
the gallery's Playwright run. Keyboard operable with a visible focus that
the sticky header never covers (SC 2.4.11); targets at least 24 by 24 px;
motion respects `prefers-reduced-motion`; a page reflows at 320 px. A known
axe violation is fixed, never excluded.

## 8. Tokens, themes and type

- shadcn's variables (`--background`, `--foreground`, `--primary`,
  `--muted`, `--border`, `--ring`, `--sidebar-*`, `--chart-*` and the rest)
  are set from the family tokens in `src/styles/ferrohealth.css`, plus the
  status tones `--ok`, `--warn`, `--bad`, `--info`, `--neutral` with their
  grounds. A component uses a token, never a hex value.
- A brand is one file under `src/styles/themes/`, setting the accent
  tokens for light and dark. The seven brands are FerroBRIDGE, FerroEHR,
  FerroFED, FerroPIX, FerroSMART, FerroTASK and FerroTERM
  (`.claude/memory/brand-palettes.md`).
- Dark mode is shadcn's `.dark` class on `<html>`, set with `data-theme`
  by the theme provider, after shadcn's Vite dark mode. The choice (`system`, `light`,
  `dark`) is kept in `localStorage` and applied by a nonce'd script before
  the first paint.
- Icons are `lucide-react`, `aria-hidden` beside their word. An icon never
  carries meaning alone.

## 9. Words and locales

The catalogs are typed message objects in TypeScript, one per language.

- **One catalog per language.** `src/i18n/en.ts` is the reference and
  defines the `Messages` type; `src/i18n/nl.ts` satisfies it, so a missing
  word fails the type check. Dutch and English ship.
- **The locale comes from the server.** The console shares `locale` on
  every page; its layout wraps the page in `I18nProvider` with it, and
  `useMessages()` returns the catalog. The root document's `lang` follows
  it (SC 3.1.1).
- **A count is a function.** A message that takes a number is
  `(n: number) => string`, and picks its form with `Intl.PluralRules` for
  the catalog's language.
- **Numbers and dates** go through `Intl.NumberFormat` and
  `Intl.DateTimeFormat` in the page's locale (`useFormat()`).
- **A console catalogs its own words the same way**, in its own
  `resources/js/lang/`. Validation messages arrive from the server as keys
  of the catalog.
- No text sits in a fixed width: Dutch runs longer than English.

## 10. Testing and gates

`npm run types:check`, `npm run lint`, `npm test` (Vitest under jsdom) and
`npm run build`; the contrast test runs in Vitest. The gallery's
Playwright run captures every component in every brand, light and dark, at
1440 and 390 px, with axe (WCAG 2.2 A and AA tags) on every page. It runs
in CI only, never on a developer machine (`ci-cd.md`).

## 11. Quality

- **One owner.** A component a console needs and FerroUI lacks is built
  here, generic, in the gallery for every brand, light and dark, tested and
  contrast-checked; never a one-off in a console.
- **Look at the screens.** Every change that moves a pixel is looked at in
  the gallery screenshots CI uploads before it merges.
