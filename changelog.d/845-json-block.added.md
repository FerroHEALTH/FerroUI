- `JsonBlock({ label, text, maxHeight? })` draws a JSON document as text in
  a block that scrolls: a focusable region named by `label`, so axe's
  `scrollable-region-focusable` passes on a phone, with an icon-only Copy
  button named "Copy <label>". A console replaces its own scrolled `pre`
  with it. The catalog gains `common.copyNamed`.
