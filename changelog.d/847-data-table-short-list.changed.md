- `DataTable` (and with it `AuditTrail`) draws no pager when the whole list
  fits on the first page at the smallest page size: `page.index` is 0 and
  `page.total` is at most 25. A longer list keeps the pager at every size,
  so a reader can move back to a smaller page. A console that hid the pager
  of a short list itself drops that code; nothing else changes.
