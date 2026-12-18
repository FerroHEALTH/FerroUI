- Breaking: `useRecentRequests(requestId)` keeps the last five request ids of
  the tab in `sessionStorage`, newest first and once each, and returns the
  page's id alone when the storage refuses. `HelpPage`'s `Diagnostic` takes
  `requestIds` and prints them after the text as "Last requests". A console
  passes `requestIds: useRecentRequests(requestId)` and drops the request ids
  it wrote into `text`.
