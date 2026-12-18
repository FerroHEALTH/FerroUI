- `AppShell` takes `goTo: { key, href, label }[]`: `g` then a listed key visits
  its page, under `singleKeyShortcuts` and never while typing, and the
  shortcuts dialog lists every go-to key under "Go to", so the keys and the
  dialog are one list. `isShortcutsKey` gives way to `isSingleKey`. A console
  moves its own `g` sequence into `goTo` and drops it from `shortcuts`.
