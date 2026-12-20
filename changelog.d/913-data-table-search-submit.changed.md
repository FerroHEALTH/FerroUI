- Breaking: `DataTableSearch` names its kind. `{ kind: 'live', value,
  onChange, placeholder }` is the search as it was, handing every change
  to the server; add `kind: 'live'` to each `search` of a `DataTable` or
  an `AuditTrail`. `{ kind: 'submit', value, onChange, onSubmit,
  placeholder }` draws a `search` landmark with a Search button and calls
  `onSubmit` only on Enter or the button, for a search the server logs as
  a read. Replace a console's own search form above a table with it.
