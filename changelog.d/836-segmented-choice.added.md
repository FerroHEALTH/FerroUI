- `SegmentedChoice({ label, name, choices, value, onChange })`: a one-of
  choice compact enough to sit beside a search field (Words, Code or ECL),
  a radio group with the arrow keys of the WAI-ARIA radio group pattern,
  drawn as shadcn's tabs list. A console that used `ToggleGroup` for a
  one-of choice uses it instead, since a toggle button is the wrong role.
