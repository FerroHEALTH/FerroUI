- Breaking: `HelpPage` takes `docsSearch: { action, param }` in place of
  `docsSearchAction`, and its search field carries the query parameter the
  console names, so a search from Help reaches an mdBook, which reads
  `?search=`. A console replaces `docsSearchAction={url}` with
  `docsSearch={{ action: url, param: 'search' }}`.
