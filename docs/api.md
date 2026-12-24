<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# The `@ferrohealth/ui` API

Every export comes from the package root, `@ferrohealth/ui`. A component reads
its own words from `I18nProvider({ locale, timeZone, dateFormat })`, all three
chosen on the server: the words follow the language (English and Dutch; any
other BCP 47 tag draws the package's words in English), and dates and numbers
follow the tag, the IANA time zone and the `DateFormat` (`medium`, `short` or
`iso`).
Its links go through `LinkProvider`, so a console passes Inertia's `Link` once.
Wrap the app in `ThemeProvider`; its optional `onChange(theme)` saves the
choice per person, and its `density` (`comfortable`, the default, or
`compact`, the person's saved choice) sets `data-density` on `<html>`, which
tightens table rows and items.

A brand theme sets five tokens over the defaults: `--fh-accent` (links, the
focus ring), `--fh-accent-tint`, `--fh-fill` (the primary button and the
active item), `--fh-fill-hover` (the primary under the pointer, opaque and
moved away from the text) and `--fh-fill-ink` (the text on both). Draw text in
the brand colour with `text-link`, never `text-primary`: a fill need not be a
text colour. The contrast test holds every pair, at rest and under the
pointer, to 4.5:1 in every brand, light and dark.

No component reads data on its own: every value arrives as a prop from the
server's view model, so the server decides what a page may show.

## The frame

`AppShell` draws the console around a page: shadcn's `sidebar-07` sidebar on
`dashboard-01`'s inset, the top bar, the command menu, the shortcuts dialog,
the skip link and the toaster. The main area takes the room beside the
sidebar, so a wide table or a long line scrolls inside its own block.

```tsx
<AppShell
    product={{ id: 'ferropix', name: 'FerroPIX', logo: <img src={logo} alt="" />, href: '/' }}
    products={siteProducts}
    organisation="Acme Hospital"
    nav={[{ label: 'Work', items: [
        { title: 'Overview', href: '/', icon: <LayoutGridIcon />, isActive: true },
        { title: 'Review queue', href: '/queue', icon: <GitCompareIcon />, count: 37 },
        { title: 'Domains', icon: <BuildingIcon />, defaultOpen: true,
          items: [{ title: 'Identifier domains', href: '/domains', count: 3 }] },
    ] }]}
    links={{ settingsHref: '/settings', helpHref: '/help' }}
    account={{
        viewer: {
            kind: 'person',
            user: { name: 'Sam Example', email: 'sam@acme.example', role: 'Data steward' },
            profileHref,
            signOut: { action: '/logout', fields: { _token: csrfToken } },
        },
        preferencesHref: '/preferences',
        languages, language: 'en', onLanguageChange,
    }}
    crumbs={[{ title: 'Persons', href: '/persons' }, { title: 'Jordan Sample' }]}
    status={{ tone: 'ok', label: 'Database up' }}
    commands={sections}
    shortcuts={groups}
    singleKeyShortcuts={preferences.singleKeyShortcuts}
    onNavigate={(href) => router.visit(href)}
>
    {page}
</AppShell>
```

| Prop | What it is |
|---|---|
| `product` | `ShellProduct` `{ id, name, logo, href }`: this console. |
| `products` | Every console of the site, this one included, for the product switcher in the sidebar header. One or none draws a plain brand row. |
| `organisation` | The line under the product name. |
| `nav` | `NavGroup[]`, each `{ label?, items }`. A `NavItem` has `title`, `icon?`, `count?`, `isActive?`, and either `href` or sub-items `items` with `defaultOpen?`. |
| `links` | `{ settingsHref?, helpHref, active? }`: Settings (a cog) and Help at the foot of the sidebar. |
| `account` | `{ viewer, preferencesHref, languages, language, onLanguageChange }` for the user menu: Profile, Preferences, Language, Theme (Light, Dark, System), Keyboard shortcuts and Log out. `viewer` is a signed-in person, `{ kind: 'person', user, profileHref, signOut }` with `user` a `ShellUser` `{ name, email?, role? }`, or a visitor of a console that reads without a session, `{ kind: 'visitor', signInHref }`, whose menu has no Profile and ends in Sign in, a full page load to `signInHref`. `signOut` is `{ action, fields? }`: Log out submits a real POST form to `action` with `fields` (such as the CSRF token) as hidden inputs, so the browser follows the session's redirect to the provider's end-session endpoint. |
| `crumbs` | `Crumb[]` `{ title, href? }`; the last one is the page. |
| `status` | Optional `{ tone, label }` pill in the top bar. |
| `commands` | `CommandSection[]` `{ heading, entries, note? }`; an entry is `{ id, title, description?, icon?, keywords? }` with `href` or `onSelect`, or `{ id, action: 'shortcuts', icon?, keywords? }`, which the shell answers with its keyboard shortcuts dialog, titled "Keyboard shortcuts" and showing `?` while single-key shortcuts are on. |
| `commandQuery`, `onCommandQueryChange` | Give both to search on the server; without them the menu filters its own entries. |
| `shortcuts` | `ShortcutGroup[]` `{ heading, shortcuts: [{ label, keys }] }` for the dialog `?` opens. |
| `singleKeyShortcuts` | Whether `?` and the other single keys act. Defaults to true. |
| `goTo` | `{ key, href, label }[]`: `g` then `key` visits `href` through `onNavigate`, never while typing and only while `singleKeyShortcuts` is on; the shortcuts dialog lists them under "Go to". |
| `onNavigate` | Called with an entry's `href`. |
| `notice` | Optional band above every page's content, a `NoticeBand`. |

`NoticeBand({ lead, children, action? })` is the warning band a console raises
above every page, such as while its server runs as a sandbox: shadcn's `Alert`
in the warn tone of the status badges (4.5:1 in every brand, light and dark),
a triangle, the bold `lead`, one line and `action`, an outline button at the
right that wraps under the line on a phone.

```tsx
<AppShell {...frame} notice={
    <NoticeBand lead="Sandbox:" action={<a href="/server" className={buttonVariants({ variant: 'outline', size: 'sm' })}>Review</a>}>
        2 production safeguards are open.
    </NoticeBand>
}>
```

Below 768 px the top bar holds the menu button, the logo, the page and the
search, and the sidebar opens as a sheet with the account laid out inline.
`useShellActions()` gives a page inside the shell `{ showShortcuts,
showCommandMenu }`. `toast` (sonner) is exported; the shell mounts its
`Toaster`. A notice takes a second line and an action, `toast(title, {
description, action: { label, onClick } })`: the line in the muted ink and
the action as an outline `xs` button at the right (BRIDGE-Toast).

`ProductMark({ product })` draws the mark of a product of the family
(`familyProducts`: `ferrobridge`, `ferroehr`, `ferrofed`, `ferropix`,
`ferrosmart`, `ferrotask`, `ferroterm`) on its own tile, its light icon in a
light theme and its dark icon in a dark one, for a `ShellProduct`'s `logo`.

`withConsolePage(headers, page)` returns a visit's headers with the page it
leaves in `Console-Page`, its path and its query, so a refused form goes back
to its own page under `Referrer-Policy: no-referrer`. The server reads it with
`ferrohealth-server`'s `console_page::referer`. A console sets it once:

```tsx
void createInertiaApp({
    defaults: {
        visitOptions: (_href, options) => ({ headers: withConsolePage(options.headers, window.location) }),
    },
});
```

## Pages without a signed-in user

- `SignInPage({ product, organisation, language, provider?, basic?, hint?, demoAccount? })`:
  one button for the provider (`SignInProvider`, `{ name, href }`), and the
  basic form where `basic` (`BasicSignIn`, `{ onSubmit(values), error?, processing? }`)
  is given, below an "or". Without `provider` the page draws the basic form
  alone, its button the primary one; the props (`SignInMethods`) require
  `provider`, `basic` or both. `values` is `SignInValues` `{ username, secret }`.
  A public sandbox passes `demoAccount` (`DemoAccount`, `{ username, secret,
  note?, links? }`, each link `{ label, href }`): a block above the card shows
  both values as text with a button that copies each and says so, then the note
  and the links. The page mounts the `Toaster` for it, so a console adds none.
  The values are public, so they come from the operator's configuration of a
  sandbox and never from a real account.
- `SignedOutPage({ product, line, signInHref, language, hint? })` and
  `SessionExpiredPage` with the same props.
- `SignInStoppedPage({ product, language, code, retry, signInHref, hint? })`:
  a sign-in that `ferrohealth-session` stopped. `code` is a `SignInStop`
  (`signInStops`: `not_configured`, `no_sign_in_pending`, `state_mismatch`,
  `no_code`, `no_launch`, `untrusted_issuer`, `rejected`, `not_completed`,
  `full`, `store`), one for each `Stopped` reason, with the words for each
  in English and Dutch. With `retry` (the session's `Stopped::retry`) it
  offers "Try again" to `signInHref`.
- `language` is `AuthLanguage` `{ languages, language, onLanguageChange }`.
  `AuthLayout({ product, language, hint?, size?, above?, children })` and
  `AuthHeading({ icon?, title, line? })` draw a console's own page of this
  kind.
- `size` is `AuthSize`: `sm` (24 rem, the default), `md` (28 rem) or `lg`
  (32 rem, a consent or a launch picker). Every page above takes it too.
  `above` is drawn between the product and the card, such as a launch's
  `Stepper orientation="horizontal"`.

## Pages outside a console

- `OpenPageLayout({ product, language, organisation?, signOut?, children })`:
  a page a signed-in person reaches without a console, such as the apps
  connected to their account (canvas SMART-ConnectedApps). A header row
  holds the product (`AuthProduct`), " · organisation" from 40 rem up, the
  language choice (`AuthLanguage`) and, with `signOut` (the shell's
  `SignOut`, `{ action, fields? }`), Log out as a real POST form. The page
  sits in `main`, one column of 45 rem (720 px) on the muted background;
  start it with `PageHeader` and put its parts in cards.

## Pages inside the shell

- `ForbiddenPage({ title, description, back, help?, facts?, requestId?, at? })`:
  403, with the line that the refusal is logged. `back` and `help`, a second
  way out beside it, are `{ label, href }`. `facts` are the items of a
  `DefinitionList`, such as the role needed and the roles held, drawn between
  the text and the links.
- `OverviewPage({ description, primary, stats, attention, charts, details? })`:
  the first page of every console, top to bottom: the title "Overview"
  from the catalog with `description` and the one `primary` action;
  exactly four `stats` (`OverviewStat`, a `Stat` whose `line` is
  required); `attention` (`{ items, viewAllHref?, empty? }`), the Needs
  attention list, or its heading and one quiet line ("Nothing needs
  attention." unless `empty` says otherwise); `charts`, one or two
  `ChartCardProps`, two side by side; and `details`
  (`{ status?, table? }`, each `{ title, link?, children }` with `link`
  as `{ label, href }`), the status card and the table card side by side
  at 2 to 3. The types refuse three or five stats, a stat without a line,
  a third chart and a third card. On a phone every part stacks in the same
  order. Everything else lives on its own page, linked from these.
- `NotFoundPage({ title, description, links, requestId?, at? })`: 404.
- `UnavailablePage({ title, description, onRetry, code?, statusHref?, requestId?, at? })`:
  500, 502, 503 (the default) or 504.
- `TableSkeleton({ label?, rows?, columns? })`: a list while it loads.
- `EmptyState({ icon, title, description?, action?, children? })`: an empty
  list or a first run.
- `PreferencesPage({ initial, kept, onSubmit, cancelHref, languages, timeZones, shortcuts, processing?, sections? })`:
  theme, density, language, date format (the three `DateFormat`s, each
  shown on a sample day), time zone, the product's own sections and
  single-key shortcuts. `sections` is `{ id, legend, content }[]`, each
  drawn as a fieldset with its legend. `initial` and the value `onSubmit`
  gets are `PreferenceValues`. `kept` (`'account'` or `'browser'`) chooses the
  page's one line, which says where the choices are kept.
- `HelpPage({ docsSearch, tasks, guides, shortcuts, release, diagnostic, about })`:
  the documentation search (`docsSearch` is `{ action, param }`, the
  book's search address and the query parameter it reads, `search` for an
  mdBook), getting started, the guides, the shortcuts, what is new, report a problem
  (a diagnostic to copy and a support link) and About (`HelpAbout`).
  `diagnostic` is `{ text, supportHref, requestIds }`; the request ids,
  from `useRecentRequests`, follow the text as "Last requests".
- `AuditTrail({ entries, page, sorting, onPageChange, onSortingChange, empty, subjectLabel?, search?, filters? })`:
  the trail as a server-paged table; picking a time shows that record. An
  `AuditEntry` is `{ id, at, actor, action, subject?, subjectHref?, reason?, requestId, details? }`;
  with `subjectHref` the subject is a link (through `LinkProvider`) in the
  table and in the record.
- `SettingsSection({ title, section?, settings })`: read-only settings, each
  `{ id, label, value, source }` with a `SettingSourceBadge` saying whether
  the value is from the file (`file`), the environment (`environment`), a
  `--set` argument (`set`), an operator in the console (`runtime`), the
  default (`default`) or a measurement now (`live`).

## Building blocks

- `PageHeader({ title, description?, primary?, secondary?, more?, children? })`:
  the page's one `h1`, its one primary action and the More menu. A word
  of the title that does not fit breaks, so a URL title wraps. On a
  phone `primary` sits in a bar after the header that is drawn last in its
  flex column and sticky at the bottom, so the page is a child of
  `AppShell`'s main area: the bar stays at the foot of the screen while
  the page scrolls and lies under the last card when it ends.
- `ActionMenu({ actions, label, size? })`: a `MenuAction` is
  `{ id, label, icon?, destructive? }` with `href` or `onSelect`; the
  destructive ones come last.
- `PageTabs({ label, tabs })`: tabs that are pages, each
  `{ title, href, isActive?, count? }`. shadcn `Tabs`
  are for tabs within a page. On a phone both keep one row that scrolls inside
  its own width, with the current tab scrolled into view and a fade at each edge
  past which more tabs lie.
- `NeedsAttention({ items, title?, viewAllHref?, empty? })`: each item
  `{ id, title, meta?, tone, state, href }`. With no items it draws its
  heading and the quiet line `empty`, or nothing without one.
- `StatCards({ stats })`: at most four `{ id, label, value, trend?, line? }`;
  on a phone a compact list, each label with its `line` beside the value.
- `ChartCard({ title, data, xKey, series, summary, kind?, description?, periods?, period?, onPeriodChange?, formatX? | timeAxis?, failed?, max?, reference?, referenceRange?, pointText?, pointBound?, valueText? })`:
  (`ChartCardProps`)
  a chart of an overview, up to five series; `summary` is its text
  alternative. `kind` is `area` (the default, a count or a rate over time),
  `stacked-bars` (a bar per interval with a segment per series, in the
  accent at falling strength) or `line`. Use `line` for measured values,
  such as laboratory results: straight lines between the points, a mark at
  every point, one alone included, and no filled area. It draws a value
  axis with two to five round values, fitted to the values, `reference` and
  `referenceRange` and not started at zero, and writes a limit of
  `referenceRange` beside the plot, at its edge of the band, where the axis
  does not write it already. `pointBound` (`ChartPointBound`, given
  `{ value, series, point }`) says that a value is not a measured one: `under`
  for "< 5.0 mg/L" and "<= 5.0 mg/L", `over` for "> 100 mg/L" and
  ">= 100 mg/L", `about` for "~ 9 mg/L". It gets an open mark with a stroke
  down, up or both, dashed lines and its meaning in the legend; without it the
  chart draws the value as a measured one. `valueText` writes the numbers of the
  axis and the limits (language, decimals, unit); write every decimal it is
  given, since a rounded tick names the wrong value. On a `timeAxis` the
  distances are exactly proportional to the time, so results of one day
  crowd beside an empty month: give the card `periods`, name in `summary`
  how many older results a period leaves out, and keep the results in a
  table on the page. Pointing at a mark names every point it covers, six at
  most and the number of the rest. More than one series draws a legend, in the
  order of `series`. `failed` (`{ label, at }`, stacked-bars only) names the
  `xKey` values of the intervals that failed: each draws as a bar at full
  height in the destructive colour, a quarter above the tallest answered
  one, with `label` in its tooltip and in the legend. Say so in `summary`.
  `max` fixes the top of the value axis (FED-Node: the 2,000 ms budget);
  a failed interval then reaches it. `reference` (`ChartReference`,
  `{ value, label }`) draws a dashed line across the plot at `value` with
  `label` at its left, in both kinds; say what it marks in `summary`.
  `referenceRange` (`ChartReferenceRange`, `{ from, to, label }`) shades a
  band from `from` to `to` behind the series, in both kinds and beside
  `reference`, and names it with its swatch in the legend, after the
  series. The value axis reaches the band unless `max` fixes it. Say the
  range in `summary` (EHR-Results: a laboratory normal range).
  The tooltip writes a value as the exact number in the page's language,
  never rounded. `pointText` (`ChartPointText`) gives the text itself, from
  `{ value, series, point }`: use it where a value has a bound, a unit or a
  stated precision ("< 5.0 mg/L"), which a number cannot say. The chart is
  hidden from a screen reader, so write the values that matter in `summary`
  in the same words. The value axis of an area or of bars draws no labels; a console's own
  `Chart` passes `useFormat().number` as the `tickFormatter` of its axis.
  `formatX` writes a category axis's values. A series over time takes
  `timeAxis` (`ChartTimeAxis`, `{ tick, point }`, never beside `formatX`):
  every `xKey` value is an ISO 8601 instant, in time order. An area chart
  places each point at its time; bars keep one slot per interval. A tick
  falls on each point whose `tick` label differs from the point before, so
  a day with four results reads once; the first and the last are always
  drawn and the ticks between thin out to fit the width. `point` writes a
  point's moment in the tooltip. Pass `useFormat()`'s `dayMonth` and
  `moment`.
- `DataTable({ caption, columns, rows, rowId, page, sorting, onPageChange, onSortingChange, empty, search?, filters?, optionalColumns?, hiddenColumns?, rowActions?, selection? })`:
  paged and sorted by the server. `page` (`DataTablePage`) is
  `{ index, size, total }` (`DataTableCountedPage`) for a list whose length
  the server reports, or `{ index, size, more }` (`DataTableOpenEndedPage`)
  for one it pages by a continuation, with a size of 25, 50 or 100. The
  pager of an open-ended list shows the size choice, "Page 3", Previous and
  Next, disabled on the first page and when `more` is false, with no total,
  no range and no First or Last. `optionalColumns` names the columns the View menu
  shows and hides. `hiddenColumns` names those of them that start hidden,
  every optional column when it is not given; `[]` starts them all shown.
  `rowActions(row)` gives each row's menu. A row whose list is empty gets no
  menu, its cell kept at the menu button's size, and a page where no row has an
  action gets no actions column.
  `search` (`DataTableSearch`) names its kind: `{ kind: 'live', value,
  onChange, placeholder }` hands every change to the server, and `{ kind:
  'submit', value, onChange, onSubmit, placeholder }` is a `search` landmark
  with a Search button that calls `onSubmit` only on Enter or the button,
  for a search the server logs as a read (a patient search).
  A list that fits on the first page at the smallest size (`page.index` 0,
  and `page.total` at most 25, or `more` false and at most 25 rows) draws
  no pager.
  A cell's text wraps in a column at least 112 px wide, and the first data column is at least 160 px wide
  (128 px on a phone). `meta: { oneLine: true }` keeps a column of short
  values on one line, as narrow as its longest value: set it on every date,
  count, badge and shortened id, and on no name, title, reason or full
  identifier. A namespace above an identifier reads best on one line, cut
  with `max-w-32 truncate` and with the whole text in its `title`. A table of
  eight columns fits a 1280 px screen when only its names and free text wrap.
  A column's `meta: { phone }` (`TablePhone`) sets what it does below
  `sm`: `hide` leaves it out, and `under` writes its cell under the first
  column's cell, after its header for a screen reader, joined by a dot; a
  cell that renders nothing shows no entry and no dot.
  The first column (which takes no phone option, refused with a
  `RangeError`), the checkboxes and the row menu always stay; a column
  the View menu hides writes no line. When the View menu hides the first
  column, the line goes in the first cell a phone keeps. A table that
  sets none draws as on a wider screen.
  `selection` (`DataTableSelection`) is `{ selected, onChange, label, actions }`:
  a checkbox per row named by `label(row)` and one for the page, checked
  when every row of the page is picked and mixed when some are; `selected`
  holds row ids (`rowId`), so rows picked on another page stay picked.
  While any row is picked, a bar under the toolbar shows "3 selected" and
  `actions` (the selection's primary first, after BRIDGE-Failures).
- `DataTableFacet({ title, options, selected, onChange, clearLabel })`: a
  filter for the table's `filters` slot.
- `DataTableDateRange({ title, value, onChange, clearLabel })`: a filter of
  the `filters` slot by a range of days, a dashed button that names the
  chosen days and opens `Calendar` in range mode. `value` is a `DayRange`
  `{ from, to }` of ISO days (`YYYY-MM-DD`, both included, one day when they
  are equal) or `null`; `clearLabel` empties it.
- `DefinitionList({ items })`: `{ id, label, value, aside? }` pairs.
- `ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, destructive?, typeToConfirm?, processing?, children? })`:
  with `typeToConfirm` the button acts once the reader typed that word. The
  description is muted; `children` take the foreground colour, so a form
  control inside keeps its contrast.
- `TreeNav({ label, rows, onToggle })`: a tree of links after the WAI-ARIA
  navigation treeview. `rows` are the visible rows in order,
  `{ id, label, href, depth, open?, current?, count? }`, with `open` absent
  on a leaf; Right and Left (or a click on the arrow) call `onToggle(id)`
  and the console sends the new rows. A name longer than its row wraps.
  `LinkProps` carries the treeitem
  attributes, which Inertia's `Link` passes to its `<a>`.
- `SegmentedChoice({ label, name, choices, value, onChange })`: a compact
  one-of choice beside a search field, a radio group named by `label` and
  drawn as shadcn's tabs list; `choices` are `{ value, label }`.
- `SecretField({ label, name, set, required?, multiline?, hint?, lines?, value, onChange, error? })`:
  a write-only secret. It shows the name and "Set" or "Not set", never the
  value, and a choice of what saving does: `keep`, `value` (a password
  input, or a textarea for a PEM when `multiline`), `file` (an absolute
  path) and `clear`. `secretModes(set, required)` names the modes offered
  (Keep reads "Leave unset" for an optional secret that is not set; Clear
  only for an optional secret that is set) and `secretDraft(set, required)`
  starts the draft, a `SecretDraft` `{ mode, value, file }`. Leaving
  `value` empties the typed secret. `lines` replaces the line under a mode.
- `ChoiceField({ legend, name, choices, value, onChange })`, for two to
  four choices: the cards sit side by side, each an equal share, once the
  field itself is 32 rem wide (a container query), and stack below that,
  in a sheet or a narrow column. `SwitchField({ label, name, checked,
  onChange, description? })`. The
  rest of a form is shadcn's `Field`, with `FieldError` for the server's
  refusal of a field.
- `MaskedIdentifier({ last, label, reveal, seconds? })`: draws four dots and
  `last`, the last characters the server sends ("•••• 4821"), read as
  "ending in 4821"; send only those characters. `reveal()` asks
  the server, which logs it and answers the value or `null`; the value is
  masked again after `seconds` (15 by default). The masked value and its
  icon button, named by `label` and with a tooltip, stay on one line; a
  revealed value wraps when it is longer than its place.
- `LoggedNote({ children? })`: the line that a view is logged.
- `PersonSummary({ name, birthDate, sex, id?, href? })`.
- `StatusBadge({ tone, children })` with the tones `ok`, `warn`, `bad`,
  `info` and `neutral`; `ErrorState` for a refusal inside a page;
  `CopyButton({ text, label, iconOnly? })`, which with `iconOnly` draws the
  icon alone, named by `label`, with `label` in a tooltip; `LanguageSelect`.
- `JsonBlock({ label, text, maxHeight? })`: a JSON document as text in a
  block that scrolls, a focusable region named by `label` with an icon-only
  "Copy <label>" button; `maxHeight` is a CSS length that caps the height.
- `RunResult({ title, verdict?, meta?, rows?, children?, request, copyLabel, json, jsonLabel })`:
  the answer to a run (an operation, a query): an `h2` with a `StatusBadge`
  for `verdict` (`{ tone, label }`) and the status line `meta`, the answer as
  `rows` (`Definition`s in a card) or as `children` (a table of matches), a
  `CopyButton` for `request` and a disclosure that opens a `JsonBlock` of
  `json`, closed at first.
- `FileDropzone({ label, description?, accept?, name?, file, onChange, error? })`:
  a file field that takes a dropped or a chosen file. The native file input
  is the field, named by `label`, described by `description` and `error`,
  so the keyboard and a screen reader reach it as one; the dashed area
  around it takes a drop. `file` is the chosen `File` or `null`; a chosen
  file shows its name and size with a Remove button that calls
  `onChange(null)` and hands focus back to the input.
- `Stepper({ label, steps, orientation? })`: the steps of a run in order, an `ol` named
  by `label`, each step `{ id, title, state, detail? }` with `state` one of
  `done`, `current`, `todo`, `failed` and `cancelled` (`StepState`). Each
  step draws its mark, its word (a done step's word is for a screen reader
  only) and `detail`, such as a duration; the current step carries
  `aria-current="step"`. A line above the list says where the run stands
  ("Step 3 of 5", "Failed at step 3 of 5") and describes the list.
  `orientation="horizontal"` draws a short flow's steps in one centred row:
  the current step's number filled in the accent, a check for a done step
  and a bordered number for a step to do, a middle dot between them; the
  place line then describes the list for a screen reader alone.
- The shadcn components as shadcn ships them, from `Alert` to `Tooltip`,
  `Alert` (`variant="destructive"`) for a refusal inside a form, with
  `AlertTitle`, `AlertDescription` and `AlertAction` for a short action;
  a labelled action goes in a `col-start-2` cell under the description.
  `Progress` with `ProgressLabel` and `ProgressValue` for an upload's or a
  build's percentage (`value` from 0 to 100, `null` while unknown), a
  `progressbar` named by its label; the indicator is drawn in the link
  colour, which keeps 3:1 on its track in every brand.
  `Sheet` for a side sheet, whose `SheetContent` takes `size` (`sm`, the
  default and the width shadcn ships, `md`, `lg` or `xl`) for the width of
  a left or right sheet; `Chart` for a console's own chart.
  `Calendar`, shadcn's calendar over `react-day-picker`.
  `Table` is its own and only scroll container. While the table fits, nothing
  scrolls and the header row sticks under the top bar as the page scrolls. A
  table wider than its place scrolls inside its container, at most as tall as
  the screen: the header row, the checkboxes, the first data column and the
  column of row menus stay in view, and an edge shows that more columns lie
  beyond. That container takes the tab stop and becomes a region named by the
  `TableCaption`, so a keyboard user can scroll it; `DataTable` names it with
  its caption. So a console puts no `overflow-x-auto` around a `Table`, which
  would keep the header row from the page (`overflow-clip` cuts rounded
  corners), and no `min-w-*` on it.
  The text of a `TableCell` wraps, and a word longer than its column breaks.
  `oneLine` keeps a short value on one line. A cell of a plain `Table` that
  holds only a control, such as a button, takes it too: a cell that wraps is
  at least 112 px wide, and the control needs less.
  `TableHead` and `TableCell` take `phone` (`TablePhone`), the option
  `DataTable` reads from `meta.phone`: below `sm`, `hide` leaves the
  column out and `under` leaves it out of the row and writes its value
  in the line that a row's first cell draws from its `under` list of
  `{ label, value }` (`TableUnder`), each value after its `label` for a
  screen reader, joined by a dot. A value of `null`, `undefined`, `false`
  or `""` writes no entry, and a value that renders no node shows none on a
  phone; a dot stands only between two values that show, and a line with
  none to show is hidden. The cell that holds the line takes no `phone`
  (a `RangeError`). A table that sets neither draws as on a wider screen.
- Hooks: `useSessionWatch`, `useIsMobile`, `useModifierKey`, `useRecentRequests`,
  `useMessages`, `useFormat`, `useLocale` and `useTheme`. `useRecentRequests(requestId)`
  keeps the last five request ids of the tab in `sessionStorage`, newest first,
  and returns the page's id alone when the storage refuses. `useFormat()` gives `number`
  (`numberWriter(locale)` outside React: every digit the number has, with no
  rounding and no exponent, so round a figure you calculated yourself), `date`,
  `moment`, `time` (the time of day with seconds, `HH:MM:SS` under `iso`),
  `shortTime` (to the minute, `HH:MM` under `iso`, for a chart's `formatX` or
  "No answer since 09:41"), and `dayMonth`, a day of the month without its
  year for a chart's day axis ("18 Dec", "18 dec" in Dutch, "18/12" in the
  short format, "12-18" under `iso`),
  in the provider's language, time zone and date format, every English
  tag day, month, year on a 24-hour clock ("18 Dec 2026, 10:42");
  `dateWriter(locale, timeZone, dateFormat)` does the same outside React.
  A date is given as its ISO 8601 text, and written as what it states
  (`dateTextWriter(locale, timeZone, dateFormat)` outside React). A moment
  with its offset is written in the reader's time zone. A day alone
  (`2026-12-18`, a birth date) is that day in every zone, and has no time of
  day under `moment` or `recent`. A month (`2027-03`) reads "Mar 2027" and a
  year "2027". A moment with no offset stands as it was written. A text that
  is no ISO date, or names a day that does not exist, comes back as it stands;
  none of them throws. So hand over the text the server sent, never a `Date`.
  `useFormat().bytes(n)` (and `bytesWriter(locale)`) writes a size in the
  largest decimal unit it reaches, one decimal under ten, rounded down
  ("612 MB", "3.1 GB"); a negative or non-finite value throws a `RangeError`.
  `useFormat().duration(seconds)` (and `durationWriter(locale)`) writes a
  lag or a wait as one unit, the largest that is at least one, rounded
  down, in the language's short form ("4 min", "2 sec", "3 hr"); a
  negative or non-finite value throws a `RangeError`.
  `useFormat().dayRange(from, to)` (and `dayRangeWriter(locale, dateFormat)`)
  writes a range of ISO days in the language's range form ("1 – 18 Dec
  2026"), or "2026-12-01 to 2026-12-18" under `iso`; `utcDay(day)` reads an
  ISO day as midnight UTC, and both throw a `RangeError` on anything else.
  `useFormat().recent(iso, now)` (and `recentWriter(locale, timeZone,
  dateFormat)`, which takes two `Date`s) writes a moment against the page's
  now, which the server sends: "Today 10:42" ("Vandaag 10:42") and
  "Yesterday 16:05" ("Gisteren 16:05") when it falls on that calendar day in
  the time zone, the `moment` otherwise; an invalid date throws a
  `RangeError`.

## Styles

Import `@ferrohealth/ui/styles.css` after Tailwind, then the product's
theme, `@ferrohealth/ui/themes/<brand>.css`, and name the brand on
`<html data-brand>`. The brands are `ferrobridge`, `ferroehr`, `ferrofed`,
`ferropix`, `ferrosmart`, `ferrotask` and `ferroterm`.

## The flow layer

`@ferrohealth/ui/flow` draws a flow, such as a work plan, an execution, a
mapping pipeline or a federation topology. It knows no product: the
console describes the graph and may pass its own node and edge types.
Import its stylesheet after the tokens:
`@import "@ferrohealth/ui/flow.css";`.

```tsx
const layout = useElkLayout(graph, 'nested');
<FlowView
    label="Work plan: sepsis screening"
    mode="read"
    ready={layout.ready}
    nodes={layout.nodes}
    edges={layout.edges}
    selected={picked}
    onSelect={setPicked}
    legend={<FlowLegend label="States" entries={[{ tone: 'ok', word: 'Completed' }, { word: 'Planned' }]} />}
    detail={<FlowDetailPanel kind="Task" title="Draw lactate" id="lactate">{facts}</FlowDetailPanel>}
/>
```

- **The graph:**
  - `FlowGraph` is `{ nodes, edges, lanes?, headings? }`. `headings` is `{ left?, right?, outer? }`, the words the `columns` preset draws above its side and outer columns.
  - A `FlowNodeSpec` is `{ id, type, label, data, parentId?, width?, height?, partition?, place?, of?, lane? }`:
    - `label` is the node's accessible name and its line in the outline.
    - `parentId` puts the node in a container.
    - `partition` (0, 1 or 2) places it left, centre or right in the `hub` preset.
    - `place` (`top`, `centre`, `left`, `right` or `outer`) places it in the `columns` preset. A node with no place lies in the centre.
    - `of` names the `right` node an `outer` node belongs to. The layout refuses an `outer` node whose `of` names no `right` node.
    - `lane` puts a top-level node in one of the graph's lanes. A node that names no lane lies in the first.
  - A `FlowLane` is `{ id, label }`. Lanes are bands across the graph, in the order given.
  - A `FlowEdgeSpec` is `{ id, source, target, type?, label?, ariaLabel?, data? }`:
    - `label` is the word the edge draws, such as a branch's answer or a relationship, and its accessible name.
    - `ariaLabel` names the edge instead when a reader needs more than the word (`No, not taken`).
- **The layout:** `useElkLayout(graph, preset)` lays the graph out off the render and answers `{ nodes, edges, ready, error? }`.
  - The presets `pipeline`, `nested` and `hub` read left to right.
  - The preset `columns` reads top to bottom: the `top` row centred over the `centre` column, and below it the `left`, `centre` and `right` columns, all centred on one line, each in the order of the graph's nodes. The `outer` nodes of each `right` node stand in a column right of it, 8 px apart, as a group centred on that node, with 28 px between groups. The gaps on both sides of the centre and before the outer column are one value. An edge from the top row runs in square steps with 8 px corners: down to a bus halfway between the row and the headings, along it, and into its target's top, 16 px from the next one. An edge between two placed nodes leaves and enters by the sides that face each other, through the handles named `top`, `right`, `bottom` and `left`, so a console's own node type in this preset names its handles by side.
  - Every gap between two columns fits the widest edge `label` with 16 px on each side, at least 40 px, so a word never lies under a node.
  - `layoutGraph` and `placed` are the same steps outside React.
  - `isScenery(node)` tells a lane's band or a column's heading from a node of the flow.
- **`FlowView(props)`:** shows the flow as a graph or as its outline. Below 40 rem it shows only the outline.
  - It takes `FlowCanvas`'s props plus `selected?`, `ready?` and `outline?`.
  - `outline` gives the outline's items in the order the page reads the graph. Without it the outline lists the graph's nodes by place, column by column.
  - Nothing is picked at first and the whole graph is in view. `legend?` sits above the graph.
  - In `read` mode the graph's box is as high as the graph needs at `readableZoom` (`readableHeight(nodes)`), never lower than 32 rem and never higher than the window less 5 rem, so the whole box fits under a console's top bar. A graph that needs more opens at its top row. In `edit` mode the box is 32 rem high.
  - `detail?` shows for the `selected` node in React Flow's top right panel, over the graph. It takes focus when it opens; its Close button, Escape or a click on the pane clears the pick through `onSelect(null)`, returns the canvas to its starting view and gives focus back to the node. In the outline, and below 40 rem, it follows below the outline.
- **`FlowCanvas({ label, nodes, edges, mode, nodeTypes?, edgeTypes?, onSelect?, onNodesChange?, onEdgesChange?, onConnect?, children? })`:**
  - In `read` mode nothing moves.
  - It keeps the picked node itself and reports it through `onSelect`, so a read-only canvas needs no `onNodesChange`. A console that changes which nodes it marks `selected` sets the pick.
  - In `edit` mode the console applies the changes (`changes.applyTo(nodes)`) and the new edges.
  - It draws the zoom controls, the minimap and React Flow's attribution.
  - It starts with the whole graph fitted by `flowFit`, a margin of 24 pixels on every side and never above the graph's own size, when that zoom is at least `readableZoom` (0.85). A larger graph starts at `readableZoom` with its top row 24 pixels below the top edge, centred across on the node nearest its middle, so card text stays readable and the reader starts where the flow starts, then pans down. The overlays are insets: the controls on the left, the minimap and an open details panel on the right. The opening view and Fit view lay the graph out in the room they leave, so no node starts under one, and the reader can still pan a node beneath them. `overlayInsets(element)` measures that room, `fitInside(insets)` gives the fit options for it, `startingViewport(bounds, anchor, width, height, insets?)` computes the opening view and `showStart(instance, element)` moves a canvas to it. Fit view and the minimap still show the whole graph, and a console that calls `fitView` itself passes `fitInside(overlayInsets(element))`.
- **Node types (`flowNodeTypes`):**
  - `status` (`StatusNode`), with data `{ kind?, title, line?, tone?, state?, reached?, badges?, repeat? }`:
    - With a kind it has three rows (kind, title, line or state) and is at least `statusNodeHeight.full` (72 px) tall. Without one it has two (the title with the tone's dot at its end, then the line or the state word) and is at least `statusNodeHeight.short` (56 px) tall. Every layout raises a smaller `height` to that, so the text never runs out of the card; each row ends in an ellipsis and carries its full text as its `title`.
    - `state` with its `tone` draws a dot and a word, and only `warn` and `bad` colour the word.
    - `reached: false` draws a step that is planned or not reached, dashed and faded.
    - An edge comes in at its left and leaves at its right, or by the handle named for any side (`top`, `right`, `bottom`, `left`), which draws no dot.
  - `container` (`ContainerNode`), with data `{ tag, tone?, state? }`.
  - `gateway` (`GatewayNode`), with data `{ question, mark?, tone? }`. The tone is that of the branch taken.
  - `event` (`EventNode`), with data `{ event: 'start' | 'end' }`.
  - `lane` (`LaneNode`), with data `{ lane }`. The layout places it.
  - `heading` (`HeadingNode`), with data `{ heading }`. The `columns` preset places it.
  - Helpers for a console's own nodes:
    - `RepeatStack` draws a repeating step.
    - `pickedNode` is the class list of a picked node.
    - `StateLine({ tone?, children })` draws a state.
- **Edge types (`flowEdgeTypes`):** curves.
  - `state` (`StateEdge`), with data `{ tone?, reached?, bus? }`, drawing its `label` on the curve. With `bus` (`{ y, shift }`), it runs in square steps along the bus at `y` and lands `shift` px off its target handle; the `columns` preset sets it.
  - `branch` (`BranchEdge`), with data `{ reached? }`, drawing its `label` (the answer).
  - `edgeStyle(data)` gives the stroke: an edge with the tone `bad` or `warn` is dashed in that colour, and one with `reached: false` is dashed and faded.
- **The parts around the graph:**
  - `FlowOutline({ label, items, selected?, onSelect? })` with `outlineFrom(nodes)`.
  - `FlowDetailPanel({ kind, title, id?, children? })`: a dialog named by its title. Inside `FlowView` it has a Close button and closes on Escape (`FlowDetailClose` carries how).
  - `FlowLegend({ label, entries })`. An entry is `{ tone?, word }`, and an entry with no tone stands for planned or not reached.
