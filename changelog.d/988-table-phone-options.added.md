- `TableHead` and `TableCell` take `phone` (`TablePhone`, `hide` or
  `under`), the option `DataTable` reads from a column's `meta.phone`, and
  a row's first `TableCell` takes `under`, the `{ label, value }` list a
  phone writes under it with each column's name for a screen reader, so a
  plain table in a card fits a phone without sideways scrolling. A table
  that sets neither draws as before.
