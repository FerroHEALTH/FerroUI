<!-- SPDX-FileCopyrightText: Cadasto B.V. -->
<!-- SPDX-License-Identifier: BUSL-1.1 -->

# The rendering model

Every FerroHEALTH console and the FerroEHR viewer is a Laravel for Rust
application (`laravel-rust`, for the console or viewer app only) that
answers with Inertia pages drawn in React 19, from shadcn components on
Base UI, styled with Tailwind 4. Every flow view draws on React Flow with
elkjs for layout. FerroUI is the React layer those apps share (owner
decision, 2026-12-18, FerroUI #776).

No specification governs the rendering model: our own design. The
accessibility bar is WCAG 2.2 AA, and the wire between server and page is
Inertia's protocol as the pinned `laravel-rust` documents it
(`docs/inertia.md` in the crate).

## The parts

| Part | Where it lives | What it holds |
|---|---|---|
| `@ferrohealth/ui` (npm) | `src/` | What looks the same in every product: tokens and the seven brand themes, the app shell, status badges, the data table, empty and error states, the sign-in block, the session watch, and the i18n provider with the Dutch and English words of its own components |
| `@ferrohealth` shadcn registry | `registry.json` and `registry/`, built by `shadcn build` and attached to each release | Blocks a console copies and adapts: the console layout, a list page and the sign-in page |
| The gallery | `gallery/` | Every component, in every brand, light and dark |
| A console | its own repository | Its handlers, its pages, its catalogs, its routes and its session |

A console pins `@ferrohealth/ui` exactly and moves its pin after looking at
its own screens. A block from the registry becomes the console's own code
the moment it is added. The console names the registry in its
`components.json`, at the release it pins:

```json
"registries": {
  "@ferrohealth": "https://github.com/FerroHEALTH/FerroUI/releases/download/v0.8.0/{name}.json"
}
```

## Where a piece comes from

1. A shadcn component or block, as shadcn ships it: `sidebar-07` for the
   shell, a `login-0x` block for sign-in, the data-table example for a
   list, `dashboard-01` for an overview.
2. Our own code, only for what is FerroHEALTH's: the brand themes, the
   status and lifecycle badges, the clinical displays and the flow layer.

## The policy

Every console sends this Content Security Policy:

```text
default-src 'self'; script-src 'nonce-{nonce}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
```

- `script-src` takes a fresh nonce per response (`laravel-rust`
  `docs/templates.md`, "Content Security Policy nonces"). The Vite tags and
  the theme script that runs before the first paint carry it. No
  `'unsafe-eval'`, and no `'unsafe-inline'` for scripts.
- `style-src` allows inline styles, which React Flow and Base UI write on
  positioned elements. No component writes a `<style>` body built from
  data.

## Server-side rendering

A console may run Inertia's server-side rendering, a Node process beside
the binary in its runtime image (`docs/inertia.md`, "Server-side
rendering"), so a page paints before its script loads. It listens on the
loopback address only, and its bundle carries its dependencies, so the
image holds no `node_modules`.

## Inertia props and privacy

A page's props are data the browser holds. In a console that shows patient
data, every page follows these rules:

- **History encryption is on** for the whole app
  (`HandleInertiaRequests::configure` with `encrypt_history(true)`), and
  sign-out calls `clear_history()`, so the back button shows nothing once
  the session ends (`docs/inertia.md`, "History encryption").
- **Every response is `Cache-Control: no-store`**, documents and Inertia
  responses alike.
- **No prefetch.** No `<Link prefetch>`, no `prefetch="mount"`, no
  speculation rules. A prefetch is a real read, and every read of patient
  data is audited, so a prefetch is an audited read nobody asked for
  (`docs/inertia.md`, "Prefetching").
- **No browser telemetry carries props.** An error reporter or a trace in
  the browser sends no page props, no form values and no URL query; its
  `beforeSend` drops them.
- **Props are typed view models that redact.** A handler builds a struct
  for the page holding only what the screen shows, and a clinical value or
  an identifier in it has a hand-written `Debug` that redacts. A page never
  receives a whole record to pick from.
- **Shared data stays lean:** the user's display name, the locale, the
  session's seconds left, the flash. Never a patient identifier.
- **No patient identifier in a URL.** A list that can show patient data
  keeps its page, size and sort in a `POST` or the session.
- **No clinical data in browser storage.** `localStorage` holds the theme
  alone, and `sessionStorage` holds nothing clinical.

## What stays on the server

The routes, the session and its length, the locale choice, the audit of
every read, validation and every decision. The browser draws what the
handler gave it: a component never fetches data the handler did not send.
